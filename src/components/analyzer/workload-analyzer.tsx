"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  HardDrive,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  TriangleAlert,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AiIntake } from "@/components/analyzer/ai-intake";
import { WorkloadLineForm } from "@/components/analyzer/workload-line-form";
import type { MappedExtraction } from "@/lib/ai/map-extraction";
import { getModelById, getProviderById } from "@/data/models";
import {
  DRAFT_STORAGE_KEY,
  createEmptyWorkloadLine,
  formatInteger,
  parseStoredDraft,
  qualityRequirementLabel,
  taskTypeLabel,
  validateWorkloadLines,
  type LineFieldErrors,
  type WorkloadLineFormState,
  type WorkloadLineInput,
} from "@/lib/validation/workload";

type Step = "edit" | "review";

/**
 * localStorage is an external store, so the saved draft is read with
 * useSyncExternalStore: the server snapshot is null (SSR renders one
 * blank line with a deterministic ID), then React swaps in the stored
 * draft after hydration without a mismatch.
 */
let cachedRaw: string | null | undefined;
let cachedDraft: WorkloadLineFormState[] | null = null;

function getStoredDraftSnapshot(): WorkloadLineFormState[] | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedDraft = parseStoredDraft(raw);
  }
  return cachedDraft;
}

function subscribeToDraft() {
  return () => {};
}

function getServerDraftSnapshot(): WorkloadLineFormState[] | null {
  return null;
}

const INITIAL_LINE_ID = "workload-initial";

export function WorkloadAnalyzer() {
  const router = useRouter();
  const storedDraft = useSyncExternalStore(
    subscribeToDraft,
    getStoredDraftSnapshot,
    getServerDraftSnapshot,
  );
  const [fallbackLines] = useState<WorkloadLineFormState[]>(() => [
    createEmptyWorkloadLine(undefined, INITIAL_LINE_ID),
  ]);
  const [editedLines, setEditedLines] = useState<WorkloadLineFormState[] | null>(
    null,
  );
  const lines = editedLines ?? storedDraft ?? fallbackLines;
  const [step, setStep] = useState<Step>("edit");
  const [errorsByLineId, setErrorsByLineId] = useState<
    Record<string, LineFieldErrors>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [extractionIssues, setExtractionIssues] = useState<string[]>([]);
  const [parsedLines, setParsedLines] = useState<WorkloadLineInput[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  // Persist user edits so a reload doesn't lose work. Stored drafts are
  // only overwritten once the user actually edits (editedLines != null).
  useEffect(() => {
    if (editedLines === null) return;
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(editedLines));
    } catch {
      // ignore quota/unavailable errors; the form still works in-memory
    }
  }, [editedLines]);

  const updateLine = (
    id: string,
    patch: Partial<Omit<WorkloadLineFormState, "id">>,
  ) => {
    setEditedLines(
      lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    );
    setErrorsByLineId((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      const lineErrors = { ...next[id] };
      for (const key of Object.keys(patch) as (keyof typeof patch)[]) {
        delete lineErrors[key];
      }
      next[id] = lineErrors;
      return next;
    });
  };

  const handleExtracted = (result: MappedExtraction) => {
    // Replace a single untouched blank line; otherwise append so manual
    // entries are never overwritten by an extraction.
    const onlyUntouchedLine =
      lines.length === 1 &&
      lines[0]?.monthlyRequests === "" &&
      lines[0]?.inputTokens === "" &&
      lines[0]?.outputTokens === "";
    setEditedLines(onlyUntouchedLine ? result.lines : [...lines, ...result.lines]);
    setExtractionIssues(result.issues);
    setFormError(null);
  };

  const addLine = () => {
    setEditedLines([...lines, createEmptyWorkloadLine()]);
    setFormError(null);
  };

  const removeLine = (id: string) => {
    setEditedLines(lines.filter((line) => line.id !== id));
    setErrorsByLineId((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const resetDraft = () => {
    setEditedLines([createEmptyWorkloadLine()]);
    setErrorsByLineId({});
    setFormError(null);
    setExtractionIssues([]);
    setStep("edit");
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const goToReview = () => {
    if (lines.length === 0) {
      setFormError("Add at least one workload line to continue.");
      return;
    }
    const result = validateWorkloadLines(lines);
    setErrorsByLineId(result.errorsByLineId);
    if (!result.valid) {
      setFormError("Please fix the highlighted fields, then continue.");
      return;
    }
    setFormError(null);
    setParsedLines(result.parsed.filter(Boolean) as WorkloadLineInput[]);
    setStep("review");
  };

  const handleCalculate = async () => {
    setCalculating(true);
    setCalcError(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workloads: parsedLines }),
      });
      const payload = (await response.json().catch(() => null)) as {
        publicId?: string;
        error?: { message?: string };
      } | null;
      if (!response.ok || !payload?.publicId) {
        setCalcError(
          payload?.error?.message ??
            "Could not generate your report. Please try again.",
        );
        return;
      }
      router.push(`/reports/${payload.publicId}`);
    } catch {
      setCalcError("Network error while generating your report. Please try again.");
    } finally {
      setCalculating(false);
    }
  };

  if (step === "review") {
    const totalRequests = parsedLines.reduce(
      (sum, line) => sum + line.monthlyRequests,
      0,
    );
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight">
            Review your workloads
          </h2>
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep("edit")}
          >
            <ArrowLeft aria-hidden />
            Back to edit
          </Button>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-x-10 gap-y-2 text-sm">
            <span>
              <span className="text-muted-foreground">Workload lines: </span>
              <span className="font-medium">{parsedLines.length}</span>
            </span>
            <span>
              <span className="text-muted-foreground">
                Total requests / month:{" "}
              </span>
              <span className="font-medium">
                {formatInteger(totalRequests)}
              </span>
            </span>
          </CardContent>
        </Card>

        {parsedLines.map((line, index) => {
          const model = getModelById(line.model);
          const provider = getProviderById(line.provider);
          const rows: [string, string][] = [
            ["Provider", provider?.name ?? line.provider],
            ["Current model", model?.name ?? line.model],
            ["Monthly requests", formatInteger(line.monthlyRequests)],
            [
              "Avg. tokens / request",
              `${formatInteger(line.inputTokens)} in / ${formatInteger(line.outputTokens)} out`,
            ],
            ["Task type", taskTypeLabel(line.taskType)],
            ["Quality requirement", qualityRequirementLabel(line.qualityRequirement)],
            ["Repeated prefix", `${line.repeatedPrefixPercentage}%`],
            ["Batch-eligible", `${line.batchEligiblePercentage}%`],
          ];
          return (
            <Card key={`${line.provider}-${line.model}-${index}`}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Workload {index + 1} — {model?.name ?? line.model}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                  {rows.map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-baseline justify-between gap-4 border-b pb-1.5 last:border-0"
                    >
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="font-medium tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          );
        })}

        {calcError ? (
          <p
            className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {calcError}
          </p>
        ) : null}

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex max-w-xl items-start gap-2 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              Calculating runs the cost engine on these confirmed workloads
              and saves a shareable report at a public URL — no account or
              email needed. Every assumption is shown on the report.
            </p>
            <Button
              type="button"
              size="lg"
              onClick={handleCalculate}
              disabled={calculating}
            >
              <Calculator aria-hidden />
              {calculating ? "Calculating…" : "Calculate savings"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AiIntake onExtracted={handleExtracted} />

      {extractionIssues.length > 0 ? (
        <div
          className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900"
          role="status"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden />
              Please review the AI extraction
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-amber-900 hover:bg-amber-100 hover:text-amber-900"
              onClick={() => setExtractionIssues([])}
              aria-label="Dismiss extraction notes"
            >
              <X aria-hidden />
            </Button>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-9 text-sm">
            {extractionIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <HardDrive className="h-4 w-4" aria-hidden />
          Your draft auto-saves in this browser — reload-safe.
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetDraft}
          className="text-muted-foreground"
        >
          <RotateCcw aria-hidden />
          Reset draft
        </Button>
      </div>

      {formError ? (
        <p
          className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {formError}
        </p>
      ) : null}

      {lines.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 pt-6 text-center">
            <p className="font-medium">No workload lines yet</p>
            <p className="text-sm text-muted-foreground">
              Add a line for each distinct thing you run — e.g. a support
              chatbot, a nightly classification job, a code generation
              feature.
            </p>
            <Button type="button" variant="outline" onClick={addLine}>
              <Plus aria-hidden />
              Add a workload
            </Button>
          </CardContent>
        </Card>
      ) : (
        lines.map((line, index) => (
          <WorkloadLineForm
            key={line.id}
            line={line}
            index={index}
            errors={errorsByLineId[line.id] ?? {}}
            onChange={updateLine}
            onRemove={removeLine}
          />
        ))
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="outline" onClick={addLine}>
          <Plus aria-hidden />
          Add workload line
        </Button>
        <Button type="button" size="lg" onClick={goToReview}>
          <Pencil aria-hidden />
          Review workloads
          <ArrowRight aria-hidden />
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Model pricing is verified against official provider pages. Costs are
        only calculated after you review and confirm your workloads.
      </p>
    </div>
  );
}
