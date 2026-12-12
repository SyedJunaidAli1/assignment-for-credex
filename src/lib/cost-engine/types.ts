import type {
  ModelEntry,
  ProviderId,
  QualityRequirementId,
  QualityTier,
  TaskTypeId,
} from "@/data/models";

/**
 * Cost-engine contracts.
 *
 * Calculation sequence (the anti-double-counting contract):
 *   1. baseline (current model, standard prices)
 *   2. model downgrade (cheapest eligible replacement)
 *   3. prompt caching (on the downgraded model's input cost)
 *   4. batch pricing (on the post-caching cost, eligible share only)
 *   5. intelligent routing (simple share -> cheaper model ratio)
 *   6. committed capacity (Meterline's hypothetical 20% discount)
 * Each lever only touches the cost left by the previous stages, and the
 * reported total savings are always `baseline - final`, never a sum of
 * independently computed percentages.
 */

export interface EngineWorkloadInput {
  provider: ProviderId;
  model: string;
  monthlyRequests: number;
  inputTokens: number;
  outputTokens: number;
  taskType: TaskTypeId;
  qualityRequirement: QualityRequirementId;
  repeatedPrefixPercentage: number;
  batchEligiblePercentage: number;
}

export interface CostAssumptions {
  /**
   * Fraction of repeated-prefix tokens assumed to be cache hits.
   * Deliberately NOT 100%: TTL expiry, routing, and prefix divergence
   * mean real hit rates are lower. Editable per calculation.
   */
  cacheHitRate: number;
  /** Share of requests routed to the smaller model. Exposed in every result. */
  routingSimpleShare: number;
  /** Meterline committed-capacity discount (hypothetical 20% by default). */
  committedCapacityDiscount: number;
}

export const DEFAULT_ASSUMPTIONS: CostAssumptions = {
  cacheHitRate: 0.85,
  routingSimpleShare: 0.7,
  committedCapacityDiscount: 0.2,
};

export interface ModelAlternative {
  model: ModelEntry;
  qualityTier: QualityTier;
  /** Estimated monthly cost of running this whole workload on the model (standard prices, before other levers). */
  estimatedMonthlyCost: number;
  savingsVsCurrentMonthly: number;
  advantages: string[];
  tradeoffs: string[];
}

export interface LeverSavings {
  modelDowngrade: number;
  promptCaching: number;
  batchPricing: number;
  intelligentRouting: number;
  committedCapacity: number;
}

export interface StageCosts {
  baseline: number;
  afterDowngrade: number;
  afterCaching: number;
  afterBatch: number;
  afterRouting: number;
  afterCommitted: number;
}

export interface WorkloadOptimization {
  input: EngineWorkloadInput;
  currentModel: ModelEntry;
  currentMonthlyCost: number;
  recommendedModel: ModelEntry;
  routingModel: ModelEntry;
  alternatives: ModelAlternative[];
  stageCosts: StageCosts;
  leverSavings: LeverSavings;
  /** Final monthly cost including the committed-capacity discount. */
  optimizedMonthlyCost: number;
  /** Monthly cost after routing but before committed capacity. */
  preCommitOptimizedMonthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  explanation: string;
  assumptions: CostAssumptions;
}

export interface OptimizationSummary {
  workloads: WorkloadOptimization[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  preCommitOptimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  leverSavings: LeverSavings;
  assumptions: CostAssumptions;
}

export type CostEngineErrorCode =
  | "invalid_input"
  | "unknown_model"
  | "missing_pricing"
  | "model_provider_mismatch";

export class CostEngineError extends Error {
  readonly code: CostEngineErrorCode;

  constructor(code: CostEngineErrorCode, message: string) {
    super(message);
    this.name = "CostEngineError";
    this.code = code;
  }
}
