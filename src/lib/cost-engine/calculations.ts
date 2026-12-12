import { getModelById, type ModelEntry } from "@/data/models";
import {
  CostEngineError,
  type CostAssumptions,
  type EngineWorkloadInput,
} from "@/lib/cost-engine/types";

/** Round to 2 decimal places (cents). Inputs are non-negative costs. */
export function roundToCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Round a percentage to 2 decimal places. */
export function roundToTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function validateAssumptions(assumptions: CostAssumptions): void {
  const entries: [string, number][] = [
    ["cacheHitRate", assumptions.cacheHitRate],
    ["routingSimpleShare", assumptions.routingSimpleShare],
    ["committedCapacityDiscount", assumptions.committedCapacityDiscount],
  ];
  for (const [name, value] of entries) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new CostEngineError(
        "invalid_input",
        `Assumption ${name} must be between 0 and 1, got ${value}.`,
      );
    }
  }
}

export function validateWorkloadInput(line: EngineWorkloadInput): void {
  const checkInt = (name: string, value: number, min: number) => {
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < min) {
      throw new CostEngineError(
        "invalid_input",
        `${name} must be a whole number >= ${min}, got ${value}.`,
      );
    }
  };
  const checkPercentage = (name: string, value: number) => {
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new CostEngineError(
        "invalid_input",
        `${name} must be between 0 and 100, got ${value}.`,
      );
    }
  };

  checkInt("monthlyRequests", line.monthlyRequests, 0);
  checkInt("inputTokens", line.inputTokens, 0);
  checkInt("outputTokens", line.outputTokens, 0);
  checkPercentage("repeatedPrefixPercentage", line.repeatedPrefixPercentage);
  checkPercentage("batchEligiblePercentage", line.batchEligiblePercentage);
}

/** Resolve a catalog model and assert it has usable, verified pricing. */
export function getPricedModel(modelId: string): ModelEntry {
  const model = getModelById(modelId);
  if (!model) {
    throw new CostEngineError(
      "unknown_model",
      `Model "${modelId}" is not in the catalog.`,
    );
  }
  const prices = [
    model.inputPricePerMillionTokens,
    model.outputPricePerMillionTokens,
  ];
  if (
    model.priceStatus !== "verified" ||
    prices.some((price) => price === null || !Number.isFinite(price) || price < 0)
  ) {
    throw new CostEngineError(
      "missing_pricing",
      `Model "${model.name}" has no verified pricing.`,
    );
  }
  return model;
}

export function assertModelBelongsToProvider(
  line: EngineWorkloadInput,
  model: ModelEntry,
): void {
  if (model.providerId !== line.provider) {
    throw new CostEngineError(
      "model_provider_mismatch",
      `Model "${model.name}" belongs to provider "${model.providerId}", not "${line.provider}".`,
    );
  }
}

export interface TokenCounts {
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
}

export function monthlyTokenCounts(line: EngineWorkloadInput): TokenCounts {
  return {
    monthlyInputTokens: line.monthlyRequests * line.inputTokens,
    monthlyOutputTokens: line.monthlyRequests * line.outputTokens,
  };
}

export interface ModelCost {
  inputCost: number;
  outputCost: number;
  total: number;
}

/** Standard-price monthly cost of running the workload on a model. */
export function costForModel(
  line: EngineWorkloadInput,
  model: ModelEntry,
): ModelCost {
  const { monthlyInputTokens, monthlyOutputTokens } = monthlyTokenCounts(line);
  const inputCost = roundToCents(
    (monthlyInputTokens * model.inputPricePerMillionTokens) / 1_000_000,
  );
  const outputCost = roundToCents(
    (monthlyOutputTokens * model.outputPricePerMillionTokens) / 1_000_000,
  );
  return {
    inputCost,
    outputCost,
    total: roundToCents(inputCost + outputCost),
  };
}
