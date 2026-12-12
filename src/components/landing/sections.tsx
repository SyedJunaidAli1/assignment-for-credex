import Link from "next/link";
import {
  ArrowRight,
  Clock3,
  Gauge,
  Layers,
  ListChecks,
  Repeat2,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Timer,
  Wand2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { faqs } from "@/data/landing";

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <Badge variant="secondary">{eyebrow}</Badge>
      <h2 className="mt-4 text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h2>
      <p className="mt-3 text-muted-foreground text-pretty">{description}</p>
    </div>
  );
}

const steps: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Wand2,
    title: "Describe your workloads",
    description:
      "Type a plain-English summary of what you run, or enter each workload line manually: provider, model, monthly requests, and typical token counts.",
  },
  {
    icon: ListChecks,
    title: "Review what we inferred",
    description:
      "AI-assisted intake flags every inferred value as uncertain. Nothing is calculated until you confirm or edit the extracted workload lines.",
  },
  {
    icon: Gauge,
    title: "See your savings report",
    description:
      "Current spend vs. optimized spend, per-workload recommendations, the top model alternatives, and where each dollar of savings comes from.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="From workload description to savings report in minutes"
          description="Three steps. No account, no API keys, and manual entry is always available if the AI intake doesn't fit."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <Card key={step.title}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <step.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    Step {index + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

const features: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Scale,
    title: "Model downgrade",
    description:
      "Cheaper models whose quality tier fits your task and quality requirement — ranked with trade-offs, never on price alone.",
  },
  {
    icon: Layers,
    title: "Prompt caching",
    description:
      "Savings on repeated input prefixes using each provider's actual cache write and read pricing, with realistic hit assumptions.",
  },
  {
    icon: Clock3,
    title: "Batch pricing",
    description:
      "For requests that can wait up to 24 hours, batch discounts are applied only to the eligible share of your traffic.",
  },
  {
    icon: Repeat2,
    title: "Intelligent routing",
    description:
      "A documented split sends simple requests to a smaller model while complex requests stay on the stronger one.",
  },
  {
    icon: Share2,
    title: "Shareable reports",
    description:
      "Every saved report gets a public URL with a rich preview, so you can share the analysis with your team — without exposing your email.",
  },
  {
    icon: ShieldCheck,
    title: "Honest when you're already efficient",
    description:
      "If potential savings are small, TokenWise says so instead of inventing numbers, and offers a price-drop notification instead.",
  },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="Optimization levers"
          title="Five levers, applied in sequence — never double-counted"
          description="Each lever only touches the traffic still eligible for it, so the total is the real difference between your baseline and the optimized cost."
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title}>
              <CardContent className="pt-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

const reasons: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Sparkles,
    title: "Built for developers, not dashboards",
    description:
      "Workload lines mirror how teams actually buy tokens: per feature, per job, per model — not one blended average.",
  },
  {
    icon: Timer,
    title: "Assumptions you can audit",
    description:
      "Cache hit rates, batch shares, and routing splits are shown next to every number. Change them and the report recalculates.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    description:
      "No signup to analyze, no API keys, and email is only asked for after you've seen your results. Public reports exclude personal details.",
  },
];

export function WhyTokenWise() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="Why TokenWise"
          title="Why developers use TokenWise"
          description="Frontier models are the right tool for some requests — and an expensive default for the rest. TokenWise finds the boundary."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {reasons.map((reason) => (
            <Card key={reason.title}>
              <CardContent className="pt-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <reason.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold">{reason.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {reason.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 border-t bg-muted/30">
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="FAQ"
          title="Frequently asked questions"
          description="Straight answers about data, accuracy, and what TokenWise will and won't do."
        />
        <Accordion type="single" collapsible className="mt-10">
          {faqs.map((faq) => (
            <AccordionItem key={faq.question} value={faq.question}>
              <AccordionTrigger className="text-base">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="rounded-2xl bg-zinc-900 px-6 py-14 text-center text-white sm:px-12">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance">
            Find out what your AI workloads should actually cost.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-zinc-400">
            Add your workload lines, review the assumptions, and get a
            savings report you can share with your team.
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <Link href="/analyze">
                Analyze my AI costs
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
