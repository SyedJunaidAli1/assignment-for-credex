import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Analyze my AI costs",
  description:
    "Describe your LLM workloads and get a savings report from TokenWise.",
};

/**
 * Phase 1 placeholder so the landing-page CTAs resolve to a real route.
 * The workload analyzer (manual form + AI-assisted intake) is Phase 2/3.
 */
export default function AnalyzePage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <Card>
        <CardContent className="space-y-4 pt-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Construction className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            The workload analyzer is under construction
          </h1>
          <p className="mx-auto max-w-md text-muted-foreground">
            This page will let you add workload lines manually or describe
            them in plain English, review the inferred values, and generate
            a shareable savings report. That work is in progress — the
            landing page and design system shipped first.
          </p>
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft aria-hidden />
              Back to home
            </Link>
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
