import { ArrowRight, Check, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getProviderById } from "@/data/models";
import type { WorkloadOptimization } from "@/lib/cost-engine/types";
import {
  qualityRequirementLabel,
  taskTypeLabel,
} from "@/lib/validation/workload";
import { formatUsd, formatUsdFull } from "@/lib/utils";

function providerName(providerId: string): string {
  return getProviderById(providerId as never)?.name ?? providerId;
}

const leverLabels: { key: keyof WorkloadOptimization["leverSavings"]; label: string }[] = [
  { key: "modelDowngrade", label: "Model downgrade" },
  { key: "promptCaching", label: "Prompt caching" },
  { key: "batchPricing", label: "Batch pricing" },
  { key: "intelligentRouting", label: "Intelligent routing" },
  { key: "committedCapacity", label: "Committed capacity" },
];

export function WorkloadCards({
  workloads,
}: {
  workloads: WorkloadOptimization[];
}) {
  return (
    <section className="space-y-6" aria-label="Per-workload breakdown">
      <h2 className="text-xl font-semibold tracking-tight">
        Per-workload breakdown
      </h2>
      {workloads.map((workload, index) => {
        const positiveLevers = leverLabels.filter(
          (lever) => workload.leverSavings[lever.key] > 0,
        );
        return (
          <Card key={`${workload.input.provider}-${workload.input.model}-${index}`}>
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                Workload {index + 1}
                <Badge variant="secondary">
                  {taskTypeLabel(workload.input.taskType)}
                </Badge>
                <Badge variant="outline">
                  {qualityRequirementLabel(workload.input.qualityRequirement)}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm">
                  <span className="font-medium">{workload.currentModel.name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    ({providerName(workload.currentModel.providerId)}) —{" "}
                    {formatUsdFull(workload.currentMonthlyCost)}/mo
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="text-sm">
                  <span className="font-medium text-primary">
                    {workload.recommendedModel.name}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    ({providerName(workload.recommendedModel.providerId)}) —{" "}
                    {formatUsdFull(workload.optimizedMonthlyCost)}/mo optimized
                  </span>
                </div>
                <div className="text-sm font-medium tabular-nums">
                  Saves {formatUsdFull(workload.monthlySavings)}/mo (
                  {workload.savingsPercentage.toFixed(1)}%)
                </div>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {workload.explanation}
              </p>

              {positiveLevers.length > 0 ? (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Savings by lever (sequential, no double-counting)
                  </p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {positiveLevers.map((lever) => (
                      <li
                        key={lever.key}
                        className="flex items-center justify-between border-b pb-1 last:border-0"
                      >
                        <span className="text-muted-foreground">{lever.label}</span>
                        <span className="font-medium tabular-nums">
                          {formatUsdFull(workload.leverSavings[lever.key])}/mo
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Top eligible alternatives at this volume
                </p>
                <div className="mt-3 grid gap-3 lg:grid-cols-3">
                  {workload.alternatives.map((alternative) => (
                    <div
                      key={alternative.model.id}
                      className="rounded-lg border px-4 py-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium">
                          {alternative.model.name}
                          <span className="block text-xs font-normal text-muted-foreground">
                            {providerName(alternative.model.providerId)}
                          </span>
                        </p>
                        <Badge variant="secondary">{alternative.qualityTier}</Badge>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                        Input {formatUsdFull(alternative.model.inputPricePerMillionTokens)}/1M
                        {" · "}Output {formatUsdFull(alternative.model.outputPricePerMillionTokens)}/1M
                        <span className="block">
                          Est. {formatUsd(alternative.estimatedMonthlyCost)}/mo at your volume
                        </span>
                      </p>
                      {alternative.advantages.length > 0 ? (
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {alternative.advantages.map((text) => (
                            <li key={text} className="flex gap-1.5">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                              <span>{text}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {alternative.tradeoffs.length > 0 ? (
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {alternative.tradeoffs.map((text) => (
                            <li key={text} className="flex gap-1.5">
                              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />
                              <span>{text}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
