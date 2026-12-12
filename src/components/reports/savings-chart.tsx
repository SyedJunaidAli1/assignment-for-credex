"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LeverSavings } from "@/lib/cost-engine/types";
import { formatUsd } from "@/lib/utils";

const LEVER_META: {
  key: keyof LeverSavings;
  label: string;
  fill: string;
}[] = [
  { key: "modelDowngrade", label: "Model downgrade", fill: "#0f766e" },
  { key: "promptCaching", label: "Prompt caching", fill: "#14b8a6" },
  { key: "batchPricing", label: "Batch pricing", fill: "#0d9488" },
  { key: "intelligentRouting", label: "Intelligent routing", fill: "#2dd4bf" },
  { key: "committedCapacity", label: "Committed capacity (Meterline scenario)", fill: "#27272a" },
];

export function SavingsChart({ levers }: { levers: LeverSavings }) {
  const data = LEVER_META.map((lever) => ({
    label: lever.label,
    value: Math.max(0, levers[lever.key]),
    fill: lever.fill,
  })).filter((row) => row.value > 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          Where the savings come from
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Monthly savings by optimization lever, applied in sequence so
          overlapping discounts are never double-counted. Committed
          capacity is Meterline&apos;s hypothetical scenario discount, shown
          separately.
        </p>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No positive savings levers in this report.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(value: number) => formatUsd(value)}
                  tick={{ fontSize: 12, fill: "#71717a" }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={168}
                  tick={{ fontSize: 12, fill: "#3f3f46" }}
                />
                <Tooltip
                  formatter={(value) => [
                    `${formatUsd(Number(value))}/mo`,
                    "Savings",
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: "#e4e4e7",
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={22}>
                  {data.map((row) => (
                    <Cell key={row.label} fill={row.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
