import { NextResponse } from "next/server";
import { z } from "zod";

import { createLead, getPublicReport } from "@/db/queries/reports";
import { EmailNotConfiguredError, reportUrlFor, sendReportEmail } from "@/lib/email/resend";
import { checkFixedWindowRateLimit } from "@/lib/rate-limit/rate-limit";
import { apiError, clientIp } from "@/lib/reports/calculate-request";

/**
 * POST /api/leads — save a report to an email address and send the link.
 * The lead is preserved even if email delivery fails; the response then
 * reports emailSent:false so the user can copy the link from the page.
 */

export const runtime = "nodejs";

const MAX_BODY_BYTES = 10_000;

export const SPEND_BANDS = [
  "under_1k",
  "1k_10k",
  "10k_50k",
  "50k_plus",
] as const;

const leadRequestSchema = z.object({
  publicId: z.string().trim().min(1).max(64),
  email: z.email({ error: "Enter a valid email address." }).max(254),
  companyName: z.string().trim().max(120).optional(),
  jobRole: z.string().trim().max(80).optional(),
  monthlySpendBand: z.enum(SPEND_BANDS).optional(),
});

function cleanOptional(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return apiError(413, "request_too_large", "That request is too large.");
  }

  const rateLimit = checkFixedWindowRateLimit(
    "leads",
    clientIp(request),
    5,
    60 * 60 * 1000,
  );
  if (!rateLimit.allowed) {
    return apiError(
      429,
      "rate_limited",
      "Too many save attempts. Please wait a while and try again.",
      { "Retry-After": String(rateLimit.retryAfterSeconds) },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_json", "Expected a JSON body.");
  }

  const parsed = leadRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return apiError(
      400,
      "validation_error",
      issue?.message ?? "Please check the form and try again.",
    );
  }

  try {
    const result = await createLead({
      publicId: parsed.data.publicId,
      email: parsed.data.email,
      companyName: cleanOptional(parsed.data.companyName),
      jobRole: cleanOptional(parsed.data.jobRole),
      monthlySpendBand: parsed.data.monthlySpendBand ?? null,
    });

    if (result.status === "report_not_found") {
      return apiError(404, "report_not_found", "Report not found.");
    }
    if (result.status === "duplicate") {
      return NextResponse.json({
        saved: true,
        duplicate: true,
        emailSent: false,
      });
    }

    const report = await getPublicReport(parsed.data.publicId);
    let emailSent = false;
    try {
      await sendReportEmail({
        to: parsed.data.email,
        reportUrl: reportUrlFor(parsed.data.publicId),
        monthlySavings: report?.monthlySavings ?? 0,
        savingsPercentage: report?.savingsPercentage ?? 0,
      });
      emailSent = true;
    } catch (error) {
      if (error instanceof EmailNotConfiguredError) {
        console.error("Lead saved but email is not configured.");
      } else {
        console.error("Lead saved but email delivery failed.");
      }
    }

    return NextResponse.json({ saved: true, duplicate: false, emailSent });
  } catch {
    console.error("Unexpected error while saving lead");
    return apiError(
      500,
      "internal_error",
      "Could not save your report. Please try again, or copy this page's link.",
    );
  }
}
