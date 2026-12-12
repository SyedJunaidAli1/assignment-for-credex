import { BadgeCheck, Leaf } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { formatUsd } from "@/lib/utils";

export function ConditionalRecommendation({
  monthlySavings,
}: {
  monthlySavings: number;
}) {
  if (monthlySavings > 1000) {
    return (
      <Card className="border-zinc-900 bg-zinc-900 text-white shadow-md">
        <CardContent className="space-y-3 pt-6">
          <p className="flex items-center gap-2 text-lg font-semibold">
            <BadgeCheck className="h-5 w-5 text-teal-300" aria-hidden />
            Over $1,000/month in identified savings
          </p>
          <p className="max-w-3xl text-sm leading-relaxed text-zinc-300">
            With savings at {formatUsd(monthlySavings)}/month, committed
            capacity is worth a serious look. The committed-capacity line
            in this report models Meterline&apos;s hypothetical 20%
            discount on your remaining optimized spend — a scenario, not
            a provider price. If you implement these recommendations,
            Meterline can help capture that additional committed-capacity
            discount and keep the optimized setup efficient as volumes
            change.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (monthlySavings < 50) {
    return (
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex gap-3 pt-6">
          <Leaf className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div className="space-y-2">
            <p className="font-semibold">
              Your current setup already looks efficient
            </p>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              We only found about {formatUsd(Math.max(0, monthlySavings))}
              /month of potential savings — honestly, that&apos;s close to
              noise. Rather than invent savings, we&apos;d suggest keeping
              your current models and re-running this analysis when usage
              or pricing changes. Save your report below and we&apos;ll
              notify you if a price drop creates a bigger opportunity.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}
