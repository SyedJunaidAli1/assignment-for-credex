import "server-only";

import Groq from "groq-sdk";

import {
  EXTRACTION_JSON_SCHEMA,
  EXTRACTION_SCHEMA_NAME,
  SYSTEM_PROMPT,
} from "@/lib/ai/prompts";
import {
  workloadExtractionSchema,
  type WorkloadExtraction,
} from "@/lib/validation/ai-extraction";

/**
 * Server-side Groq extraction client.
 *
 * Model choice (verified against Groq's official Structured Outputs docs
 * on 2026-12-12): `openai/gpt-oss-20b` is a production model that supports
 * Strict mode (`strict: true`, constrained decoding), listed at $0.17/$0.36
 * per 1M input/output tokens on Groq's models page. Override with the
 * GROQ_MODEL environment variable; any replacement must also support
 * Strict mode with the schema in prompts.ts.
 */

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";

export type AiExtractionErrorCode =
  | "not_configured"
  | "timeout"
  | "invalid_output"
  | "upstream";

export class AiExtractionError extends Error {
  readonly code: AiExtractionErrorCode;

  constructor(code: AiExtractionErrorCode, message: string) {
    super(message);
    this.name = "AiExtractionError";
    this.code = code;
  }
}

let client: Groq | null = null;

function getGroqClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new AiExtractionError(
      "not_configured",
      "AI extraction is not configured on this deployment.",
    );
  }
  client ??= new Groq({
    apiKey,
    timeout: 25_000,
    maxRetries: 0,
  });
  return client;
}

function isTimeoutError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const name = (error as { name?: unknown }).name;
  return (
    name === "APIConnectionTimeoutError" ||
    name === "AbortError" ||
    (typeof name === "string" && name.toLowerCase().includes("timeout"))
  );
}

export async function extractWorkloads(
  userText: string,
): Promise<WorkloadExtraction> {
  const groq = getGroqClient();
  const model = process.env.GROQ_MODEL ?? DEFAULT_GROQ_MODEL;

  let content: string | null;
  try {
    const completion = await groq.chat.completions.create({
      model,
      temperature: 0,
      max_completion_tokens: 1500,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userText },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: EXTRACTION_SCHEMA_NAME,
          strict: true,
          schema: EXTRACTION_JSON_SCHEMA,
        },
      },
    });
    content = completion.choices[0]?.message?.content ?? null;
  } catch (error) {
    if (isTimeoutError(error)) {
      throw new AiExtractionError(
        "timeout",
        "AI extraction timed out. You can enter your workloads manually below.",
      );
    }
    // Include the upstream status/message for operators in server logs
    // only; never forward raw provider errors (or the user's text) to
    // clients. The message is truncated — it describes the failing
    // parameter/model/schema, not user content.
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? (error as { status?: unknown }).status
        : undefined;
    const providerMessage =
      typeof error === "object" &&
      error !== null &&
      "message" in error &&
      typeof (error as { message?: unknown }).message === "string"
        ? ((error as { message: string }).message).slice(0, 300)
        : "no message";
    console.error(
      `Groq extraction failed (status: ${typeof status === "number" ? status : "unknown"}): ${providerMessage}`,
    );
    throw new AiExtractionError(
      "upstream",
      "AI extraction is temporarily unavailable. You can enter your workloads manually below.",
    );
  }

  if (!content) {
    throw new AiExtractionError(
      "invalid_output",
      "AI extraction returned no data. You can enter your workloads manually below.",
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(content);
  } catch {
    throw new AiExtractionError(
      "invalid_output",
      "AI extraction returned malformed data. You can enter your workloads manually below.",
    );
  }

  const validated = workloadExtractionSchema.safeParse(parsedJson);
  if (!validated.success) {
    console.error(
      `Groq extraction output failed validation (${validated.error.issues.length} issue(s))`,
    );
    throw new AiExtractionError(
      "invalid_output",
      "AI extraction returned invalid data. You can enter your workloads manually below.",
    );
  }

  return validated.data;
}
