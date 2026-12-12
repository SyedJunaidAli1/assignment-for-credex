import { NextResponse } from "next/server";
import { z } from "zod";

import { AiExtractionError, extractWorkloads } from "@/lib/ai/groq";
import { checkAiRateLimit } from "@/lib/rate-limit/rate-limit";

/**
 * POST /api/analyze — natural-language workload extraction via Groq.
 *
 * This route ONLY extracts structured workload data from the user's text.
 * It never calculates costs or returns financial figures. All AI calls are
 * server-side; the API key never reaches the client.
 */

export const runtime = "nodejs";

const MAX_TEXT_LENGTH = 4000;
const MAX_BODY_BYTES = 20_000;

const analyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, "Please describe your workloads in a bit more detail.")
    .max(MAX_TEXT_LENGTH, `Please keep it under ${MAX_TEXT_LENGTH} characters.`),
});

function errorResponse(
  status: number,
  code: string,
  message: string,
  headers?: Record<string, string>,
) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return errorResponse(
      413,
      "request_too_large",
      "That description is too large. Please shorten it and try again.",
    );
  }

  const rateLimit = checkAiRateLimit(clientIp(request));
  if (!rateLimit.allowed) {
    const message =
      rateLimit.reason === "daily_cap"
        ? "The free AI extraction limit for today has been reached. Manual entry below always works."
        : "Too many AI extraction requests. Please wait a moment — or use manual entry below.";
    return errorResponse(429, rateLimit.reason, message, {
      "Retry-After": String(rateLimit.retryAfterSeconds),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(
      400,
      "invalid_json",
      "Expected a JSON body with a text description.",
    );
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return errorResponse(
      400,
      "validation_error",
      issue?.message ?? "Please check the description and try again.",
    );
  }

  try {
    const extraction = await extractWorkloads(parsed.data.text);
    return NextResponse.json(extraction);
  } catch (error) {
    if (error instanceof AiExtractionError) {
      const status =
        error.code === "not_configured"
          ? 503
          : error.code === "timeout"
            ? 504
            : 502;
      return errorResponse(status, error.code, error.message);
    }
    console.error("Unexpected error in /api/analyze");
    return errorResponse(
      500,
      "internal_error",
      "Something went wrong. You can enter your workloads manually below.",
    );
  }
}
