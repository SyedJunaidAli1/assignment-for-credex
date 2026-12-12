import { ArrowRight, TrendingDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  exampleLevers,
  exampleTotals,
  exampleWorkloads,
} from "@/data/landing";
import { formatUsd } from "@/lib/utils";

/**
 * Illustrative product preview. All figures come from src/data/landing.ts
 * and are labeled as an example wherever they appear.
 */
export function ProductPreview() {
  const maxLever = Math.max(...exampleLevers.map((lever) => lever.monthlySavings));

  return (
    <Card className="mx-auto w-full max-w-5xl overflow-hidden text-left shadow-lg">
      <CardHeader className="border-b bg-muted/40 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingDown className="h-4 w-4 text-primary" aria-hidden />
            Example optimization report
          </CardTitle>
          <Badge variant="secondary">Illustrative example</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Current / month
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {formatUsd(exampleTotals.currentMonthlyCost)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Optimized / month
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">
              {formatUsd(exampleTotals.optimizedMonthlyCost)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Monthly savings
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {formatUsd(exampleTotals.monthlySavings)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Annual savings
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {formatUsd(exampleTotals.annualSavings)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="pb-2 pr-4 font-medium">Workload</th>
                <th className="pb-2 pr-4 font-medium">Current model</th>
                <th className="pb-2 pr-4 text-right font-medium">Now</th>
                <th className="px-2 pb-2 font-medium" aria-hidden>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </th>
                <th className="pb-2 pr-4 font-medium">Recommended</th>
                <th className="pb-2 text-right font-medium">Optimized</th>
              </tr>
            </thead>
            <tbody>
              {exampleWorkloads.map((workload) => (
                <tr key={workload.name} className="border-b last:border-0">
                  <td className="py-3 pr-4">
                    <span className="font-medium">{workload.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {workload.task}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {workload.currentModel}
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {formatUsd(workload.currentMonthlyCost)}
                  </td>
                  <td className="px-2 py-3" aria-hidden>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {workload.recommendedModel}
                  </td>
                  <td className="py-3 text-right font-medium tabular-nums text-primary">
                    {formatUsd(workload.optimizedMonthlyCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Where the savings come from
          </p>
          <ul className="mt-3 space-y-2.5">
            {exampleLevers.map((lever) => (
              <li key={lever.label} className="flex items-center gap-3 text-sm">
                <span className="w-36 shrink-0 text-muted-foreground">
                  {lever.label}
                </span>
                <span
                  className="h-2.5 rounded-full bg-primary"
                  style={{
                    width: `${Math.round((lever.monthlySavings / maxLever) * 100)}%`,
                    maxWidth: "55%",
                  }}
                  aria-hidden
                />
                <span className="font-medium tabular-nums">
                  {formatUsd(lever.monthlySavings)}/mo
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Levers are applied in sequence to the traffic that remains
            eligible for each one, so savings are never double-counted.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
