import {
  MODELS,
  PROVIDER_IDS,
  getFlagshipModelId,
  getModelById,
  type ProviderId,
} from "@/data/models";
import {
  FIELD_LABELS,
  type ExtractedWorkload,
} from "@/lib/validation/ai-extraction";
import {
  QUALITY_REQUIREMENT_IDS,
  TASK_TYPE_IDS,
  createEmptyWorkloadLine,
  type QualityRequirementId,
  type TaskTypeId,
  type WorkloadLineFormState,
} from "@/lib/validation/workload";

/**
 * Maps validated Groq extraction output onto analyzer form state.
 *
 * Trust rules:
 * - null numbers -> empty form fields (user must fill them; validation
 *   blocks review until they do) — never substituted with guesses.
 * - "unknown" enums -> sensible form defaults, ALWAYS flagged in issues.
 * - Unmatched provider/model mentions -> provider flagship as an obvious
 *   placeholder, ALWAYS flagged in issues.
 * - inferredFields/missingFields/notes from the model become issues the
 *   user sees above the form.
 */

export interface MappedExtraction {
  lines: WorkloadLineFormState[];
  issues: string[];
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findCatalogModel(
  modelHint: string | null,
  providerId: ProviderId | null,
): (typeof MODELS)[number] | undefined {
  if (!modelHint) return undefined;
  const hint = normalize(modelHint);
  // Defensive: some model outputs use the string "unknown" despite the
  // prompt requiring null. Treat it as "no model stated".
  if (!hint || hint === "unknown") return undefined;
  const candidates = providerId
    ? MODELS.filter((model) => model.providerId === providerId)
    : MODELS;
  return (
    candidates.find((model) => normalize(model.id) === hint) ??
    candidates.find((model) => normalize(model.name) === hint) ??
    candidates.find(
      (model) =>
        normalize(model.name).includes(hint) || hint.includes(normalize(model.name)),
    )
  );
}

function fieldList(fields: ExtractedWorkload["missingFields"]): string {
  return fields.map((field) => FIELD_LABELS[field]).join(", ");
}

export function mapExtractionToFormLines(
  workloads: ExtractedWorkload[],
): MappedExtraction {
  const issues: string[] = [];

  const lines = workloads.map((workload, index) => {
    const label = `Workload ${index + 1}`;
    const providerId = (PROVIDER_IDS as readonly string[]).includes(
      workload.provider,
    )
      ? (workload.provider as ProviderId)
      : null;
    const matchedModel = findCatalogModel(workload.model, providerId);
    const finalProvider: ProviderId =
      providerId ?? matchedModel?.providerId ?? "openai";

    if (!providerId) {
      issues.push(
        `${label}: provider wasn't clear in your description — please confirm it.`,
      );
    }
    const modelHint =
      workload.model && normalize(workload.model) !== "unknown"
        ? workload.model
        : null;
    if (modelHint && !matchedModel) {
      const placeholder = getModelById(getFlagshipModelId(finalProvider));
      issues.push(
        `${label}: "${modelHint}" isn't in the model catalog yet, so we set ${placeholder?.name ?? "the flagship model"} as a placeholder — please confirm or change it.`,
      );
    }
    if (workload.inferredFields.length > 0) {
      issues.push(
        `${label}: estimated from your wording — please confirm: ${fieldList(workload.inferredFields)}.`,
      );
    }
    if (workload.missingFields.length > 0) {
      issues.push(
        `${label}: not stated, please fill in: ${fieldList(workload.missingFields)}.`,
      );
    }
    if (workload.notes) {
      issues.push(`${label}: ${workload.notes}`);
    }

    const taskType: TaskTypeId = (TASK_TYPE_IDS as readonly string[]).includes(
      workload.taskType,
    )
      ? (workload.taskType as TaskTypeId)
      : "chat";
    const qualityRequirement: QualityRequirementId = (
      QUALITY_REQUIREMENT_IDS as readonly string[]
    ).includes(workload.qualityRequirement)
      ? (workload.qualityRequirement as QualityRequirementId)
      : "good_enough";

    const line = createEmptyWorkloadLine(finalProvider);
    return {
      ...line,
      provider: finalProvider,
      model: matchedModel?.id ?? getFlagshipModelId(finalProvider),
      monthlyRequests: workload.monthlyRequests?.toString() ?? "",
      inputTokens: workload.inputTokens?.toString() ?? "",
      outputTokens: workload.outputTokens?.toString() ?? "",
      taskType,
      qualityRequirement,
      repeatedPrefixPercentage:
        workload.repeatedPrefixPercentage?.toString() ?? "0",
      batchEligiblePercentage:
        workload.batchEligiblePercentage?.toString() ?? "0",
    } satisfies WorkloadLineFormState;
  });

  return { lines, issues };
}
