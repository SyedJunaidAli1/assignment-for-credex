# Pricing Sources

Every price in `src/data/models.ts` was checked against the provider's **official** pricing page on **2026-12-12**. Prices are USD per 1M tokens. Where a provider publishes several rate schedules (context length, peak/off-peak, prompt-size tiers, cache lifetimes), the table notes exactly which schedule the engine models — the engine never silently picks the cheapest-looking number.

## OpenAI — https://developers.openai.com/api/docs/pricing

Standard (on-demand) **short-context (≤272K input tokens)** rates. Long-context rates (>272K) are higher and are **not** modeled — workloads averaging >272K input tokens/request will be underestimated for OpenAI models.

| Model | Input | Output | Cached input | Cache write (30m) | Batch input | Batch output |
| --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra | $8.00 | $40.00 | $0.40 | $10.00 | $4.00 | $20.00 |
| GPT-6.1 Terra | $1.00 | $5.00 | $0.05 | $1.25 | $0.50 | $2.50 |
| GPT-6 Luna | $0.10 | $0.50 | $0.01 | $0.125 | $0.05 | $0.25 |

- Cache: 30-minute-lifetime write rates modeled; the 12-hour write tier ($20/$2.50/$0.25) is not modeled. Minimum cacheable prefix 1,024 tokens (GPT-5.6+), per OpenAI prompt-caching docs.
- Fast/Ultrafast tiers and regional/FedRAMP premiums (+10%) are not modeled.

## Anthropic — https://platform.claude.com/docs/en/about-claude/pricing

| Model | Input | Output | Cache hit | Cache write (5m) | Batch input | Batch output |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Opus 5.5 | $4.00 | $20.00 | $0.20 | $5.00 | $2.00 | $10.00 |
| Claude Sonnet 5.5 | $2.00 | $10.00 | $0.10 | $2.50 | $1.00 | $5.00 |
| Claude Haiku 5.5 | $0.10 | $0.50 | $0.01 | $0.125 | $0.05 | $0.25 |

- 5-minute cache-write rates modeled; 1-hour writes (2×) not modeled. Minimum cacheable prefix for the 5.5 family: 512 tokens (Anthropic prompt-caching docs).
- **Haiku 5.5 caveat:** Anthropic prices prompts over 100,000 tokens at 5× the ≤100K rates ($0.50/$2.50). The engine models the ≤100K tier; workloads averaging >100K input tokens/request are underestimated for this model.
- Limited-availability (Mythos) and retired (Opus 4.1 etc.) models are excluded from the catalog.
- Batch = 50% of standard, per Anthropic's Batch API pricing table.

## Google Gemini — https://ai.google.dev/gemini-api/docs/pricing

Paid tier, Standard rates. Batch column = Gemini Batch API rates (50% of Standard).

| Model | Input | Output | Context-cache (implicit) | Batch input | Batch output |
| --- | --- | --- | --- | --- | --- |
| Gemini 4 Carbon | $4.00 | $20.00 | $0.20 | $2.00 | $10.00 |
| Gemini 4 Hydrogen | $1.50 | $7.50 | $0.075 | $0.75 | $3.75 |
| Gemini 3.5 Flash-Lite | $0.30 | $2.50 | $0.03 | $0.15 | $1.25 |

- Catalog models use **implicit** caching only (explicit caching unsupported per Google's pricing page), so no cache-write price is modeled — cache misses bill at the standard input price. Google announced cache writes becoming 1.25× base input from 2027-01-12 for Gemini 4 models; not modeled (future-dated at check time).
- No minimum prefix enforced by the engine for Gemini (implicit-caching minimums vary by model and are not modeled).

## Mistral — https://docs.mistral.ai/inference/pricing

Global-endpoint Standard rates (EU regional endpoints +10%, not modeled).

| Model | Input | Output | Cached input | Batch input | Batch output |
| --- | --- | --- | --- | --- | --- |
| Mistral Large 4 | $0.70 | $2.10 | $0.07 | $0.35 | $1.05 |
| Magistral Medium | $2.00 | $5.00 | — | $1.00 | $2.50 |
| Mistral Small 4 | $0.15 | $0.60 | — | $0.075 | $0.30 |
| Ministral 3 (3B) | $0.10 | $0.10 | — | $0.05 | $0.05 |

- Batch prices are **derived**: Mistral's pricing FAQ states batch processing reduces price by 50%; the Batch tab rates were not separately itemized in the fetched page, so batch = 0.5 × Standard is an explicitly documented derivation, not a copied table.
- Only Mistral Large 4 publishes a cached-input price; cache misses elsewhere bill at standard input price.

## DeepSeek — https://api-docs.deepseek.com/quick_start/pricing/

DeepSeek publishes **peak/off-peak** schedules (off-peak = ½ peak). The engine models the conservative **peak cache-miss list prices** as input, peak output, and peak cache-hit prices as cached input — off-peak savings are real but time-dependent and are not claimed.

| Model | Input (peak, cache miss) | Output (peak) | Cache hit (peak) |
| --- | --- | --- | --- |
| DeepSeek V4 Pro | $1.32 | $3.96 | $0.044 |
| DeepSeek Flash | $0.30 | $1.20 | $0.006 |

- Off-peak equivalents: V4 Pro $0.66/$1.98/$0.022; Flash $0.15/$0.60/$0.003 ((peak hours Mon–Fri 01:00–10:00 UTC excluding Chinese holidays).
- No batch pricing is published on the pricing page; none is modeled.
- DeepSeek currently lists only these two models (V4 Pro, Flash), so there is no separate mid-tier entry.

## Groq — https://console.groq.com/docs/models

Only **production models with published per-token prices** are cataloged.

| Model | Input | Output |
| --- | --- | --- |
| GPT-OSS 120B (Groq) | $0.33 | $0.71 |
| GPT-OSS 20B (Groq) | $0.17 | $0.36 |

- Llama 3.1 8B Instant / 3.3 70B Versatile are listed as Enterprise "Contact Sales" with no public price — excluded rather than guessed.
- The safety-tuned GPT-OSS-Safeguard variant and preview models are excluded.
- No cached-input or batch prices are published on the models page; caching/batch savings are not modeled for Groq models (conservative).

## Together AI — https://www.together.ai/pricing (standard rates confirmed on each model page)

| Model | Input | Output | Cached input |
| --- | --- | --- | --- |
| Kimi K3 (Together) | $3.00 | $15.00 | $0.30 |
| GLM-5.2 (Together) | $1.40 | $4.40 | $0.26 |
| Qwen3.5 9B (Together) | $0.17 | $0.25 | — |

- Serverless standard rates. Per-model Batch API prices were not clearly itemized at check time; batch savings are not modeled for Together models (conservative).
- Cache misses bill at standard input price where no write price is published.

## Global modeling notes

- **Committed capacity (−20%) is not a provider price.** It is Meterline's hypothetical scenario discount, applied last and always shown separately.
- Prices change frequently (e.g. Gemini 3.8 Flash's published Standard rate doubles on 2027-01-01). `priceCheckedAt` in the catalog records when each entry was last verified; re-check before relying on figures for budgeting.
- Taxes, regional/data-residency premiums, priority/fast tiers, tool-call surcharges, and storage fees are not modeled.
