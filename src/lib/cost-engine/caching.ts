import type { ModelEntry } from "@/data/models";
import {
  monthlyTokenCounts,
  roundToCents,
} from "@/lib/cost-engine/calculations";
import type {
  CostAssumptions,
  EngineWorkloadInput,
} from "@/lib/cost-engine/types";

export interface CachingResult {
  inputCostAfter: number;
  savings: number;
  eligible: boolean;
  reason: string;
}

/**
 * Prompt-caching stage (applied to the downgraded model's input cost).
 *
 * Repeated-prefix tokens are split by the assumed hit rate:
 * hits bill at the provider's cached-input price, misses bill at the
 * cache-write price when published, otherwise at the standard input
 * price. Providers without a published cached-input price get no caching
 * savings. A minimum prefix length applies where the provider publishes
 * one (`cacheMinPrefixTokens`).
 */
export function applyPromptCaching(
  line: EngineWorkloadInput,
  model: ModelEntry,
  inputCostBefore: number,
  assumptions: CostAssumptions,
): CachingResult {
  const repeatedShare = line.repeatedPrefixPercentage / 100;
  if (repeatedShare <= 0) {
    return {
      inputCostAfter: inputCostBefore,
      savings: 0,
      eligible: false,
      reason: "No repeated input prefix stated.",
    };
  }
  if (model.cachedInputPricePerMillionTokens === null) {
    return {
      inputCostAfter: inputCostBefore,
      savings: 0,
      eligible: false,
      reason: `${model.name} has no published cached-input price.`,
    };
  }

  const repeatedTokensPerRequest = line.inputTokens * repeatedShare;
  if (
    model.cacheMinPrefixTokens !== null &&
    repeatedTokensPerRequest < model.cacheMinPrefixTokens
  ) {
    return {
      inputCostAfter: inputCostBefore,
      savings: 0,
      eligible: false,
      reason: `Repeated prefix (~${Math.round(repeatedTokensPerRequest)} tokens/request) is below this provider's ${model.cacheMinPrefixTokens}-token cache minimum.`,
    };
  }

  const { monthlyInputTokens } = monthlyTokenCounts(line);
  const monthlyRepeatedTokens = monthlyInputTokens * repeatedShare;
  const standardCost = (monthlyRepeatedTokens * model.inputPricePerMillionTokens) / 1_000_000;
  const hitCost =
    (monthlyRepeatedTokens *
      assumptions.cacheHitRate *
      model.cachedInputPricePerMillionTokens) /
    1_000_000;
  const missPrice =
    model.cacheWritePricePerMillionTokens ??
    model.inputPricePerMillionTokens;
  const missCost =
    (monthlyRepeatedTokens * (1 - assumptions.cacheHitRate) * missPrice) /
    1_000_000;

  const savingsRaw = standardCost - (hitCost + missCost);
  if (savingsRaw <= 0) {
    return {
      inputCostAfter: inputCostBefore,
      savings: 0,
      eligible: true,
      reason: "Cache pricing does not beat standard input pricing at the assumed hit rate.",
    };
  }

  const savings = Math.min(roundToCents(savingsRaw), inputCostBefore);
  return {
    inputCostAfter: roundToCents(inputCostBefore - savings),
    savings,
    eligible: true,
    reason: `Repeated prefix priced at cache rates (${Math.round(assumptions.cacheHitRate * 100)}% assumed hit rate).`,
  };
}
