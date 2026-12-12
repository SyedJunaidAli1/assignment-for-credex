# Model Quality Tiers

TokenWise recommends a cheaper model only when its **documented quality tier** fits the user's task and quality requirement. Tiers are TokenWise's own judgment, recorded in `src/data/models.ts` (`qualityTiers`), based on each model's class and the provider's own positioning — not on any single benchmark score, and not a provider claim of equivalence.

## Tier definitions

| Tier | Meaning |
| --- | --- |
| `frontier` | Best available capability class; suitable when mistakes are expensive (hard reasoning, complex code, long multi-step agents). |
| `strong` | Near-frontier for production work; the default recommendation when a frontier model is overkill but quality still matters. |
| `adequate` | Fully capable for routine, well-specified language tasks (chat, classification/extraction, summarization, RAG Q&A). |
| `basic` | Enough only for very simple, high-volume, easily-verified work. Never recommended under "good enough is fine". |

## Assignment rule (applied uniformly)

Tiers are assigned by model class, identically across providers, so recommendations are comparable:

| Class | chat | classification / extraction | summarization | code generation | RAG / Q&A | agentic / multi-step |
| --- | --- | --- | --- | --- | --- | --- |
| flagship models | frontier | frontier | frontier | frontier | frontier | frontier |
| mid models | strong | strong | strong | strong | strong | strong |
| small models | adequate | adequate | adequate | **basic** | adequate | **basic** |

The one deliberate asymmetry: small models are `basic` for code generation and agentic work. Those tasks fail silently and expensively (broken code, wrong tool calls), so the engine only suggests a small model there when the user explicitly chose "cheapest that works".

## Per-model placement and sources

Provider positioning sources (official pricing/model pages, checked 2026-12-12):

| Model | Class | Basis |
| --- | --- | --- |
| GPT-6.3 Astra | flagship → frontier | OpenAI's pricing page groups Astra under "Flagship models" at the highest price tier; cache economics (0.05× reads) mark it as the top line. |
| GPT-6.1 Terra | mid → strong | Same flagship-models section but mid pricing ($1/$5 vs Astra $8/$40); treated as the balanced tier. |
| GPT-6 Luna | small → adequate/basic | Lowest OpenAI price tier ($0.10/$0.50); small-model rule applies. |
| Claude Opus 5.5 | flagship → frontier | Anthropic's Opus line is its top capability tier (its own cost guidance: start Opus, then try Sonnet/Haiku and compare). |
| Claude Sonnet 5.5 | mid → strong | Anthropic's balanced line, positioned between Opus and Haiku in Anthropic's cost-optimization guidance. |
| Claude Haiku 5.5 | small → adequate/basic | Anthropic's speed/cost line; small-model rule applies. |
| Gemini 4 Carbon | flagship → frontier | Google describes it on its pricing page as "our most capable reasoning model" for complex engineering and autonomous agents. |
| Gemini 4 Hydrogen | mid → strong | Google: "cutting-edge intelligence… with speed and efficiency for everyday coding and agentic workflows" — strong, priced below Carbon. |
| Gemini 3.5 Flash-Lite | small → adequate/basic | Google: "cost-efficient model, optimized for high-volume… and simple data processing" — the small-model rule, verbatim intent. |
| Mistral Large 4 | flagship → frontier | Mistral's FAQ: "For most tasks and coding: Mistral Large 4". |
| Magistral Medium | mid → strong | Mistral's reasoning line, priced above Large 4; classed mid by capability position, not price. |
| Mistral Small 4 / Ministral 3 (3B) | small → adequate/basic | Mistral's FAQ calls Small the choice "for cost-sensitive projects"; Ministral is the edge/small line. |
| DeepSeek V4 Pro | flagship → frontier | DeepSeek's top of its (current) two-model line-up; thinking-mode reasoning model. |
| DeepSeek Flash | small → adequate/basic | DeepSeek's fast/cheap line; small-model rule. |
| GPT-OSS 120B (Groq) | flagship → frontier | Groq's featured production model (120B class) vs the 20B variant. |
| GPT-OSS 20B (Groq) | small → adequate/basic | 20B class at the lowest Groq price; small-model rule. |
| Kimi K3 (Together) | flagship → frontier | Highest-priced general model in the Together trio; Moonshot's flagship line. |
| GLM-5.2 (Together) | mid → strong | Together's model page calls GLM-5.2 a "flagship open reasoning model" for agentic coding — but at mid pricing ($1.40/$4.40 vs frontier APIs at $4–$8 input). Classed `strong`, not `frontier`: honest placement given its published benchmark gap to closed frontier models on the same page (e.g. GPQA Diamond and Terminal-Bench comparisons shown by Together). This is the most subjective call in the catalog and is flagged as such. |
| Qwen3.5 9B (Together) | small → adequate/basic | 9B class, lowest Together price in the catalog; small-model rule. Together's page notes strong-for-size results (e.g. LiveCodeBench, BFCL-V4), which is why it is `adequate` rather than `basic` for chat/rag — but the uniform small-model rule still caps code/agentic at `basic`. |

## How requirements map to tiers

| User requirement | Eligible tiers |
| --- | --- |
| Must stay frontier | `frontier` only |
| Good enough is fine | `frontier`, `strong`, `adequate` |
| Cheapest that works | any tier (recommendation still reports tier + trade-offs) |

Routing uses a separate documented floor for the "simple" share: `adequate` for routine tasks, `basic` for code/agentic (see `src/lib/cost-engine/routing.ts`). Users can disable routing via assumptions.

## Subjective decisions & limits (read this before trusting a recommendation)

- Tiers are **class-level judgments**, not per-model benchmark measurements. Two models in the same tier are not claimed equal; the report always shows the top-3 alternatives with tiers so a human decides.
- Real quality depends on *your* prompts, data, and evaluation set. TokenWise's tiers answer "which models are plausibly in the right class for this task", never "this model will pass your evals".
- If a provider launches a new generation, update `qualityTiers` in `src/data/models.ts` and this document together, with the official source, before any price change goes live.
