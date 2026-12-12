import "server-only";

import { randomBytes } from "node:crypto";
import { asc, eq } from "drizzle-orm";

import { db } from "@/db/index";
import { leads, reports, workloadLines } from "@/db/schema";
import type {
  OptimizationSummary,
  WorkloadOptimization,
} from "@/lib/cost-engine/types";

/**
 * Report persistence + public reads. Server-only.
 *
 * Public reads join only `reports` and `workload_lines` — lead emails and
 * company details live in `leads` and are never selected here, so they
 * cannot leak into public pages or API responses.
 */

export function generatePublicId(): string {
  return randomBytes(12).toString("base64url");
}

interface StoredLinePayload {
  lineIndex: number;
  optimization: WorkloadOptimization;
}

export interface PublicReport {
  publicId: string;
  createdAt: Date;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  summary: OptimizationSummary;
}

function toStoredPayload(
  optimization: WorkloadOptimization,
  lineIndex: number,
): StoredLinePayload {
  return { lineIndex, optimization };
}

function fromStoredPayload(value: unknown): StoredLinePayload | null {
  if (typeof value !== "object" || value === null) return null;
  const payload = value as Partial<StoredLinePayload>;
  if (
    typeof payload.lineIndex !== "number" ||
    typeof payload.optimization !== "object" ||
    payload.optimization === null
  ) {
    return null;
  }
  return payload as StoredLinePayload;
}

export async function createReport(
  summary: OptimizationSummary,
): Promise<string> {
  const publicId = generatePublicId();

  // The neon-http driver does not support transactions, so inserts are
  // sequential: report first, then its lines. If the line insert were to
  // fail, an orphan report row (no lines) remains — harmless, as public
  // reads of it simply return no workloads and a retry creates a new one.
  const [report] = await db
    .insert(reports)
    .values({
      publicId,
      currentMonthlyCost: summary.currentMonthlyCost,
      optimizedMonthlyCost: summary.optimizedMonthlyCost,
      monthlySavings: summary.monthlySavings,
      annualSavings: summary.annualSavings,
      savingsPercentage: summary.savingsPercentage,
    })
    .returning({ id: reports.id });
  if (!report) throw new Error("Failed to create report row.");

  if (summary.workloads.length > 0) {
    await db.insert(workloadLines).values(
      summary.workloads.map((workload, lineIndex) => ({
        reportId: report.id,
        provider: workload.input.provider,
        model: workload.input.model,
        monthlyRequests: workload.input.monthlyRequests,
        inputTokens: workload.input.inputTokens,
        outputTokens: workload.input.outputTokens,
        taskType: workload.input.taskType,
        qualityRequirement: workload.input.qualityRequirement,
        repeatedPrefixPercentage: workload.input.repeatedPrefixPercentage,
        batchEligiblePercentage: workload.input.batchEligiblePercentage,
        calculationData: toStoredPayload(workload, lineIndex),
      })),
    );
  }

  return publicId;
}

export async function getPublicReport(
  publicId: string,
): Promise<PublicReport | null> {
  const [report] = await db
    .select()
    .from(reports)
    .where(eq(reports.publicId, publicId))
    .limit(1);
  if (!report) return null;

  const lines = await db
    .select()
    .from(workloadLines)
    .where(eq(workloadLines.reportId, report.id))
    .orderBy(asc(workloadLines.createdAt));

  const payloads = lines
    .map((line) => fromStoredPayload(line.calculationData))
    .filter((payload): payload is StoredLinePayload => payload !== null)
    .sort((a, b) => a.lineIndex - b.lineIndex);
  const workloads = payloads.map((payload) => payload.optimization);
  const assumptions =
    workloads[0]?.assumptions ?? {
      cacheHitRate: 0.85,
      routingSimpleShare: 0.7,
      committedCapacityDiscount: 0.2,
    };

  const sum = (pick: (w: WorkloadOptimization) => number) =>
    Math.round(
      workloads.reduce((total, w) => total + pick(w), 0) * 100,
    ) / 100;

  const summary: OptimizationSummary = {
    workloads,
    currentMonthlyCost: Number(report.currentMonthlyCost),
    optimizedMonthlyCost: Number(report.optimizedMonthlyCost),
    preCommitOptimizedMonthlyCost: sum(
      (w) => w.preCommitOptimizedMonthlyCost,
    ),
    monthlySavings: Number(report.monthlySavings),
    annualSavings: Number(report.annualSavings),
    savingsPercentage: Number(report.savingsPercentage),
    leverSavings: {
      modelDowngrade: sum((w) => w.leverSavings.modelDowngrade),
      promptCaching: sum((w) => w.leverSavings.promptCaching),
      batchPricing: sum((w) => w.leverSavings.batchPricing),
      intelligentRouting: sum((w) => w.leverSavings.intelligentRouting),
      committedCapacity: sum((w) => w.leverSavings.committedCapacity),
    },
    assumptions,
  };

  return {
    publicId: report.publicId,
    createdAt: report.createdAt,
    currentMonthlyCost: summary.currentMonthlyCost,
    optimizedMonthlyCost: summary.optimizedMonthlyCost,
    monthlySavings: summary.monthlySavings,
    annualSavings: summary.annualSavings,
    savingsPercentage: summary.savingsPercentage,
    summary,
  };
}

export type CreateLeadResult =
  | { status: "created"; leadId: string }
  | { status: "duplicate"; leadId: string }
  | { status: "report_not_found" };

export async function createLead(input: {
  publicId: string;
  email: string;
  companyName?: string | null;
  jobRole?: string | null;
  monthlySpendBand?: string | null;
}): Promise<CreateLeadResult> {
  const [report] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(eq(reports.publicId, input.publicId))
    .limit(1);
  if (!report) return { status: "report_not_found" };

  const email = input.email.trim().toLowerCase();
  const allForReport = await db
    .select({ id: leads.id, email: leads.email })
    .from(leads)
    .where(eq(leads.reportId, report.id));
  const duplicate = allForReport.find(
    (lead) => lead.email.toLowerCase() === email,
  );
  if (duplicate) return { status: "duplicate", leadId: duplicate.id };

  const [lead] = await db
    .insert(leads)
    .values({
      reportId: report.id,
      email,
      companyName: input.companyName ?? null,
      jobRole: input.jobRole ?? null,
      monthlySpendBand: input.monthlySpendBand ?? null,
    })
    .returning({ id: leads.id });
  if (!lead) throw new Error("Failed to create lead row.");
  return { status: "created", leadId: lead.id };
}
