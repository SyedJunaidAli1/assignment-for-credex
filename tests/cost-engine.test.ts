import { describe, expect, it } from "vitest";

import { getModelById } from "@/data/models";
import { applyBatchPricing } from "@/lib/cost-engine/batch";
import { applyPromptCaching } from "@/lib/cost-engine/caching";
import {
  costForModel,
  getPricedModel,
} from "@/lib/cost-engine/calculations";
import { optimizeWorkload, optimizeWorkloads } from "@/lib/cost-engine/index";
import {
  DEFAULT_ASSUMPTIONS,
  type EngineWorkloadInput,
} from "@/lib/cost-engine/types";

function line(overrides: Partial<EngineWorkloadInput> = {}): EngineWorkloadInput {
  return {
    provider: "openai",
    model: "gpt-6-3-astra",
    monthlyRequests: 10_000,
    inputTokens: 2_000,
    outputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercentage: 0,
    batchEligiblePercentage: 0,
    ...overrides,
  };
}

describe("current cost calculation", () => {
  it("computes baseline from requests x tokens x price", () => {
    // GPT-6.3 Astra $8/$40 per 1M: 10k*2000 in = $160, 10k*500 out = $200.
    const result = optimizeWorkload(line());
    expect(result.currentMonthlyCost).toBe(360);
    expect(result.stageCosts.baseline).toBe(360);
  });

  it("costForModel matches the same arithmetic", () => {
    const model = getPricedModel("gpt-6-luna"); // $0.10 / $0.50
    const cost = costForModel(line(), model);
    expect(cost.inputCost).toBe(2);
    expect(cost.outputCost).toBe(2.5);
    expect(cost.total).toBe(4.5);
  });
});

describe("model downgrade", () => {
  it("recommends the cheapest eligible model and lists top-3 alternatives", () => {
    const result = optimizeWorkload(line());
    expect(result.recommendedModel.id).toBe("ministral-3-3b");
    expect(result.leverSavings.modelDowngrade).toBe(357.5);
    expect(result.alternatives).toHaveLength(3);
    const costs = result.alternatives.map((a) => a.estimatedMonthlyCost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
    expect(result.alternatives[0]?.model.id).toBe("ministral-3-3b");
  });

  it("never downgrades below adequate under 'good enough', nor below frontier under 'must stay frontier'", () => {
    const goodEnough = optimizeWorkload(line({ qualityRequirement: "good_enough" }));
    expect(goodEnough.recommendedModel.qualityTiers.chat).not.toBe("basic");

    const frontier = optimizeWorkload(
      line({ qualityRequirement: "must_stay_frontier" }),
    );
    expect(frontier.recommendedModel.qualityTiers.chat).toBe("frontier");
  });

  it("keeps the current model when it is already the cheapest eligible one", () => {
    const result = optimizeWorkload(
      line({ provider: "mistral", model: "ministral-3-3b" }),
    );
    expect(result.recommendedModel.id).toBe("ministral-3-3b");
    expect(result.leverSavings.modelDowngrade).toBe(0);
  });
});

describe("prompt caching", () => {
  it("prices hits at cached rates and misses at write rates", () => {
    const model = getModelById("claude-opus-5-5")!;
    // 1000 req x 4000 in, 50% repeated => 2M repeated tokens/month.
    // Standard repeated cost = $8. Cached: 85% hits @ $0.20 + 15% misses @ $5
    // = 2M * (0.85*0.20 + 0.15*5)/1e6 = $1.84. Savings = $6.16.
    const result = applyPromptCaching(
      line({
        provider: "anthropic",
        model: "claude-opus-5-5",
        monthlyRequests: 1_000,
        inputTokens: 4_000,
        outputTokens: 500,
        repeatedPrefixPercentage: 50,
      }),
      model,
      16,
      DEFAULT_ASSUMPTIONS,
    );
    expect(result.eligible).toBe(true);
    expect(result.savings).toBe(6.16);
    expect(result.inputCostAfter).toBe(9.84);
  });

  it("gives no caching savings for models without published cache pricing", () => {
    const model = getModelById("ministral-3-3b")!;
    const result = applyPromptCaching(
      line({ repeatedPrefixPercentage: 80 }),
      model,
      10,
      DEFAULT_ASSUMPTIONS,
    );
    expect(result.savings).toBe(0);
    expect(result.eligible).toBe(false);
    expect(result.inputCostAfter).toBe(10);
  });

  it("gives no caching savings when the repeated prefix is below the provider minimum", () => {
    const model = getModelById("claude-opus-5-5")!; // 512-token minimum
    const result = applyPromptCaching(
      line({
        provider: "anthropic",
        model: "claude-opus-5-5",
        inputTokens: 400, // 50% repeated = 200 tokens < 512
        repeatedPrefixPercentage: 50,
      }),
      model,
      10,
      DEFAULT_ASSUMPTIONS,
    );
    expect(result.savings).toBe(0);
    expect(result.eligible).toBe(false);
  });
});

describe("batch pricing", () => {
  it("discounts only the eligible share at batch rates", () => {
    const model = getModelById("claude-opus-5-5")!; // batch = 50% of standard
    const result = applyBatchPricing(
      line({ batchEligiblePercentage: 100 }),
      model,
      16,
      10,
    );
    expect(result.savings).toBe(13);
    expect(result.inputCostAfter).toBe(8);
    expect(result.outputCostAfter).toBe(5);
  });

  it("applies no batch discount when the provider publishes none", () => {
    const model = getModelById("deepseek-flash")!;
    const result = applyBatchPricing(
      line({ batchEligiblePercentage: 100 }),
      model,
      10,
      10,
    );
    expect(result.savings).toBe(0);
    expect(result.eligible).toBe(false);
  });
});

describe("intelligent routing", () => {
  it("routes the simple share to a smaller model under a frontier requirement", () => {
    const result = optimizeWorkload(
      line({ qualityRequirement: "must_stay_frontier" }),
    );
    expect(result.routingModel.id).toBe("ministral-3-3b");
    expect(result.leverSavings.intelligentRouting).toBeGreaterThan(0);
    expect(result.stageCosts.afterRouting).toBeLessThan(
      result.stageCosts.afterBatch,
    );
  });

  it("routing can be disabled via assumptions", () => {
    const result = optimizeWorkload(line({ qualityRequirement: "must_stay_frontier" }), {
      ...DEFAULT_ASSUMPTIONS,
      routingSimpleShare: 0,
    });
    expect(result.leverSavings.intelligentRouting).toBe(0);
  });
});

describe("no double-counting", () => {
  it("lever savings sum exactly to baseline - final, and stages are monotonic", () => {
    const rich = line({
      provider: "anthropic",
      model: "claude-opus-5-5",
      taskType: "classification_extraction",
      qualityRequirement: "good_enough",
      monthlyRequests: 50_000,
      inputTokens: 3_000,
      outputTokens: 200,
      repeatedPrefixPercentage: 60,
      batchEligiblePercentage: 80,
    });
    const result = optimizeWorkload(rich);
    const leverSum =
      result.leverSavings.modelDowngrade +
      result.leverSavings.promptCaching +
      result.leverSavings.batchPricing +
      result.leverSavings.intelligentRouting +
      result.leverSavings.committedCapacity;
    expect(Math.abs(leverSum - result.monthlySavings)).toBeLessThan(0.02);
    expect(result.stageCosts.afterDowngrade).toBeLessThanOrEqual(
      result.stageCosts.baseline + 0.01,
    );
    expect(result.stageCosts.afterCaching).toBeLessThanOrEqual(
      result.stageCosts.afterDowngrade + 0.01,
    );
    expect(result.stageCosts.afterBatch).toBeLessThanOrEqual(
      result.stageCosts.afterCaching + 0.01,
    );
    expect(result.stageCosts.afterRouting).toBeLessThanOrEqual(
      result.stageCosts.afterBatch + 0.01,
    );
    expect(result.stageCosts.afterCommitted).toBeLessThanOrEqual(
      result.stageCosts.afterRouting + 0.01,
    );
    // Committed capacity is exactly 20% of the pre-commit cost.
    expect(result.leverSavings.committedCapacity).toBeCloseTo(
      result.preCommitOptimizedMonthlyCost * 0.2,
      1,
    );
  });

  it("aggregated savings equal the sum of per-workload savings", () => {
    const summary = optimizeWorkloads([
      line(),
      line({
        provider: "anthropic",
        model: "claude-sonnet-5-5",
        taskType: "summarization",
        monthlyRequests: 1_000,
        batchEligiblePercentage: 100,
      }),
    ]);
    const perWorkload = summary.workloads.reduce(
      (total, w) => total + w.monthlySavings,
      0,
    );
    expect(Math.abs(summary.monthlySavings - perWorkload)).toBeLessThan(0.02);
    expect(summary.annualSavings).toBeCloseTo(summary.monthlySavings * 12, 1);
  });

  it("is deterministic: identical inputs give identical outputs", () => {
    const input = line({ batchEligiblePercentage: 40, repeatedPrefixPercentage: 25 });
    expect(optimizeWorkload(input)).toEqual(optimizeWorkload(input));
    expect(optimizeWorkloads([input])).toEqual(optimizeWorkloads([input]));
  });
});

describe("edge cases", () => {
  it("handles zero requests without dividing by zero", () => {
    const result = optimizeWorkload(line({ monthlyRequests: 0 }));
    expect(result.currentMonthlyCost).toBe(0);
    expect(result.monthlySavings).toBe(0);
    expect(result.savingsPercentage).toBe(0);
  });

  it("rejects unknown models", () => {
    expect(() => getPricedModel("not-a-model")).toThrow(/not in the catalog/);
    expect(() => optimizeWorkload(line({ model: "not-a-model" }))).toThrow();
  });

  it("rejects model/provider mismatches", () => {
    expect(() =>
      optimizeWorkload(line({ provider: "openai", model: "claude-opus-5-5" })),
    ).toThrow(/belongs to provider/);
  });

  it("rejects invalid percentages and assumptions", () => {
    expect(() =>
      optimizeWorkload(line({ repeatedPrefixPercentage: 150 })),
    ).toThrow(/between 0 and 100/);
    expect(() =>
      optimizeWorkload(line({ batchEligiblePercentage: -1 })),
    ).toThrow(/between 0 and 100/);
    expect(() =>
      optimizeWorkload(line(), { ...DEFAULT_ASSUMPTIONS, cacheHitRate: 1.5 }),
    ).toThrow(/cacheHitRate/);
  });

  it("handles extremely large workloads with finite results", () => {
    const result = optimizeWorkload(
      line({ monthlyRequests: 100_000_000_000, inputTokens: 2_000 }),
    );
    expect(Number.isFinite(result.currentMonthlyCost)).toBe(true);
    expect(result.currentMonthlyCost).toBeGreaterThan(1_000_000_000);
    expect(Number.isFinite(result.optimizedMonthlyCost)).toBe(true);
  });
});
