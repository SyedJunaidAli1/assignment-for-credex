import { NextResponse } from "next/server";
import { z } from "zod";

import { CostEngineError } from "@/lib/cost-engine/types";
import { workloadLineInputSchema } from "@/lib/validation/workload";

export const calculateRequestSchema = z.object({
  workloads: z
    .array(workloadLineInputSchema)
    .min(1, "Add at least one workload line.")
    .max(20, "A report can contain at most 20 workload lines."),
});

export type CalculateRequest = z.infer<typeof calculateRequestSchema>;

export function apiError(
  status: number,
  code: string,
  message: string,
  headers?: Record<string, string>,
) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export function handleCostEngineError(error: unknown): NextResponse {
  if (error instanceof CostEngineError) {
    return apiError(400, error.code, error.message);
  }
  console.error(
    `Unexpected error while calculating report: ${
      error instanceof Error ? error.message.slice(0, 400) : "unknown error"
    }`,
  );
  return apiError(
    500,
    "internal_error",
    "Something went wrong while calculating your report. Please try again.",
  );
}
