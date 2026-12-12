import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { ConditionalRecommendation } from "@/components/reports/conditional-recommendation";
import { LeadCaptureForm } from "@/components/reports/lead-capture-form";
import { SavingsChart } from "@/components/reports/savings-chart";
import { SummaryCards } from "@/components/reports/summary-cards";
import { WorkloadCards } from "@/components/reports/workload-cards";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicReport } from "@/db/queries/reports";
import { formatUsd } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report) {
    return {
      title: "Report not found",
      description: "This TokenWise report could not be found.",
    };
  }
  const title = `TokenWise report: save ${formatUsd(report.monthlySavings)}/month`;
  const description = `Estimated LLM savings of ${formatUsd(report.monthlySavings)}/month (${report.savingsPercentage.toFixed(1)}%) — ${formatUsd(report.currentMonthlyCost)}/mo optimized to ${formatUsd(report.optimizedMonthlyCost)}/mo.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: `/reports/${report.publicId}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/reports/${report.publicId}/twitter-image`],
    },
  };
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report) notFound();

  const assumptions = report.summary.assumptions;
  const priceCheckedAt =
    report.summary.workloads[0]?.currentModel.priceCheckedAt;

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
      <div className="space-y-3">
        <Badge variant="secondary">Public report</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Your TokenWise savings report
        </h1>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" aria-hidden />
            Generated{" "}
            {report.createdAt.toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          <span>Share this page&apos;s URL with your team — no login needed.</span>
        </p>
      </div>

      <SummaryCards report={report} />

      <SavingsChart levers={report.summary.leverSavings} />

      <WorkloadCards workloads={report.summary.workloads} />

      <ConditionalRecommendation monthlySavings={report.monthlySavings} />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Assumptions &amp; method</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <p>
            Levers are applied in sequence — downgrade, caching, batch,
            routing, then committed capacity — each only to the traffic
            still eligible for it, so savings are never double-counted.
          </p>
          <p>
            Prompt caching assumes a{" "}
            {(assumptions.cacheHitRate * 100).toFixed(0)}% cache hit rate on
            the repeated prefix (never 100%), using each provider&apos;s
            published cache write/read prices and minimum prefix lengths.
            Intelligent routing assumes{" "}
            {(assumptions.routingSimpleShare * 100).toFixed(0)}% of requests
            are simple and can use a smaller model. Committed capacity is
            Meterline&apos;s hypothetical{" "}
            {(assumptions.committedCapacityDiscount * 100).toFixed(0)}%
            scenario discount, shown separately above.
          </p>
          {priceCheckedAt ? (
            <p>
              Model pricing verified against official provider pages on{" "}
              {priceCheckedAt} (see PRICING_SOURCES.md in the project).
              Estimates only — validate any model change on your own
              traffic before switching production workloads.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <LeadCaptureForm
        publicId={report.publicId}
        monthlySavings={report.monthlySavings}
      />
    </section>
  );
}
