# TokenWise — LLM Cost Optimizer

TokenWise helps engineering teams understand and reduce spending on LLM APIs: describe your workloads, see your current monthly cost, and get defensible cheaper-model and optimization recommendations with monthly and annual savings.

> Status: Phases 1–5 are implemented: landing page, Neon+Drizzle database, multi-workload analyzer with localStorage persistence, Groq structured extraction, a verified-pricing model catalog (19 models, official sources in `PRICING_SOURCES.md`), a deterministic cost engine with tests, and the full results flow — persisted shareable report pages with dynamic OG previews and Resend lead capture. Remaining: CI, final documentation deliverables, and deployment (Phase 6). See `BUILD_LOG.md`.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript (strict)
- Tailwind CSS v4 + shadcn/ui-style components + Lucide icons
- Planned: Neon PostgreSQL + Drizzle ORM, Groq (`groq-sdk`) for structured extraction, Resend, Recharts, Vitest

## Local development

```bash
npm install
cp .env.example .env.local   # fill in values (never commit .env.local)
npm run dev                  # http://localhost:3000
```

Scripts: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`.

## Environment variables

See `.env.example`. Phase 1 requires none. Later phases add `DATABASE_URL` (Neon), `GROQ_API_KEY` / `GROQ_MODEL`, and Resend keys — all server-side only.

## Engineering trade-offs (initial)

1. **Next.js 16 defaults kept, PPR off** — Cache Components/PPR were disabled because report/analysis routes will be dynamic (DB + Groq) and static landing pages don't benefit enough to justify the prerender constraints.
2. **Server Components by default** — only interactive islands (e.g. the FAQ accordion) are client components.
3. **Content data separated from JSX** — landing copy and the illustrative example live in `src/data/landing.ts` for review without touching components.
4. **Illustrative example labeled everywhere** — landing figures are a worked example, not customer data or a savings promise.
5. **No credentials in Phase 1** — secrets live only in gitignored `.env.local`; `.env.example` documents names with placeholders.

## Documentation

Full deliverables (`ARCHITECTURE.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `TESTS.md`, `GTM.md`, etc.) are produced in later phases alongside the implementation they describe.
