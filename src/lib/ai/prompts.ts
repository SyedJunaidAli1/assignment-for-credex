import { PROVIDER_IDS } from "@/data/models";
import { EXTRACTABLE_FIELD_NAMES } from "@/lib/validation/ai-extraction";
import {
  QUALITY_REQUIREMENT_IDS,
  TASK_TYPE_IDS,
} from "@/lib/validation/workload";

/**
 * Groq extraction prompt + strict JSON Schema.
 *
 * The full text here is mirrored in PROMPTS.md — keep them in sync.
 * Groq is used ONLY to extract structured workload information from the
 * user's own description. It never calculates costs, compares prices, or
 * recommends models.
 */

export const SYSTEM_PROMPT = `You extract LLM workload descriptions into structured data for a cost-analysis form. You only extract what the user states. You never calculate costs, prices, savings, or recommendations, and you never invent numbers.

Rules:
1. One workload entry per distinct job, feature, or pipeline the user describes. If the text does not describe any LLM workload, return an empty workloads array and explain briefly in summary.
2. Numbers: only use figures the user states. Normalize stated figures ("40k" -> 40000, "1.5M" -> 1500000). Convert to monthly ONLY when the user explicitly states a per-day or per-week rate ("per day", "daily", "each week"): daily x30, weekly x4, and mark monthlyRequests as inferred. If the period is ambiguous (for example "a nightly job that classifies 200,000 tickets"), return the stated number unchanged, mark monthlyRequests as inferred, and say in notes that the period is ambiguous and must be confirmed. Also mark monthlyRequests as inferred when the user hedges ("around", "about", "roughly", "~").
3. Token counts: set inputTokens/outputTokens ONLY when the user explicitly states average tokens per request. Vague wording ("long prompts", "short replies", "lots of context") means null for that field and list it in missingFields. Never estimate token counts from descriptions.
4. Percentages: set repeatedPrefixPercentage/batchEligiblePercentage ONLY when the user states a percentage or a clearly quantifiable share. Otherwise null + missingFields.
5. Provider/model: map a mentioned provider or model family to the closest provider id from the enum (for example "GPT-4-class models" -> provider "openai", model "GPT-4-class", with provider and model listed in inferredFields). Copy the model name as the user wrote it into model; when no model is stated or mappable, model must be null (never the string "unknown") and listed in missingFields. Provider uses the "unknown" enum value in that case.
6. Task type: choose the closest enum value for what the workload does (support chatbot -> chat; nightly ticket tagging/classifying -> classification_extraction; summarizing documents -> summarization; writing code -> code_generation; answering questions over documents -> rag_qa; multi-step tool-using agents -> agentic). Use "unknown" when unclear.
7. Quality requirement: "must_stay_frontier" only when the user insists on the best/frontier model or states quality mistakes are unacceptable; "cheapest_that_works" only when the user explicitly prioritizes lowest cost; otherwise "good_enough" is NOT a safe default inference — use "unknown" unless the user's wording supports one of the three.
8. inferredFields lists fields whose values you estimated from hedged or indirect wording. missingFields lists fields you could not determine (their values must be null, or "unknown" for enums). Every null/"unknown" field must appear in missingFields.
9. notes: one short factual sentence per workload about extraction ambiguity (for example "Token counts not stated." or "Two volumes mentioned; assigned the monthly figure to this workload."). No advice, no prices, no recommendations.
10. summary: one short sentence stating how many workloads you found and anything the user must confirm.`;

export const EXTRACTION_SCHEMA_NAME = "workload_extraction";

/**
 * Strict-mode JSON Schema: every property required, objects closed with
 * additionalProperties:false, optional values expressed as unions with
 * null (or the "unknown" enum sentinel), per Groq's Structured Outputs
 * requirements for strict mode.
 */
export const EXTRACTION_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["workloads", "summary"],
  properties: {
    workloads: {
      type: "array",
      description:
        "One entry per distinct LLM workload described by the user. Empty if none described.",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "provider",
          "model",
          "monthlyRequests",
          "inputTokens",
          "outputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixPercentage",
          "batchEligiblePercentage",
          "inferredFields",
          "missingFields",
          "notes",
        ],
        properties: {
          provider: {
            type: "string",
            enum: [...PROVIDER_IDS, "unknown"],
          },
          model: {
            type: ["string", "null"],
            description: "Model name as mentioned by the user, or null.",
          },
          monthlyRequests: {
            type: ["integer", "null"],
            description:
              "Requests per month as stated (daily/weekly converted), or null.",
          },
          inputTokens: {
            type: ["integer", "null"],
            description:
              "Average input tokens per request ONLY if explicitly stated, or null.",
          },
          outputTokens: {
            type: ["integer", "null"],
            description:
              "Average output tokens per request ONLY if explicitly stated, or null.",
          },
          taskType: {
            type: "string",
            enum: [...TASK_TYPE_IDS, "unknown"],
          },
          qualityRequirement: {
            type: "string",
            enum: [...QUALITY_REQUIREMENT_IDS, "unknown"],
          },
          repeatedPrefixPercentage: {
            type: ["number", "null"],
            description:
              "Percent of input that is a repeated prefix, only if stated, or null.",
          },
          batchEligiblePercentage: {
            type: ["number", "null"],
            description:
              "Percent of requests that can wait up to 24 hours, only if stated, or null.",
          },
          inferredFields: {
            type: "array",
            items: { type: "string", enum: [...EXTRACTABLE_FIELD_NAMES] },
            description:
              "Fields estimated from hedged or indirect wording; user must confirm.",
          },
          missingFields: {
            type: "array",
            items: { type: "string", enum: [...EXTRACTABLE_FIELD_NAMES] },
            description:
              "Fields that could not be determined; user must provide them.",
          },
          notes: {
            type: ["string", "null"],
            description: "One short factual sentence about extraction ambiguity.",
          },
        },
      },
    },
    summary: {
      type: ["string", "null"],
      description:
        "One short sentence: how many workloads were found and what to confirm.",
    },
  },
} as const;
