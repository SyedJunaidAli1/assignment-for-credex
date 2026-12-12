import { NextResponse } from "next/server";

import { getPublicReport } from "@/db/queries/reports";
import { apiError } from "@/lib/reports/calculate-request";

/**
 * GET /api/reports/[id] — public report JSON.
 * Returns only report/workload data. Lead PII is never selected.
 */

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const report = await getPublicReport(id);
  if (!report) {
    return apiError(404, "report_not_found", "Report not found.");
  }
  return NextResponse.json({
    publicId: report.publicId,
    createdAt: report.createdAt,
    currentMonthlyCost: report.currentMonthlyCost,
    optimizedMonthlyCost: report.optimizedMonthlyCost,
    monthlySavings: report.monthlySavings,
    annualSavings: report.annualSavings,
    savingsPercentage: report.savingsPercentage,
    summary: report.summary,
  });
}
