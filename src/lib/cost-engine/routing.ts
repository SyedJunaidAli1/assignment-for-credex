import { MODELS, TIER_RANK, type ModelEntry } from "@/data/models";
import {
  costForModel,
  getPricedModel,
  roundToCents,
} from "@/lib/cost-engine/calculations";
import type {
  CostAssumptions,
  EngineWorkloadInput,
} from "@/lib/cost-engine/types";

/**
 * Intelligent-routing selection.
 *
 * Documented assumption: the "simple" share of requests needs only a
 * floor tier — adequate for routine language tasks, basic for
 * code/agentic tasks — regardless of the workload's overall quality
 * requirement, because simple requests are by definition the easy ones.
 * Complex requests stay on the recommended model. Set
 * `routingSimpleShare: 0` in assumptions to disable routing entirely.
 * This assumption is echoed in every result so users can judge it.
 */
export function routingMaxTierRank(line: EngineWorkloadInput): number {
  return line.taskType === "code_generation" || line.taskType === "agentic"
    ? TIER_RANK.basic
    : TIER_RANK.adequate;
}

export function selectRoutingModel(
  line: EngineWorkloadInput,
  downgradedModel: ModelEntry,
): ModelEntry {
  const maxRank = routingMaxTierRank(line);
  const candidates = MODELS.filter((model) => {
    try {
      getPricedModel(model.id);
    } catch {
      return false;
    }
    return TIER_RANK[model.qualityTiers[line.taskType]] <= maxRank;
  })
    .map((model) => ({
      model,
      cost: costForModel(line, model).total,
      tierRank: TIER_RANK[model.qualityTiers[line.taskType]],
    }))
    .sort(
      (a, b) =>
        a.cost - b.cost || a.tierRank - b.tierRank || a.model.id.localeCompare(b.model.id),
    );
  return candidates[0]?.model ?? downgradedModel;
}

export interface RoutingResult {
  totalAfter: number;
  savings: number;
  eligible: boolean;
  reason: string;
}

/**
 * Routing stage (applied to the post-batch total).
 *
 * `routingSimpleShare` of traffic moves to the routing model. The saving
 * is computed as a ratio against the downgraded model's standard-price
 * cost, then applied to the remaining (post-lever) total — so caching
 * and batch discounts on the routed share are preserved, not re-earned.
 */
export function applyRouting(
  line: EngineWorkloadInput,
  routingModel: ModelEntry,
  downgradedModel: ModelEntry,
  totalBefore: number,
  assumptions: CostAssumptions,
): RoutingResult {
  const share = assumptions.routingSimpleShare;
  if (share <= 0 || routingModel.id === downgradedModel.id) {
    return {
      totalAfter: totalBefore,
      savings: 0,
      eligible: false,
      reason:
        routingModel.id === downgradedModel.id
          ? "Routing model matches the recommended model; no additional routing savings."
          : "Routing disabled by assumptions.",
    };
  }

  const downgradedBase = costForModel(line, downgradedModel).total;
  const routingBase = costForModel(line, routingModel).total;
  if (downgradedBase <= 0 || routingBase >= downgradedBase) {
    return {
      totalAfter: totalBefore,
      savings: 0,
      eligible: false,
      reason: "Routing model is not cheaper at this volume.",
    };
  }

  const ratio = routingBase / downgradedBase;
  const totalAfter = roundToCents(totalBefore * (1 - share + share * ratio));
  return {
    totalAfter,
    savings: Math.max(0, roundToCents(totalBefore - totalAfter)),
    eligible: true,
    reason: `${Math.round(share * 100)}% of requests (assumed simple) routed to ${routingModel.name}.`,
  };
}
