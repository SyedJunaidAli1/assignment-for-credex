import { NextResponse } from "next/server";

import { checkFixedWindowRateLimit } from "@/lib/rate-limit/rate-limit";
import { optimizeWorkloads } from "@/lib/cost-engine/index";
import {
  apiError,
  calculateRequestSchema,
  clientIp,
  handleCostEngineError,
} from "@/lib/reports/calculate-request";

/**
 * POST /api/calculate — stateless cost calculation.
 * Validates workloads, runs the cost engine, returns the summary.
 * Persists nothing (use POST /api/reports for a shareable report).
 */

export const runtime = "nodejs";

const MAX_BODY_BYTES = 100_000;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return apiError(413, "request_too_large", "That request is too large.");
  }

  const rateLimit = checkFixedWindowRateLimit(
    "calculate",
    clientIp(request),
    30,
    60_000,
  );
  if (!rateLimit.allowed) {
    return apiError(
      429,
      "rate_limited",
      "Too many calculation requests. Please wait a moment and try again.",
      { "Retry-After": String(rateLimit.retryAfterSeconds) },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_json", "Expected a JSON body with workloads.");
  }

  const parsed = calculateRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return apiError(
      400,
      "validation_error",
      issue?.message ?? "Please check the workloads and try again.",
    );
  }

  try {
    const summary = optimizeWorkloads(parsed.data.workloads);
    return NextResponse.json({ summary });
  } catch (error) {
    return handleCostEngineError(error);
  }
}
