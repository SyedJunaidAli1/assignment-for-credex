import type { Metadata } from "next";

import { WorkloadAnalyzer } from "@/components/analyzer/workload-analyzer";

export const metadata: Metadata = {
  title: "Analyze my AI costs",
  description:
    "Describe your LLM workloads line by line and review them before TokenWise calculates your potential savings.",
};

export default function AnalyzePage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">
          Analyze your AI costs
        </h1>
        <p className="mt-3 text-muted-foreground">
          Add one line per workload — a chatbot, a nightly job, a feature —
          with the provider and model you use today, your monthly volume,
          and typical token counts. Every field is editable, your draft
          saves in this browser, and you review everything before any
          calculation runs.
        </p>
      </div>
      <div className="mt-10">
        <WorkloadAnalyzer />
      </div>
    </section>
  );
}
