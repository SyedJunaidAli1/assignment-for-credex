"use client";

import type { ReactNode } from "react";
import { ChevronDown, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PROVIDERS,
  getModelsByProvider,
  type ProviderId,
} from "@/data/models";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type LineFieldErrors,
  type WorkloadFieldName,
  type WorkloadLineFormState,
} from "@/lib/validation/workload";
import { cn } from "@/lib/utils";

interface WorkloadLineFormProps {
  line: WorkloadLineFormState;
  index: number;
  errors: LineFieldErrors;
  onChange: (
    id: string,
    patch: Partial<Omit<WorkloadLineFormState, "id">>,
  ) => void;
  onRemove: (id: string) => void;
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

const selectClassName =
  "flex h-9 w-full appearance-none rounded-md border border-input bg-transparent px-3 py-1 pr-8 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

function Select({
  id,
  value,
  onChange,
  children,
  invalid,
  ariaLabel,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  invalid?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-label={ariaLabel ?? id}
        aria-invalid={invalid || undefined}
        className={cn(selectClassName, invalid && "border-destructive")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  );
}

export function WorkloadLineForm({
  line,
  index,
  errors,
  onChange,
  onRemove,
}: WorkloadLineFormProps) {
  const prefix = `workload-${line.id}`;
  const models = getModelsByProvider(line.provider);

  const set = (patch: Partial<Omit<WorkloadLineFormState, "id">>) =>
    onChange(line.id, patch);

  const handleProviderChange = (value: string) => {
    const provider = value as ProviderId;
    const providerModels = getModelsByProvider(provider);
    set({ provider, model: providerModels[0]?.id ?? "" });
  };

  const numberField = (
    name: Exclude<WorkloadFieldName, "provider" | "model" | "taskType" | "qualityRequirement">,
    label: string,
    placeholder: string,
    hint?: string,
  ) => (
    <Field
      id={`${prefix}-${name}`}
      label={label}
      hint={hint}
      error={errors[name]}
    >
      <Input
        id={`${prefix}-${name}`}
        type="number"
        inputMode="numeric"
        min={0}
        step="any"
        placeholder={placeholder}
        value={line[name]}
        aria-invalid={errors[name] ? true : undefined}
        className={cn(errors[name] && "border-destructive")}
        onChange={(event) => set({ [name]: event.target.value })}
      />
    </Field>
  );

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-base">Workload {index + 1}</CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onRemove(line.id)}
          aria-label={`Remove workload ${index + 1}`}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 aria-hidden />
          Remove
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${prefix}-provider`} label="Current provider" error={errors.provider}>
            <Select
              id={`${prefix}-provider`}
              ariaLabel="Current provider"
              value={line.provider}
              invalid={Boolean(errors.provider)}
              onChange={handleProviderChange}
            >
              {PROVIDERS.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field id={`${prefix}-model`} label="Current model" error={errors.model}>
            <Select
              id={`${prefix}-model`}
              ariaLabel="Current model"
              value={line.model}
              invalid={Boolean(errors.model)}
              onChange={(value) => set({ model: value })}
            >
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </Select>
          </Field>

          {numberField("monthlyRequests", "Monthly requests", "e.g. 40000")}
          {numberField("inputTokens", "Avg. input tokens / request", "e.g. 1500")}
          {numberField("outputTokens", "Avg. output tokens / request", "e.g. 400")}

          <Field id={`${prefix}-taskType`} label="Task type" error={errors.taskType}>
            <Select
              id={`${prefix}-taskType`}
              ariaLabel="Task type"
              value={line.taskType}
              invalid={Boolean(errors.taskType)}
              onChange={(value) =>
                set({ taskType: value as WorkloadLineFormState["taskType"] })
              }
            >
              {TASK_TYPES.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            id={`${prefix}-quality`}
            label="Quality requirement"
            error={errors.qualityRequirement}
          >
            <Select
              id={`${prefix}-quality`}
              ariaLabel="Quality requirement"
              value={line.qualityRequirement}
              invalid={Boolean(errors.qualityRequirement)}
              onChange={(value) =>
                set({
                  qualityRequirement:
                    value as WorkloadLineFormState["qualityRequirement"],
                })
              }
            >
              {QUALITY_REQUIREMENTS.map((quality) => (
                <option key={quality.id} value={quality.id}>
                  {quality.label}
                </option>
              ))}
            </Select>
          </Field>

          {numberField(
            "repeatedPrefixPercentage",
            "Repeated input prefix (%)",
            "e.g. 30",
            "Share of input that repeats as a common prefix (system prompt, documents).",
          )}
          {numberField(
            "batchEligiblePercentage",
            "Batch-eligible (%)",
            "e.g. 50",
            "Share of requests that can wait up to 24 hours.",
          )}
        </div>
      </CardContent>
    </Card>
  );
}
