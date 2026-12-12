# Tests

All automated tests use **Vitest** (`vitest run`). The suite currently contains **22 tests across 2 files**, all passing. The cost engine — the financial core of the product — is covered at **94.3% statements / 100% functions** (v8 coverage, `src/lib/cost-engine/**`, measured 2026-12-12).

## How to run

```bash
npm test                                   # full suite (vitest run)
npm test -- tests/cost-engine.test.ts      # one file
npx vitest run --coverage --coverage.include="src/lib/cost-engine/**" --coverage.reporter=text
```

`npm run typecheck`, `npm run lint`, and `npm run build` are run alongside the suite; CI (when enabled) runs install → lint → typecheck → test.

## `tests/cost-engine.test.ts` (20 tests)

### Current cost calculation
1. `computes baseline from requests x tokens x price` — GPT-6.3 Astra at 10k requests × (2000 in / 500 out) = $360/mo baseline.
2. `costForModel matches the same arithmetic` — component-level input/output/total split for GPT-6 Luna.

### Model downgrade
3. `recommends the cheapest eligible model and lists top-3 alternatives` — cheapest adequate chat model wins; alternatives are cost-sorted, length 3; downgrade savings exact ($357.50 on the fixture).
4. `never downgrades below adequate under 'good enough', nor below frontier under 'must stay frontier'` — tier floors per quality requirement.
5. `keeps the current model when it is already the cheapest eligible one` — no invented downgrade when already optimal.

### Prompt caching
6. `prices hits at cached rates and misses at write rates` — Claude Opus 5.5: 2M repeated tokens, 85% hits @ $0.20 + 15% misses @ $5.00 write ⇒ $6.16 savings, verified to the cent.
7. `gives no caching savings for models without published cache pricing` — Ministral 3B (no cached price) ⇒ $0, ineligible.
8. `gives no caching savings when the repeated prefix is below the provider minimum` — 200-token prefix < Anthropic 512-token minimum ⇒ $0.

### Batch pricing
9. `discounts only the eligible share at batch rates` — Opus 5.5 at 100% eligible ⇒ exactly 50% off ($13 saved on a $26 fixture).
10. `applies no batch discount when the provider publishes none` — DeepSeek Flash ⇒ $0.

### Intelligent routing
11. `routes the simple share to a smaller model under a frontier requirement` — routing model is the tier-floor cheapest; routing savings > 0.
12. `routing can be disabled via assumptions` — `routingSimpleShare: 0` ⇒ $0 routing savings.

### No double-counting (the critical property)
13. `lever savings sum exactly to baseline - final, and stages are monotonic` — on a rich multi-lever workload (caching + batch + downgrade + routing + committed), Σ levers ≡ baseline − final within a cent, each stage ≤ previous, committed capacity = exactly 20% of pre-commit cost.
14. `aggregated savings equal the sum of per-workload savings` — summary totals don't invent or lose money vs per-workload results; annual = 12 × monthly.
15. `is deterministic: identical inputs give identical outputs` — deep equality across repeated runs.

### Edge cases
16. `handles zero requests without dividing by zero` — all zeros, savings percentage 0.
17. `rejects unknown models` — `getPricedModel("not-a-model")` and engine-level throws.
18. `rejects model/provider mismatches` — OpenAI provider + Claude model throws.
19. `rejects invalid percentages and assumptions` — 150% repeated prefix, negative batch %, cacheHitRate 1.5 all throw `invalid_input`.
20. `handles extremely large workloads with finite results` — 100B requests/month stays finite and positive.

## `tests/ai-extraction-schema.test.ts` (2 tests)

21. `accepts well-formed structured output` — a realistic Groq extraction (null token counts, inferred/missing lists) passes the Zod mirror schema.
22. `rejects malformed output (wrong types, bad enums, out-of-range values)` — string-where-number, bogus provider enum, 140% percentage, unknown field names, missing `summary`, non-object payloads all fail validation. This is the gate that turns bad AI output into a safe 502 instead of corrupting the form.

## Coverage notes and known gaps

- **Cost engine: 94.3% statements, 85.5% branches, 100% functions** (`@vitest/coverage-v8`). Uncovered lines are mostly defensive error branches and the unreachable "no eligible model" guard.
- **Not covered by unit tests (verified manually / via live smoke tests instead):** `src/lib/validation/workload.ts` form-state helpers (low coverage — exercised extensively through browser testing of the analyzer), API route handlers (verified live end-to-end: calculate, report creation, public read, lead save/duplicate, OG generation), and DB queries (verified against the live Neon database). Adding route-level tests with a test database is the natural next step if CI is enabled.
- Coverage tooling: `@vitest/coverage-v8` (dev dependency). The text reporter is used ad hoc; no coverage gate is enforced in CI yet.
