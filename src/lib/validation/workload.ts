import { z } from "zod";

import {
  DEFAULT_PROVIDER_ID,
  PROVIDER_IDS,
  getFlagshipModelId,
  getModelById,
  type ProviderId,
} from "@/data/models";

/**
 * Workload taxonomy + validation.
 *
 * Two representations exist on purpose:
 * - `WorkloadLineInput` — typed values, the shape the API/engine consume.
 * - `WorkloadLineFormState` — raw strings from form inputs (so fields can
 *   be empty mid-edit), persisted to localStorage across reloads.
 */

export const TASK_TYPE_IDS = [
  "chat",
  "classification_extraction",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;
export type TaskTypeId = (typeof TASK_TYPE_IDS)[number];

export const TASK_TYPES: readonly { id: TaskTypeId; label: string }[] = [
  { id: "chat", label: "Chat" },
  { id: "classification_extraction", label: "Classification / extraction" },
  { id: "summarization", label: "Summarization" },
  { id: "code_generation", label: "Code generation" },
  { id: "rag_qa", label: "RAG / Q&A" },
  { id: "agentic", label: "Agentic / multi-step" },
];

export const QUALITY_REQUIREMENT_IDS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;
export type QualityRequirementId = (typeof QUALITY_REQUIREMENT_IDS)[number];

export const QUALITY_REQUIREMENTS: readonly {
  id: QualityRequirementId;
  label: string;
}[] = [
  { id: "must_stay_frontier", label: "Must stay frontier" },
  { id: "good_enough", label: "Good enough is fine" },
  { id: "cheapest_that_works", label: "Cheapest that works" },
];

export function taskTypeLabel(id: TaskTypeId): string {
  return TASK_TYPES.find((task) => task.id === id)?.label ?? id;
}

export function qualityRequirementLabel(id: QualityRequirementId): string {
  return QUALITY_REQUIREMENTS.find((quality) => quality.id === id)?.label ?? id;
}

const percentage = (label: string) =>
  z.coerce
    .number({ error: `Enter ${label}` })
    .min(0, `${label} must be at least 0`)
    .max(100, `${label} must be at most 100`);

export const workloadLineInputSchema = z
  .object({
    provider: z.enum(PROVIDER_IDS, { error: "Select a provider" }),
    model: z.string().min(1, "Select a model"),
    monthlyRequests: z.coerce
      .number({ error: "Enter monthly requests" })
      .int("Monthly requests must be a whole number")
      .min(1, "Monthly requests must be at least 1")
      .max(100_000_000_000, "That request volume looks too large — check the number"),
    inputTokens: z.coerce
      .number({ error: "Enter average input tokens" })
      .int("Input tokens must be a whole number")
      .min(0, "Input tokens cannot be negative")
      .max(10_000_000, "Average input tokens per request looks too large"),
    outputTokens: z.coerce
      .number({ error: "Enter average output tokens" })
      .int("Output tokens must be a whole number")
      .min(0, "Output tokens cannot be negative")
      .max(10_000_000, "Average output tokens per request looks too large"),
    taskType: z.enum(TASK_TYPE_IDS, { error: "Select a task type" }),
    qualityRequirement: z.enum(QUALITY_REQUIREMENT_IDS, {
      error: "Select a quality requirement",
    }),
    repeatedPrefixPercentage: percentage("Repeated prefix %"),
    batchEligiblePercentage: percentage("Batch-eligible %"),
  })
  .superRefine((line, ctx) => {
    const model = getModelById(line.model);
    if (!model) {
      ctx.addIssue({
        code: "custom",
        path: ["model"],
        message: "Select a model from the catalog",
      });
      return;
    }
    if (model.providerId !== line.provider) {
      ctx.addIssue({
        code: "custom",
        path: ["model"],
        message: "This model doesn't belong to the selected provider",
      });
    }
  });

export type WorkloadLineInput = z.infer<typeof workloadLineInputSchema>;

export interface WorkloadLineFormState {
  id: string;
  provider: ProviderId;
  model: string;
  monthlyRequests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: TaskTypeId;
  qualityRequirement: QualityRequirementId;
  repeatedPrefixPercentage: string;
  batchEligiblePercentage: string;
}

export type WorkloadFieldName = Exclude<keyof WorkloadLineFormState, "id">;

export type LineFieldErrors = Partial<Record<WorkloadFieldName, string>>;

export function createWorkloadLineId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

export function createEmptyWorkloadLine(
  provider: ProviderId = DEFAULT_PROVIDER_ID,
  id: string = createWorkloadLineId(),
): WorkloadLineFormState {
  return {
    id,
    provider,
    model: getFlagshipModelId(provider),
    monthlyRequests: "",
    inputTokens: "",
    outputTokens: "",
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "0",
  };
}

function toNumber(raw: string): number {
  const trimmed = raw.trim();
  return trimmed === "" ? Number.NaN : Number(trimmed);
}

export function formStateToInput(
  line: WorkloadLineFormState,
): Record<string, unknown> {
  return {
    provider: line.provider,
    model: line.model,
    monthlyRequests: toNumber(line.monthlyRequests),
    inputTokens: toNumber(line.inputTokens),
    outputTokens: toNumber(line.outputTokens),
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixPercentage: toNumber(line.repeatedPrefixPercentage),
    batchEligiblePercentage: toNumber(line.batchEligiblePercentage),
  };
}

export interface ValidationResult {
  valid: boolean;
  errorsByLineId: Record<string, LineFieldErrors>;
  parsed: (WorkloadLineInput | undefined)[];
}

export function validateWorkloadLines(
  lines: WorkloadLineFormState[],
): ValidationResult {
  const errorsByLineId: Record<string, LineFieldErrors> = {};
  const parsed: (WorkloadLineInput | undefined)[] = [];
  let valid = lines.length > 0;

  for (const line of lines) {
    const result = workloadLineInputSchema.safeParse(formStateToInput(line));
    if (result.success) {
      parsed.push(result.data);
    } else {
      valid = false;
      parsed.push(undefined);
      const fieldErrors: LineFieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        // first message per field wins
        if (typeof field === "string" && !(field in fieldErrors)) {
          (fieldErrors as Record<string, string>)[field] = issue.message;
        }
      }
      errorsByLineId[line.id] = fieldErrors;
    }
  }

  return { valid, errorsByLineId, parsed };
}

/* ------------------------------------------------------------------ */
/* localStorage draft persistence                                      */
/* ------------------------------------------------------------------ */

export const DRAFT_STORAGE_KEY = "tokenwise:analyzer-draft:v1";

const formStateSchema = z.object({
  id: z.string().min(1),
  provider: z.enum(PROVIDER_IDS),
  model: z.string(),
  monthlyRequests: z.string(),
  inputTokens: z.string(),
  outputTokens: z.string(),
  taskType: z.enum(TASK_TYPE_IDS),
  qualityRequirement: z.enum(QUALITY_REQUIREMENT_IDS),
  repeatedPrefixPercentage: z.string(),
  batchEligiblePercentage: z.string(),
});

export function parseStoredDraft(raw: string | null): WorkloadLineFormState[] | null {
  if (!raw) return null;
  try {
    const parsed = z.array(formStateSchema).safeParse(JSON.parse(raw));
    if (parsed.success && parsed.data.length > 0) {
      return parsed.data;
    }
  } catch {
    // corrupted/unavailable storage — fall back to a fresh draft
  }
  return null;
}

export function formatInteger(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}
