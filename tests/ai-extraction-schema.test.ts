import { describe, expect, it } from "vitest";

import { workloadExtractionSchema } from "@/lib/validation/ai-extraction";

const validExtraction = {
  workloads: [
    {
      provider: "openai",
      model: "GPT-4-class",
      monthlyRequests: 40000,
      inputTokens: null,
      outputTokens: null,
      taskType: "chat",
      qualityRequirement: "unknown",
      repeatedPrefixPercentage: null,
      batchEligiblePercentage: null,
      inferredFields: ["monthlyRequests"],
      missingFields: ["inputTokens", "outputTokens"],
      notes: "Token counts not stated.",
    },
  ],
  summary: "Found 1 workload; confirm token counts.",
};

describe("Groq extraction schema validation", () => {
  it("accepts well-formed structured output", () => {
    const parsed = workloadExtractionSchema.safeParse(validExtraction);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.workloads[0]?.monthlyRequests).toBe(40000);
      expect(parsed.data.workloads[0]?.inputTokens).toBeNull();
    }
  });

  it("rejects malformed output (wrong types, bad enums, out-of-range values)", () => {
    const badCases: unknown[] = [
      // wrong type for a numeric field
      {
        ...validExtraction,
        workloads: [{ ...validExtraction.workloads[0], monthlyRequests: "lots" }],
      },
      // unknown provider enum value
      {
        ...validExtraction,
        workloads: [{ ...validExtraction.workloads[0], provider: "acme-ai" }],
      },
      // percentage out of range
      {
        ...validExtraction,
        workloads: [
          { ...validExtraction.workloads[0], repeatedPrefixPercentage: 140 },
        ],
      },
      // unknown inferred-field name
      {
        ...validExtraction,
        workloads: [{ ...validExtraction.workloads[0], inferredFields: ["vibes"] }],
      },
      // missing required summary
      { workloads: [] },
      // not even an object
      "not an extraction",
      null,
    ];
    for (const bad of badCases) {
      expect(workloadExtractionSchema.safeParse(bad).success).toBe(false);
    }
  });
});
