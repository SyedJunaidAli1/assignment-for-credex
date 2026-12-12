# Build Log

One entry per working day, updated honestly as work happens.

## Day 1 — 2026-12-12

**Hours worked:** ~4 (accelerated session: foundation, database, and analyzer shipped the same day by choice, not backdated)

**Shipped today:**
- Phase 1: Next.js 16 + TypeScript + Tailwind v4 scaffold, shadcn-style design system (light zinc + teal), full landing page with labeled illustrative example report, `/privacy` and `/terms` drafts.
- Phase 2: Neon PostgreSQL + Drizzle schema (`reports`, `workload_lines`, `leads`) with generated migration applied to Neon and verified live; multi-workload analyzer form with centralized provisional model catalog, Zod validation, localStorage draft persistence across reloads, and a review step before calculation.
- Phase 3 (same accelerated day): Groq structured extraction — Strict-mode JSON Schema on `openai/gpt-oss-20b` (verified in official Groq docs), Zod-validated server route with rate limiting and daily call cap, plain-English intake UI that maps results into the form with inferred/missing flags and never invents token counts. Manual entry unaffected by AI failures. Prompt + schema documented in `PROMPTS.md`.

**Learned:**
- Next.js 16 ships with Cache Components enabled in the template, which forbids `new Date()` during static prerender — and generally complicates dynamic DB/AI routes, so PPR is off for this app.
- The Neon serverless driver package is `@neondatabase/serverless` (not `@neondb/serverless`); current Drizzle docs confirm the name and the `neon-http` driver works against the pooled connection string as-is.

**Stuck on:**
- Nothing blocking. One 404 on a wrong npm package name, resolved by checking current Drizzle/Neon docs.

- Phase 4 (same accelerated day): official pricing research for 19 models across 7 providers (OpenAI/GPT-6, Anthropic Claude 5.5, Gemini 4, Mistral, DeepSeek peak list, Groq GPT-OSS, Together) documented in `PRICING_SOURCES.md` + `MODEL_TIERS.md`; deterministic cost engine in `src/lib/cost-engine/` with the six-stage no-double-counting sequence and 20 engine/schema tests (22 total, all passing).

- Phase 5 (same accelerated day): results/report flow shipped — `/api/calculate` + `/api/reports` persistence in Neon with public URLs, report page with Recharts lever chart, per-workload breakdowns, top-3 model alternatives, conditional Meterline (>1k/mo) and already-efficient (<50/mo) messaging, dynamic OG/Twitter images, Resend lead capture with duplicate/rate-limit handling and graceful no-key fallback. Live-verified end-to-end (create → public page → OG image → lead → duplicate → no PII leak); test rows cleaned from Neon after.

**Tomorrow:**
- Phase 6: GitHub Actions CI, remaining documentation deliverables (README screenshots/demo, ARCHITECTURE, RETRO, TESTS, GTM, UNIT_ECONOMICS, CUSTOMER_CONVERSATIONS placeholders, LANDING_COPY, METRICS), Vercel deployment checklist, final full-suite re-run.
