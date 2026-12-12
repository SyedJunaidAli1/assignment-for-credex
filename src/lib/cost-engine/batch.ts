import type { ModelEntry } from "@/data/models";
import { roundToCents } from "@/lib/cost-engine/calculations";
import type { EngineWorkloadInput } from "@/lib/cost-engine/types";

export interface BatchResult {
  inputCostAfter: number;
  outputCostAfter: number;
  savings: number;
  eligible: boolean;
  reason: string;
}

/**
 * Batch-pricing stage (applied to post-caching costs).
 *
 * Only the user-stated batch-eligible share of traffic moves to batch
 * prices, and only components (input/output) with published batch prices
 * are discounted. Discounts are applied proportionally to the remaining
 * cost so earlier levers are never double-counted.
 */
export function applyBatchPricing(
  line: EngineWorkloadInput,
  model: ModelEntry,
  inputCostBefore: number,
  outputCostBefore: number,
): BatchResult {
  const share = line.batchEligiblePercentage / 100;
  if (share <= 0) {
    return {
      inputCostAfter: inputCostBefore,
      outputCostAfter: outputCostBefore,
      savings: 0,
      eligible: false,
      reason: "No batch-eligible requests stated.",
    };
  }

  const discountComponent = (
    cost: number,
    standardPrice: number,
    batchPrice: number | null,
  ): number => {
    if (batchPrice === null || standardPrice <= 0 || batchPrice >= standardPrice) {
      return cost;
    }
    const ratio = batchPrice / standardPrice;
    return roundToCents(cost * (1 - share + share * ratio));
  };

  const inputCostAfter = discountComponent(
    inputCostBefore,
    model.inputPricePerMillionTokens,
    model.batchInputPricePerMillionTokens,
  );
  const outputCostAfter = discountComponent(
    outputCostBefore,
    model.outputPricePerMillionTokens,
    model.batchOutputPricePerMillionTokens,
  );

  const savings = roundToCents(
    inputCostBefore + outputCostBefore - (inputCostAfter + outputCostAfter),
  );

  return {
    inputCostAfter,
    outputCostAfter,
    savings: Math.max(0, savings),
    eligible: savings > 0,
    reason:
      savings > 0
        ? `Batch prices applied to ${line.batchEligiblePercentage}% of traffic.`
        : `${model.name} has no published batch discount for this workload.`,
  };
}
