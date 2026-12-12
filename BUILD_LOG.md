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

**Tomorrow:**
- Phase 4: research official provider pricing for the model catalog, document sources/quality tiers, then build the deterministic cost engine (downgrade, caching, batch, routing, committed capacity — sequenced, never double-counted) with core tests.
