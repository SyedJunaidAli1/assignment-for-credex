"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { mapExtractionToFormLines, type MappedExtraction } from "@/lib/ai/map-extraction";
import type { WorkloadExtraction } from "@/lib/validation/ai-extraction";
import { cn } from "@/lib/utils";

const MAX_LENGTH = 4000;
const MIN_LENGTH = 10;

interface AiIntakeProps {
  onExtracted: (result: MappedExtraction) => void;
}

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

export function AiIntake({ onExtracted }: AiIntakeProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = text.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError("Please describe your workloads in a bit more detail.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          (payload as ApiErrorBody)?.error?.message ??
          "AI extraction failed. Manual entry below always works.";
        setError(message);
        return;
      }
      const extraction = payload as WorkloadExtraction;
      if (!extraction.workloads || extraction.workloads.length === 0) {
        setError(
          extraction.summary ??
            "No workloads were found in that description. Try adding volumes, models, or jobs — or use manual entry below.",
        );
        return;
      }
      onExtracted(mapExtractionToFormLines(extraction.workloads));
    } catch {
      setError(
        "Couldn't reach the AI extraction service. Manual entry below always works.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-primary/25 bg-primary/[0.03]">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden />
          Describe your workloads in plain English
          <span className="text-xs font-normal text-muted-foreground">
            optional
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_LENGTH}
          rows={4}
          placeholder={
            "e.g. We run a customer support chatbot using GPT-4-class models, about 40,000 conversations a month. We also have a nightly job that classifies 200,000 support tickets."
          }
          aria-label="Describe your LLM workloads"
          disabled={loading}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            AI only extracts what you state — missing token counts stay
            blank for you to fill in. Extracted lines appear below for
            review.{" "}
            <span className="tabular-nums">
              {text.length}/{MAX_LENGTH}
            </span>
          </p>
          <Button
            type="button"
            onClick={submit}
            disabled={loading || text.trim().length < MIN_LENGTH}
            className={cn(loading && "opacity-80")}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                Extracting…
              </>
            ) : (
              <>
                <Sparkles aria-hidden />
                Extract workloads
              </>
            )}
          </Button>
        </div>
        {error ? (
          <p
            className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
