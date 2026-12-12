import { ImageResponse } from "next/og";

import type { PublicReport } from "@/db/queries/reports";
import { formatUsd } from "@/lib/utils";

/** Shared renderer for Open Graph and Twitter/X card images. */
export function renderReportOgImage(report: PublicReport | null) {
  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "72px",
            backgroundColor: "#ffffff",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: 28, color: "#0f766e", fontWeight: 700 }}>
            TokenWise
          </div>
          <div
            style={{
              marginTop: 20,
              fontSize: 64,
              fontWeight: 700,
              color: "#18181b",
              lineHeight: 1.1,
            }}
          >
            Stop overpaying for AI API calls.
          </div>
          <div style={{ marginTop: 20, fontSize: 28, color: "#52525b" }}>
            Analyze LLM workloads and uncover your savings.
          </div>
        </div>
      ),
      { width: 1200, height: 630 },
    );
  }

  const monthly = formatUsd(report.monthlySavings);
  const annual = formatUsd(report.annualSavings);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#ffffff",
          borderLeft: "16px solid #0f766e",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div style={{ fontSize: 28, color: "#0f766e", fontWeight: 700 }}>
            TokenWise
          </div>
          <div style={{ fontSize: 22, color: "#71717a" }}>
            LLM cost optimization report
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 26, color: "#52525b" }}>
            Estimated savings
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 110,
              fontWeight: 700,
              color: "#0f766e",
              lineHeight: 1.05,
            }}
          >
            {monthly}/mo
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 32,
              color: "#18181b",
              marginTop: 12,
            }}
          >
            {annual}/year · {report.savingsPercentage.toFixed(0)}% of current spend
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              color: "#71717a",
              marginTop: 10,
            }}
          >
            {formatUsd(report.currentMonthlyCost)}/mo →{" "}
            {formatUsd(report.optimizedMonthlyCost)}/mo optimized
          </div>
        </div>
        <div style={{ fontSize: 20, color: "#a1a1aa" }}>
          Estimates from published pricing · assumptions shown in report
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
