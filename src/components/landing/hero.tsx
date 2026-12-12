import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ProductPreview } from "@/components/landing/product-preview";
import { providers } from "@/data/landing";

export function Hero() {
  return (
    <section className="border-b bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Stop overpaying for AI API calls.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground text-pretty">
            Analyze your LLM workloads, discover cheaper model alternatives,
            and uncover how much your team could save — monthly and
            annually, with every assumption shown.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/analyze">
                Analyze my AI costs
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            No account. No API keys. Manual entry always available.
          </p>
        </div>

        <div className="mt-14">
          <ProductPreview />
        </div>

        <div className="mt-12 text-center">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Covers workloads on
          </p>
          <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-foreground/70">
            {providers.map((provider) => (
              <li key={provider}>{provider}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
