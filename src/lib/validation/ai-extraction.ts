import { z } from "zod";

import { PROVIDER_IDS } from "@/data/models";
import {
  QUALITY_REQUIREMENT_IDS,
  TASK_TYPE_IDS,
} from "@/lib/validation/workload";

/**
 * Zod mirror of the Groq structured-output schema (see
 * src/lib/ai/prompts.ts). Everything Groq returns is validated against
 * this before it reaches the client — malformed output is rejected with
 * a 502, never partially applied to the form.
 *
 * Design rule: unknown values are `null` (or the `"unknown"` sentinel for
 * enums), never invented numbers. The client maps nulls to empty form
 * fields the user must fill in.
 */

export const EXTRACTABLE_FIELD_NAMES = [
  "provider",
  "model",
  "monthlyRequests",
  "inputTokens",
  "outputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPercentage",
  "batchEligiblePercentage",
] as const;

export type ExtractableField = (typeof EXTRACTABLE_FIELD_NAMES)[number];

const fieldNameEnum = z.enum(EXTRACTABLE_FIELD_NAMES);

export const extractedWorkloadSchema = z.strictObject({
  provider: z.enum([...PROVIDER_IDS, "unknown"]),
  /** Model name exactly as mentioned by the user, if any. */
  model: z.string().max(120).nullable(),
  monthlyRequests: z.number().int().min(0).max(100_000_000_000).nullable(),
  inputTokens: z.number().int().min(0).max(10_000_000).nullable(),
  outputTokens: z.number().int().min(0).max(10_000_000).nullable(),
  taskType: z.enum([...TASK_TYPE_IDS, "unknown"]),
  qualityRequirement: z.enum([...QUALITY_REQUIREMENT_IDS, "unknown"]),
  repeatedPrefixPercentage: z.number().min(0).max(100).nullable(),
  batchEligiblePercentage: z.number().min(0).max(100).nullable(),
  /** Fields estimated from vague wording (e.g. "around 40k"). */
  inferredFields: z.array(fieldNameEnum),
  /** Fields the user didn't provide enough information for. */
  missingFields: z.array(fieldNameEnum),
  notes: z.string().max(500).nullable(),
});

export type ExtractedWorkload = z.infer<typeof extractedWorkloadSchema>;

export const workloadExtractionSchema = z.strictObject({
  workloads: z.array(extractedWorkloadSchema).max(10),
  summary: z.string().max(500).nullable(),
});

export type WorkloadExtraction = z.infer<typeof workloadExtractionSchema>;

export const FIELD_LABELS: Record<ExtractableField, string> = {
  provider: "provider",
  model: "model",
  monthlyRequests: "monthly requests",
  inputTokens: "input tokens",
  outputTokens: "output tokens",
  taskType: "task type",
  qualityRequirement: "quality requirement",
  repeatedPrefixPercentage: "repeated prefix %",
  batchEligiblePercentage: "batch-eligible %",
};
