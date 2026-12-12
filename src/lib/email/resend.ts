import "server-only";

import { Resend } from "resend";

/**
 * Transactional email via Resend (server-only).
 *
 * If RESEND_API_KEY is not configured, sending throws `not_configured`
 * and callers preserve the saved lead while reporting `emailSent: false`
 * — the report link recovery path stays available on the report page.
 */

export class EmailNotConfiguredError extends Error {
  constructor() {
    super("Email delivery is not configured on this deployment.");
    this.name = "EmailNotConfiguredError";
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendReportEmail(input: {
  to: string;
  reportUrl: string;
  monthlySavings: number;
  savingsPercentage: number;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new EmailNotConfiguredError();

  const from =
    process.env.RESEND_FROM_EMAIL ?? "TokenWise <onboarding@resend.dev>";
  const resend = new Resend(apiKey);

  const savingsText = `$${input.monthlySavings.toFixed(0)}/month (${input.savingsPercentage.toFixed(0)}%)`;
  const subject = "Your TokenWise savings report";
  const text = [
    "Thanks for using TokenWise.",
    "",
    `Your report estimates savings of about ${savingsText} on LLM API costs.`,
    "",
    `View your report: ${input.reportUrl}`,
    "",
    "Estimates are based on published pricing and the assumptions shown in the report. Validate any model change on your own traffic before switching production workloads.",
  ].join("\n");
  const html = `<!doctype html>
<html><body style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
<p>Thanks for using TokenWise.</p>
<p>Your report estimates savings of about <strong>${escapeHtml(savingsText)}</strong> on LLM API costs.</p>
<p><a href="${escapeHtml(input.reportUrl)}" style="color:#0f766e;font-weight:600">View your report</a></p>
<p style="color:#52525b;font-size:13px">Estimates are based on published pricing and the assumptions shown in the report. Validate any model change on your own traffic before switching production workloads.</p>
</body></html>`;

  const { error } = await resend.emails.send({
    from,
    to: input.to,
    subject,
    text,
    html,
  });
  if (error) {
    // Log the provider error code server-side for operators; never
    // forward raw provider payloads to clients.
    console.error(`Resend send failed: ${error.name}: ${error.message}`);
    throw new Error("Email delivery failed.");
  }
}

export function reportUrlFor(publicId: string): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/reports/${publicId}`;
}
