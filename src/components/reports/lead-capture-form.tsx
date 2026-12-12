"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, Copy, Mail, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SPEND_BAND_OPTIONS = [
  { value: "", label: "Prefer not to say" },
  { value: "under_1k", label: "Under $1k / month" },
  { value: "1k_10k", label: "$1k – $10k / month" },
  { value: "10k_50k", label: "$10k – $50k / month" },
  { value: "50k_plus", label: "$50k+ / month" },
];

interface LeadCaptureFormProps {
  publicId: string;
  monthlySavings: number;
}

export function LeadCaptureForm({
  publicId,
  monthlySavings,
}: LeadCaptureFormProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobRole, setJobRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<
    "emailed" | "saved_no_email" | "duplicate" | null
  >(null);
  const [copied, setCopied] = useState(false);

  const lowSavings = monthlySavings < 50;
  const reportUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/reports/${publicId}`
      : `/reports/${publicId}`;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicId,
          email: email.trim(),
          companyName: companyName.trim() || undefined,
          jobRole: jobRole.trim() || undefined,
          monthlySpendBand: monthlySpendBand || undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: { message?: string };
        saved?: boolean;
        duplicate?: boolean;
        emailSent?: boolean;
      } | null;
      if (!response.ok) {
        setError(
          payload?.error?.message ??
            "Could not save your report. Please try again.",
        );
        return;
      }
      if (payload?.duplicate) setSuccess("duplicate");
      else if (payload?.emailSent) setSuccess("emailed");
      else setSuccess("saved_no_email");
    } catch {
      setError("Network error. Please try again, or copy this page's link.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(reportUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Mail className="h-4 w-4 text-primary" aria-hidden />
          {lowSavings
            ? "Get notified about price drops"
            : "Save this report to your inbox"}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {lowSavings
            ? "Your setup is already efficient — save the report and we'll email you if provider price drops make a bigger saving possible."
            : "We'll email you a link to this report so you can share it with your team. Your email never appears on the public report page."}
        </p>
      </CardHeader>
      <CardContent>
        {success ? (
          <div className="space-y-3">
            <p
              className={
                "flex items-start gap-2 rounded-md px-4 py-3 text-sm " +
                (success === "saved_no_email"
                  ? "border border-amber-300 bg-amber-50 text-amber-900"
                  : "border border-primary/30 bg-primary/5 text-foreground")
              }
              role="status"
            >
              {success === "saved_no_email" ? (
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              )}
              <span>
                {success === "emailed" &&
                  "Saved! We've emailed your report link — check your inbox."}
                {success === "duplicate" &&
                  "This report is already saved to that email address."}
                {success === "saved_no_email" &&
                  "Your report is saved, but the email couldn't be sent right now. Copy the link below to keep it."}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-md border bg-muted/40 px-3 py-1.5 text-xs break-all">
                {reportUrl}
              </code>
              <Button type="button" variant="outline" size="sm" onClick={copyLink}>
                <Copy aria-hidden />
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lead-email">Email (required)</Label>
                <Input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  autoComplete="email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead-company">Company (optional)</Label>
                <Input
                  id="lead-company"
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                  placeholder="Acme Inc."
                  autoComplete="organization"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead-role">Job role (optional)</Label>
                <Input
                  id="lead-role"
                  value={jobRole}
                  onChange={(event) => setJobRole(event.target.value)}
                  placeholder="e.g. Platform engineer"
                  autoComplete="organization-title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead-spend">Monthly LLM spend (optional)</Label>
                <div className="relative">
                  <select
                    id="lead-spend"
                    value={monthlySpendBand}
                    onChange={(event) => setMonthlySpendBand(event.target.value)}
                    className="flex h-9 w-full appearance-none rounded-md border border-input bg-transparent px-3 py-1 pr-8 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {SPEND_BAND_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                </div>
              </div>
            </div>
            {error ? (
              <p
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={submitting || !email.trim()}>
              {submitting ? "Saving…" : "Save report"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
