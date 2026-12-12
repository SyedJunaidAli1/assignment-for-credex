import { applyBatchPricing } from "@/lib/cost-engine/batch";
import {
  assertModelBelongsToProvider,
  costForModel,
  getPricedModel,
  roundToCents,
  roundToTwoDecimals,
  validateAssumptions,
  validateWorkloadInput,
} from "@/lib/cost-engine/calculations";
import { applyPromptCaching } from "@/lib/cost-engine/caching";
import { applyCommittedCapacity } from "@/lib/cost-engine/committed-capacity";
import {
  buildAlternatives,
  buildRecommendationExplanation,
  rankEligibleModels,
} from "@/lib/cost-engine/downgrade";
import { applyRouting, selectRoutingModel } from "@/lib/cost-engine/routing";
import {
  DEFAULT_ASSUMPTIONS,
  type CostAssumptions,
  type EngineWorkloadInput,
  type LeverSavings,
  type OptimizationSummary,
  type StageCosts,
  type WorkloadOptimization,
} from "@/lib/cost-engine/types";

export * from "@/lib/cost-engine/types";
export { roundToCents } from "@/lib/cost-engine/calculations";

/**
 * Optimize one workload through the documented lever sequence:
 * baseline -> downgrade -> caching -> batch -> routing -> committed
 * capacity. Each stage consumes only the previous stage's remaining
 * cost, so lever savings sum exactly to (baseline - final).
 */
export function optimizeWorkload(
  line: EngineWorkloadInput,
  assumptions: CostAssumptions = DEFAULT_ASSUMPTIONS,
): WorkloadOptimization {
  validateWorkloadInput(line);
  validateAssumptions(assumptions);

  const currentModel = getPricedModel(line.model);
  assertModelBelongsToProvider(line, currentModel);

  // 1. Baseline
  const baseline = costForModel(line, currentModel);

  // 2. Model downgrade (cheapest eligible; alternatives reported)
  const ranked = rankEligibleModels(line);
  const recommendedModel = ranked[0]?.model;
  if (!recommendedModel) {
    // Defensive: the catalog always contains frontier models, so this
    // is unreachable unless the catalog/tiers are edited inconsistently.
    throw new Error(
      `No eligible model for task "${line.taskType}" with requirement "${line.qualityRequirement}".`,
    );
  }
  const afterDowngrade = costForModel(line, recommendedModel);
  const downgradeSavings = roundToCents(
    baseline.total - afterDowngrade.total,
  );

  // 3. Prompt caching (on the downgraded model's input cost)
  const caching = applyPromptCaching(
    line,
    recommendedModel,
    afterDowngrade.inputCost,
    assumptions,
  );

  // 4. Batch pricing (on post-caching costs)
  const batch = applyBatchPricing(
    line,
    recommendedModel,
    caching.inputCostAfter,
    afterDowngrade.outputCost,
  );
  const afterBatchTotal = roundToCents(
    batch.inputCostAfter + batch.outputCostAfter,
  );

  // 5. Intelligent routing (on the post-batch total)
  const routingModel = selectRoutingModel(line, recommendedModel);
  const routing = applyRouting(
    line,
    routingModel,
    recommendedModel,
    afterBatchTotal,
    assumptions,
  );

  // 6. Committed capacity (Meterline scenario discount)
  const committed = applyCommittedCapacity(routing.totalAfter, assumptions);

  const stageCosts: StageCosts = {
    baseline: baseline.total,
    afterDowngrade: afterDowngrade.total,
    afterCaching: roundToCents(caching.inputCostAfter + afterDowngrade.outputCost),
    afterBatch: afterBatchTotal,
    afterRouting: routing.totalAfter,
    afterCommitted: committed.totalAfter,
  };

  const leverSavings: LeverSavings = {
    // May be negative when the current model does not meet the stated
    // quality requirement and the cheapest eligible model costs more.
    modelDowngrade: downgradeSavings,
    promptCaching: caching.savings,
    batchPricing: batch.savings,
    intelligentRouting: routing.savings,
    committedCapacity: committed.savings,
  };

  const monthlySavings = roundToCents(
    stageCosts.baseline - stageCosts.afterCommitted,
  );
  const savingsPercentage =
    stageCosts.baseline > 0
      ? roundToTwoDecimals((monthlySavings / stageCosts.baseline) * 100)
      : 0;

  return {
    input: line,
    currentModel,
    currentMonthlyCost: baseline.total,
    recommendedModel,
    routingModel,
    alternatives: buildAlternatives(line, currentModel, baseline.total, ranked),
    stageCosts,
    leverSavings,
    optimizedMonthlyCost: committed.totalAfter,
    preCommitOptimizedMonthlyCost: routing.totalAfter,
    monthlySavings,
    savingsPercentage,
    explanation: buildRecommendationExplanation(
      line,
      currentModel,
      recommendedModel,
      downgradeSavings,
    ),
    assumptions,
  };
}

/** Optimize many workloads and aggregate totals (still no double-counting: sums of per-workload stage-faithful savings). */
export function optimizeWorkloads(
  lines: EngineWorkloadInput[],
  assumptions: CostAssumptions = DEFAULT_ASSUMPTIONS,
): OptimizationSummary {
  validateAssumptions(assumptions);
  const workloads = lines.map((line) => optimizeWorkload(line, assumptions));

  const sum = (pick: (workload: WorkloadOptimization) => number) =>
    roundToCents(workloads.reduce((total, workload) => total + pick(workload), 0));

  const currentMonthlyCost = sum((w) => w.currentMonthlyCost);
  const optimizedMonthlyCost = sum((w) => w.optimizedMonthlyCost);
  const monthlySavings = roundToCents(currentMonthlyCost - optimizedMonthlyCost);

  return {
    workloads,
    currentMonthlyCost,
    optimizedMonthlyCost,
    preCommitOptimizedMonthlyCost: sum((w) => w.preCommitOptimizedMonthlyCost),
    monthlySavings,
    annualSavings: roundToCents(monthlySavings * 12),
    savingsPercentage:
      currentMonthlyCost > 0
        ? roundToTwoDecimals((monthlySavings / currentMonthlyCost) * 100)
        : 0,
    leverSavings: {
      modelDowngrade: sum((w) => w.leverSavings.modelDowngrade),
      promptCaching: sum((w) => w.leverSavings.promptCaching),
      batchPricing: sum((w) => w.leverSavings.batchPricing),
      intelligentRouting: sum((w) => w.leverSavings.intelligentRouting),
      committedCapacity: sum((w) => w.leverSavings.committedCapacity),
    },
    assumptions,
  };
}
