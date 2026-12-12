# Metrics

## North Star metric

**Completed reports per week** — a user confirms their workloads, clicks Calculate, and a report is generated (persisted via `POST /api/reports`). This is the moment value is delivered: everything before it is intake friction, everything after it (saves, shares, Meterline conversations) depends on it. It is countable today from the `reports` table (`createdAt` counts) with zero new instrumentation, and it cannot be gamed by pageviews.

## Three input metrics

1. **Activation rate** — landing visitors who start the analyzer (`/analyze` sessions ÷ landing sessions). Measures whether the hero/CTA promise ("no account, no API keys") converts curiosity into work. Target (assumption): ≥10% from community traffic.
2. **Intake completion rate** — analyzer starts that reach the review step, split by path: AI-assisted vs manual. This is the health metric for the Groq integration: if AI-intake completion is *lower* than manual, the extraction or its correction burden is hurting more than helping, regardless of demo appeal. Also track extraction health server-side: success/error rate and how often users edit extracted token fields (empty-by-design fields vs filled).
3. **Save + share rate** — completed reports that produce a lead save or a copied/shared URL. This measures whether reports are trusted enough to keep and circulate inside a team — the precondition for both word-of-mouth and Meterline conversations. The conditional segments matter here: save rate for >$1,000/mo-savings reports vs <$50/mo reports should diverge sharply if the conditional messaging works.

## Initial instrumentation (honest current state)

Today, the following are measurable without new code: completed reports (reports table), leads saved (leads table), AI extraction attempts/errors (server logs + rate-limiter counters), and Groq spend (provider dashboard). Not yet instrumented: landing→analyzer activation (needs a privacy-friendly page-view counter), funnel step timing, per-path completion tracking, and share/copy events. The planned first step is deliberately boring: a single `events` table (or structured server logs) recording `analyzer_started`, `ai_extraction_succeeded/failed`, `review_completed`, `report_created`, `report_shared`, `lead_saved` with timestamps and no PII — no third-party analytics script, consistent with the privacy story on the landing page. Client-side pageview analytics is intentionally deferred until activation becomes the bottleneck.

## The metric that would change direction

**Intake completion rate, AI path vs manual path.** If, after a few hundred sessions, AI-assisted users complete *less* often than manual users — for example because correcting extracted fields feels like more work than typing — we would demote AI intake to a secondary affordance and invest in the manual form instead (presets, per-provider defaults, spreadsheet import). The inverse trigger also exists: if completed reports are plentiful but the save/share rate stays near zero, the problem is report trust/quality (pricing freshness, tier defensibility), and direction shifts from acquisition to report credibility before any growth spend.
