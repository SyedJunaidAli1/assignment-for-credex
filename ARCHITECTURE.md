# Architecture

## System diagram

```mermaid
flowchart TD
  visitor[Visitor] --> landing[Landing page /]
  visitor --> analyzer[Analyzer /analyze]
  analyzer -->|plain-English text optional| aiRoute[POST /api/analyze]
  aiRoute -->|server-side only| groq[Groq API<br/>gpt-oss-20b, Strict JSON Schema]
  groq -->|Zod-validated extraction| aiRoute
  aiRoute -->|inferred / missing flags| analyzer
  visitor -->|manual workload lines| analyzer
  analyzer -->|localStorage draft| browser[(Browser localStorage)]
  analyzer -->|confirmed workloads only| review[Review step]
  review -->|POST /api/reports| reportsApi[Reports API]
  reportsApi --> engine[Cost engine<br/>baseline → downgrade → caching → batch → routing → committed]
  reportsApi --> db[(Neon PostgreSQL<br/>reports · workload_lines · leads)]
  db -->|public reads only, no PII| reportPage[Public report /reports/[id]]
  db --> og[Dynamic OG / Twitter images]
  visitor -->|share URL| reportPage
  reportPage -->|optional email save| leadForm[Lead form]
  leadForm -->|POST /api/leads| leadsApi[Leads API]
  leadsApi --> db
  leadsApi -.->|dormant without RESEND_API_KEY| resend[Resend email]
```

## Data flow: plain English to report

1. **Intake (optional AI).** The user pastes a description. `POST /api/analyze` validates it (≤4,000 chars, rate-limited), calls Groq server-side with a Strict-mode JSON Schema, and Zod-validates the result. Fields the user didn't state come back `null` and map to *empty* form fields; hedged figures return with `inferredFields` flags. Groq never sees prices and never computes costs.
2. **Manual entry (always available).** Workloads live in form state, persisted to `localStorage` (Zod-parsed on restore) so reloads don't lose work. AI-extracted lines replace an untouched blank draft or append to manual entries — never overwrite them silently.
3. **Review gate.** Nothing is calculated until the user reviews every line. Validation (Zod, including model-belongs-to-provider) blocks progression with per-field errors.
4. **Calculation.** `POST /api/reports` re-validates, runs the deterministic cost engine (`src/lib/cost-engine/`), and persists the report + full per-workload optimization JSON. Client-sent figures are never trusted.
5. **Public report.** `/reports/[id]` reads only `reports` + `workload_lines`. Leads/emails are never selected by public queries, so PII cannot leak into pages, metadata, or the public API. OG/Twitter images are generated per report from its figures.
6. **Lead capture (after results).** `POST /api/leads` deduplicates by (report, email), rate-limits per IP, stores the lead, and attempts a Resend email. Delivery failure preserves the lead and returns `emailSent: false` with a copy-link recovery path.

## Stack decisions

- **Next.js 16 App Router + React 19, TypeScript strict, Server Components by default.** Client components only where interaction demands them (analyzer form, AI intake, chart, lead form). Cache Components/PPR intentionally disabled: report routes are dynamic (DB reads), and static pages gain little from PPR while paying prerender constraints (e.g. no `Date()` at build).
- **Neon PostgreSQL via Drizzle (`neon-http` driver).** Serverless-friendly over HTTPS; the trade-off is no transactions (sequential inserts, documented in `src/db/queries/reports.ts`) and no interactive sessions. Money is stored as `numeric`, request volumes as `bigint`.
- **Groq only for extraction.** Strict-mode Structured Outputs on `openai/gpt-oss-20b` (verified against official Groq docs) guarantee schema-shaped output; Zod validation is still applied as a second gate because schema compliance is not semantic correctness.
- **Centralized catalog (`src/data/models.ts`).** Pricing and quality tiers live in data, not components or the engine. Updating a price is a one-file change plus a `PRICING_SOURCES.md` note.
- **Recharts** for the savings breakdown (client component, lazy by route).
- **No auth.** Reports are capability URLs (unguessable public IDs); email is requested only after results, per the product spec.

## Cost and latency controls

- **AI spend:** 4,000-char input cap, 1,500 max output tokens, 25s timeout, 0 SDK retries, per-IP 10/min limit, 1,000 calls/day in-process cap (worst case well under the $5/day ceiling at GPT-OSS-20B prices). Limits are in-memory per instance — documented limitation; a shared store (Upstash) is the upgrade path.
- **Latency:** Landing/privacy/terms are static; analyzer is static shell + client interactivity; report pages are dynamic per ID but are single-indexed DB reads (2 queries) — no joins, no N+1. OG images render on demand per report (CDN-cacheable by the platform).
- **Calculation:** pure synchronous arithmetic over ≤20 workload lines — microseconds; no external calls on the calculate/report path.

## Scaling to 10,000 reports/day

At 10k reports/day (≈7/min average, ~35/min peak assuming 5× peak factor):

- **Writes:** ~2 inserts per report (report + batched lines) ≈ 20k inserts/day — trivial for Neon pooled connections; the `neon-http` driver's per-query HTTPS model is fine at this rate. Sequential (non-transactional) inserts mean a failed line-insert leaves an orphan report row with no lines; at scale, add a periodic orphan sweep or move to the `neon-serverless` WebSocket driver for transactions.
- **Reads:** public report pages are the hot path. Each is 2 indexed queries (`public_id` unique index, `report_id` index). At 10k reports/day with shared links, reads could exceed writes 10:1 — add CDN caching headers on public report responses/OG images (content is immutable once created, so long TTLs are safe) before sharding anything.
- **AI endpoint:** 10k reports/day does *not* mean 10k Groq calls — extraction is optional per session. If half of users use it, that's 5k calls/day ≈ $3–4/day at current GPT-OSS-20B pricing, which would breach the $5 cap design; the shared-store limiter + a real spend tracker (token-counted, not call-counted) become necessary at that point, plus Groq TPM/RPM headroom checks (250K TPM / 1K RPM on the developer plan at check time).
- **Statelessness:** everything except the rate limiter is already stateless — app instances can scale horizontally on Vercel freely. The limiter is the only coupling, and Range-based fixed windows degrade gracefully (limits become per-instance maxima).
- **Data growth:** ~10k reports/day × ~20KB JSON ≈ 200MB/day worst case if every workload stores full optimization payloads. Mitigations if needed: store only stage/lever numbers (not full model objects) in `calculationData`, compress, or add retention/archival. At assignment scale this is a non-issue; it's documented here so the decision is revisited deliberately.
