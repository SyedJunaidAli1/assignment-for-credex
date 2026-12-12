import { PiggyBank } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { PublicReport } from "@/db/queries/reports";
import { formatUsd } from "@/lib/utils";

export function SummaryCards({ report }: { report: PublicReport }) {
  const stats = [
    {
      label: "Current spending",
      value: formatUsd(report.currentMonthlyCost),
      sub: "per month",
    },
    {
      label: "Optimized spending",
      value: formatUsd(report.optimizedMonthlyCost),
      sub: "per month, after all levers",
      highlight: true,
    },
    {
      label: "Monthly savings",
      value: formatUsd(report.monthlySavings),
      sub: "per month",
      highlight: true,
    },
    {
      label: "Annual savings",
      value: formatUsd(report.annualSavings),
      sub: "per year",
    },
  ];

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-5 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <PiggyBank className="h-5 w-5 text-primary" aria-hidden />
            Estimated savings: {formatUsd(report.monthlySavings)}/month
          </h2>
          <Badge variant="secondary">
            {report.savingsPercentage.toFixed(1)}% of current spend
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border bg-muted/30 px-4 py-3"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {stat.label}
              </p>
              <p
                className={
                  "mt-1 text-2xl font-semibold tracking-tight tabular-nums " +
                  (stat.highlight ? "text-primary" : "")
                }
              >
                {stat.value}
              </p>
              <p className="text-xs text-muted-foreground">{stat.sub}</p>
            </div>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Optimized spending includes the committed-capacity scenario
          discount (shown separately in the breakdown). Before committed
          capacity it is {formatUsd(report.summary.preCommitOptimizedMonthlyCost)}
          /month.
        </p>
      </CardContent>
    </Card>
  );
}
