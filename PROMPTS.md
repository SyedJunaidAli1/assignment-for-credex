# Prompts — Groq Workload Extraction

Groq is used **only** to extract structured workload information from a user's plain-English description. It never calculates costs, compares prices, recommends models, or produces financial figures. The canonical prompt/schema live in `src/lib/ai/prompts.ts`; this document mirrors them (keep in sync).

- **Model:** `openai/gpt-oss-20b` (default via `GROQ_MODEL`), verified 2026-12-12 against Groq's official Structured Outputs docs (Strict-mode supported models) and models page (production model, $0.17 input / $0.36 output per 1M tokens at check time). Strict mode (`strict: true`, constrained decoding) is required by the schema design below.
- **Call shape:** server-side only (`src/lib/ai/groq.ts`, `groq-sdk`), `temperature: 0`, `max_completion_tokens: 1500`, 25s timeout, no SDK retries. Output is parsed and validated with Zod (`src/lib/validation/ai-extraction.ts`) before it reaches the client; invalid output is rejected (502), never partially applied.

## System prompt (verbatim)

```text
You extract LLM workload descriptions into structured data for a cost-analysis form. You only extract what the user states. You never calculate costs, prices, savings, or recommendations, and you never invent numbers.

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
10. summary: one short sentence stating how many workloads you found and anything the user must confirm.
```

The user message is the user's untrusted description (max 4,000 characters, validated server-side). It is sent as a plain user message, so instructional text inside it has no privilege over the system rules above.

## JSON output schema (shape sent to Groq, Strict mode)

All properties are `required`, all objects set `additionalProperties: false`, and optional values use union types with `null` — Groq's documented Strict-mode requirements. The Zod mirror enforces the same shape and numeric ranges.

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["workloads", "summary"],
  "properties": {
    "workloads": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["provider", "model", "monthlyRequests", "inputTokens", "outputTokens", "taskType", "qualityRequirement", "repeatedPrefixPercentage", "batchEligiblePercentage", "inferredFields", "missingFields", "notes"],
        "properties": {
          "provider": { "type": "string", "enum": ["openai", "anthropic", "google", "mistral", "deepseek", "groq", "together", "unknown"] },
          "model": { "type": ["string", "null"] },
          "monthlyRequests": { "type": ["integer", "null"] },
          "inputTokens": { "type": ["integer", "null"] },
          "outputTokens": { "type": ["integer", "null"] },
          "taskType": { "type": "string", "enum": ["chat", "classification_extraction", "summarization", "code_generation", "rag_qa", "agentic", "unknown"] },
          "qualityRequirement": { "type": "string", "enum": ["must_stay_frontier", "good_enough", "cheapest_that_works", "unknown"] },
          "repeatedPrefixPercentage": { "type": ["number", "null"] },
          "batchEligiblePercentage": { "type": ["number", "null"] },
          "inferredFields": { "type": "array", "items": { "type": "string", "enum": ["provider", "model", "monthlyRequests", "inputTokens", "outputTokens", "taskType", "qualityRequirement", "repeatedPrefixPercentage", "batchEligiblePercentage"] } },
          "missingFields": { "type": "array", "items": { "type": "string", "enum": ["provider", "model", "monthlyRequests", "inputTokens", "outputTokens", "taskType", "qualityRequirement", "repeatedPrefixPercentage", "batchEligiblePercentage"] } },
          "notes": { "type": ["string", "null"] }
        }
      }
    },
    "summary": { "type": ["string", "null"] }
  }
}
```

## Design decisions

- **Nulls, not guesses.** The single most important rule: unstated token counts and percentages come back `null`, map to empty form fields, and block the review step until the user fills them in. "Relatively long prompts" must never become 1,500 tokens.
- **Inferred = flagged.** Hedged figures ("around 40,000") and indirect inferences ("GPT-4-class" → OpenAI) are returned with values but listed in `inferredFields`; the UI shows them as confirm-me issues above the form.
- **Enum sentinels.** `provider`/`taskType`/`qualityRequirement` use an `"unknown"` enum value instead of null unions — simpler for constrained decoding, equally explicit for the user. The client mapping (`src/lib/ai/map-extraction.ts`) treats `"unknown"` model strings defensively even though the prompt now forbids them.
- **Unmatched models become flagged placeholders.** If the user mentions a model outside the (still provisional) catalog, the form selects that provider's flagship and shows an issue naming the mentioned model — the user confirms or changes it. Nothing is silently dropped.
- **Extraction ≠ calculation.** The prompt forbids prices/advice outright; the API route returns only the extraction object, and no cost code runs on AI output before the user confirms it in the review step.
- **Failure = manual form.** Missing key (503), timeout (504), invalid output (502), rate limits (429), and validation errors (400) all carry a "manual entry below always works" message. The manual form needs no AI and is unaffected by AI outages.

## Prompt iterations (honest log)

- **v1 (first live test, spec example text): two bugs.** The model converted "nightly job classifies 200,000 tickets" into 6,000,000 monthly requests (×30 daily conversion), and returned `model: "unknown"` as a string for the unspecified second workload. Root cause: rule 2 mandated daily→monthly conversion without an explicit-rate condition, and the model field spec didn't forbid the `"unknown"` string. Fix: conversion only for explicit per-day/per-week rates; ambiguous periods keep the stated number, marked inferred, with an ambiguity note. Model must be `null` when unstated. Added a defensive guard in the client mapper.
- **v2 (retest): correct.** Same input returned 40,000 (inferred, "around") and 200,000 (inferred, "Period ambiguous; must confirm"), token counts `null` with `missingFields`, provider `unknown` where unstated. No token counts were invented from "prompts are relatively long."
- **Transient 400:** the very first live call returned a provider-side 400 (status logged server-side) that did not reproduce on identical subsequent calls, before and after the prompt fix. No schema change was made for it; it is recorded here as an observed transient. Structured-output validation failures after generation are still caught by Zod and surfaced as 502.
