import {
  MODELS,
  TIER_RANK,
  getProviderById,
  type ModelEntry,
  type QualityRequirementId,
  type QualityTier,
} from "@/data/models";
import {
  costForModel,
  getPricedModel,
  roundToCents,
  roundToTwoDecimals,
} from "@/lib/cost-engine/calculations";
import type {
  EngineWorkloadInput,
  ModelAlternative,
} from "@/lib/cost-engine/types";

/** Maximum acceptable tier rank per quality requirement. Lower = stricter. */
export function maxTierRankForRequirement(
  requirement: QualityRequirementId,
): number {
  switch (requirement) {
    case "must_stay_frontier":
      return TIER_RANK.frontier;
    case "good_enough":
      return TIER_RANK.adequate;
    case "cheapest_that_works":
      return TIER_RANK.basic;
  }
}

export function isTierEligible(
  tier: QualityTier,
  requirement: QualityRequirementId,
): boolean {
  return TIER_RANK[tier] <= maxTierRankForRequirement(requirement);
}

export interface RankedModel {
  model: ModelEntry;
  qualityTier: QualityTier;
  estimatedMonthlyCost: number;
}

/**
 * All catalog models whose documented quality tier satisfies the user's
 * task + quality requirement, ranked by estimated monthly cost at this
 * workload's volume. Tie-breaks (tier, then catalog ID) keep the result
 * deterministic. The cheapest eligible model is the recommendation, but
 * alternatives are always reported with trade-offs — never price alone.
 */
export function rankEligibleModels(line: EngineWorkloadInput): RankedModel[] {
  return MODELS.filter((model) => {
    try {
      getPricedModel(model.id);
    } catch {
      return false;
    }
    return isTierEligible(model.qualityTiers[line.taskType], line.qualityRequirement);
  })
    .map((model) => ({
      model,
      qualityTier: model.qualityTiers[line.taskType],
      estimatedMonthlyCost: costForModel(line, model).total,
    }))
    .sort(
      (a, b) =>
        a.estimatedMonthlyCost - b.estimatedMonthlyCost ||
        TIER_RANK[a.qualityTier] - TIER_RANK[b.qualityTier] ||
        a.model.id.localeCompare(b.model.id),
    );
}

export function buildAlternatives(
  line: EngineWorkloadInput,
  currentModel: ModelEntry,
  currentMonthlyCost: number,
  ranked: RankedModel[],
): ModelAlternative[] {
  const currentTier = currentModel.qualityTiers[line.taskType];

  return ranked.slice(0, 3).map((rankedModel) => {
    const { model, qualityTier, estimatedMonthlyCost } = rankedModel;
    const savingsVsCurrentMonthly = roundToCents(
      currentMonthlyCost - estimatedMonthlyCost,
    );
    const advantages: string[] = [];
    const tradeoffs: string[] = [];

    if (savingsVsCurrentMonthly > 0) {
      const pct =
        currentMonthlyCost > 0
          ? roundToTwoDecimals(
              (savingsVsCurrentMonthly / currentMonthlyCost) * 100,
            )
          : 0;
      advantages.push(
        pct > 0
          ? `${pct}% cheaper than your current model at this volume`
          : "Cheaper than your current model at this volume",
      );
    }
    if (TIER_RANK[qualityTier] < TIER_RANK[currentTier]) {
      advantages.push(
        `Higher quality tier for this task (${qualityTier} vs ${currentTier})`,
      );
    }
    if (model.providerId === currentModel.providerId) {
      advantages.push("Same provider — no migration needed");
    }
    if (model.cachedInputPricePerMillionTokens !== null) {
      advantages.push("Supports prompt caching discounts");
    }

    if (TIER_RANK[qualityTier] > TIER_RANK[currentTier]) {
      tradeoffs.push(
        `Lower quality tier for this task (${qualityTier} vs ${currentTier}) — validate on your own traffic`,
      );
    }
    if (model.providerId !== currentModel.providerId) {
      tradeoffs.push(
        `Different provider (${getProviderById(model.providerId)?.name ?? model.providerId}) — migration effort applies`,
      );
    }
    if (model.cachedInputPricePerMillionTokens === null) {
      tradeoffs.push("No modeled prompt-caching discount");
    }
    if (model.batchInputPricePerMillionTokens === null) {
      tradeoffs.push("No modeled batch pricing");
    }
    if (tradeoffs.length === 0) {
      tradeoffs.push("No obvious trade-off at this volume");
    }

    return {
      model,
      qualityTier,
      estimatedMonthlyCost,
      savingsVsCurrentMonthly,
      advantages,
      tradeoffs,
    };
  });
}

export function buildRecommendationExplanation(
  line: EngineWorkloadInput,
  currentModel: ModelEntry,
  recommendedModel: ModelEntry,
  downgradeSavings: number,
): string {
  const tier = recommendedModel.qualityTiers[line.taskType];
  const providerName =
    getProviderById(recommendedModel.providerId)?.name ??
    recommendedModel.providerId;
  const base = `${recommendedModel.name} (${providerName}) is the cheapest model whose ${tier} quality tier fits ${line.taskType.replaceAll("_", "/")} under your "${line.qualityRequirement.replaceAll("_", " ")}" requirement.`;
  if (recommendedModel.id === currentModel.id) {
    return `${base} Your current model already is that model, so no downgrade savings are available — any further savings must come from caching, batch, routing, or committed capacity.`;
  }
  if (downgradeSavings > 0) {
    return `${base} Switching saves about $${downgradeSavings.toFixed(2)}/month at your stated volume before other levers.`;
  }
  return `${base} It costs more than your current model at this volume, which suggests your current model does not meet the stated quality requirement.`;
}
