/**
 * Centralized model catalog with verified pricing.
 *
 * Every price below was checked against the provider's official pricing
 * page on 2026-12-12 (see PRICING_SOURCES.md for the URL per provider and
 * the modeling choices made where a provider publishes multiple rates —
 * e.g. DeepSeek peak/off-peak, OpenAI short/long context, Claude Haiku
 * prompt-size tiers). Update prices HERE only; the cost engine reads
 * nothing else.
 *
 * Conventions:
 * - All prices are USD per 1M tokens.
 * - `null` means "not published / not supported" — the engine treats it
 *   as unavailable, never as zero.
 * - `cacheWritePricePerMillionTokens: null` means cache misses are billed
 *   at the standard input price (the engine's fallback).
 * - `cacheMinPrefixTokens: null` means no minimum is enforced by the
 *   engine for that model (documented assumption, see PRICING_SOURCES.md).
 * - Quality tiers are TokenWise's own documented judgment
 *   (see MODEL_TIERS.md), assigned by model class with conservative
 *   downgrades for small models on code/agentic tasks.
 */

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
  "together",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export interface Provider {
  id: ProviderId;
  name: string;
}

export const PROVIDERS: readonly Provider[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google Gemini" },
  { id: "mistral", name: "Mistral" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "groq", name: "Groq (hosted open models)" },
  { id: "together", name: "Together AI" },
];

export const DEFAULT_PROVIDER_ID: ProviderId = "openai";

/* ------------------------------------------------------------------ */
/* Task taxonomy + quality tiers (shared by catalog, validation,      */
/* and the cost engine — defined here to avoid import cycles).        */
/* ------------------------------------------------------------------ */

export const TASK_TYPE_IDS = [
  "chat",
  "classification_extraction",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;

export type TaskTypeId = (typeof TASK_TYPE_IDS)[number];

export const QUALITY_REQUIREMENT_IDS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export type QualityRequirementId = (typeof QUALITY_REQUIREMENT_IDS)[number];

export type QualityTier = "frontier" | "strong" | "adequate" | "basic";

/** Lower is better. frontier=0, strong=1, adequate=2, basic=3. */
export const TIER_RANK: Record<QualityTier, number> = {
  frontier: 0,
  strong: 1,
  adequate: 2,
  basic: 3,
};

export type ModelCategory = "flagship" | "mid" | "small";

export interface ModelEntry {
  /** Catalog ID (slug). Phase 4 onward this is also the provider model ID where one exists. */
  id: string;
  name: string;
  providerId: ProviderId;
  category: ModelCategory;
  priceStatus: "verified";
  inputPricePerMillionTokens: number;
  outputPricePerMillionTokens: number;
  cachedInputPricePerMillionTokens: number | null;
  cacheWritePricePerMillionTokens: number | null;
  batchInputPricePerMillionTokens: number | null;
  batchOutputPricePerMillionTokens: number | null;
  cacheMinPrefixTokens: number | null;
  qualityTiers: Record<TaskTypeId, QualityTier>;
  pricingUrl: string;
  priceCheckedAt: string;
}

const PRICE_CHECKED_AT = "2026-12-12";

const FRONTIER: Record<TaskTypeId, QualityTier> = {
  chat: "frontier",
  classification_extraction: "frontier",
  summarization: "frontier",
  code_generation: "frontier",
  rag_qa: "frontier",
  agentic: "frontier",
};

const STRONG: Record<TaskTypeId, QualityTier> = {
  chat: "strong",
  classification_extraction: "strong",
  summarization: "strong",
  code_generation: "strong",
  rag_qa: "strong",
  agentic: "strong",
};

/** Small models: adequate for routine language work, basic for code/agentic. */
const SMALL: Record<TaskTypeId, QualityTier> = {
  chat: "adequate",
  classification_extraction: "adequate",
  summarization: "adequate",
  code_generation: "basic",
  rag_qa: "adequate",
  agentic: "basic",
};

type ModelSeed = {
  id: string;
  name: string;
  providerId: ProviderId;
  category: ModelCategory;
  inputPricePerMillionTokens: number;
  outputPricePerMillionTokens: number;
  pricingUrl: string;
  cachedInputPricePerMillionTokens?: number | null;
  cacheWritePricePerMillionTokens?: number | null;
  batchInputPricePerMillionTokens?: number | null;
  batchOutputPricePerMillionTokens?: number | null;
  cacheMinPrefixTokens?: number | null;
  qualityTiers: Record<TaskTypeId, QualityTier>;
};

function entry(seed: ModelSeed): ModelEntry {
  return {
    priceStatus: "verified",
    priceCheckedAt: PRICE_CHECKED_AT,
    cachedInputPricePerMillionTokens: null,
    cacheWritePricePerMillionTokens: null,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    cacheMinPrefixTokens: null,
    ...seed,
  };
}

const OPENAI_PRICING_URL = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_PRICING_URL =
  "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE_PRICING_URL = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_PRICING_URL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK_PRICING_URL =
  "https://api-docs.deepseek.com/quick_start/pricing/";
const GROQ_PRICING_URL = "https://console.groq.com/docs/models";
const TOGETHER_PRICING_URL = "https://www.together.ai/pricing";

export const MODELS: readonly ModelEntry[] = [
  // ---- OpenAI (Standard, short-context <=272K rates) ----
  entry({
    id: "gpt-6-3-astra",
    name: "GPT-6.3 Astra",
    providerId: "openai",
    category: "flagship",
    inputPricePerMillionTokens: 8,
    outputPricePerMillionTokens: 40,
    cachedInputPricePerMillionTokens: 0.4,
    cacheWritePricePerMillionTokens: 10,
    batchInputPricePerMillionTokens: 4,
    batchOutputPricePerMillionTokens: 20,
    cacheMinPrefixTokens: 1024,
    qualityTiers: FRONTIER,
    pricingUrl: OPENAI_PRICING_URL,
  }),
  entry({
    id: "gpt-6-1-terra",
    name: "GPT-6.1 Terra",
    providerId: "openai",
    category: "mid",
    inputPricePerMillionTokens: 1,
    outputPricePerMillionTokens: 5,
    cachedInputPricePerMillionTokens: 0.05,
    cacheWritePricePerMillionTokens: 1.25,
    batchInputPricePerMillionTokens: 0.5,
    batchOutputPricePerMillionTokens: 2.5,
    cacheMinPrefixTokens: 1024,
    qualityTiers: STRONG,
    pricingUrl: OPENAI_PRICING_URL,
  }),
  entry({
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    providerId: "openai",
    category: "small",
    inputPricePerMillionTokens: 0.1,
    outputPricePerMillionTokens: 0.5,
    cachedInputPricePerMillionTokens: 0.01,
    cacheWritePricePerMillionTokens: 0.125,
    batchInputPricePerMillionTokens: 0.05,
    batchOutputPricePerMillionTokens: 0.25,
    cacheMinPrefixTokens: 1024,
    qualityTiers: SMALL,
    pricingUrl: OPENAI_PRICING_URL,
  }),
  // ---- Anthropic ----
  entry({
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    providerId: "anthropic",
    category: "flagship",
    inputPricePerMillionTokens: 4,
    outputPricePerMillionTokens: 20,
    cachedInputPricePerMillionTokens: 0.2,
    cacheWritePricePerMillionTokens: 5,
    batchInputPricePerMillionTokens: 2,
    batchOutputPricePerMillionTokens: 10,
    cacheMinPrefixTokens: 512,
    qualityTiers: FRONTIER,
    pricingUrl: ANTHROPIC_PRICING_URL,
  }),
  entry({
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    providerId: "anthropic",
    category: "mid",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 10,
    cachedInputPricePerMillionTokens: 0.1,
    cacheWritePricePerMillionTokens: 2.5,
    batchInputPricePerMillionTokens: 1,
    batchOutputPricePerMillionTokens: 5,
    cacheMinPrefixTokens: 512,
    qualityTiers: STRONG,
    pricingUrl: ANTHROPIC_PRICING_URL,
  }),
  entry({
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    providerId: "anthropic",
    category: "small",
    inputPricePerMillionTokens: 0.1,
    outputPricePerMillionTokens: 0.5,
    cachedInputPricePerMillionTokens: 0.01,
    cacheWritePricePerMillionTokens: 0.125,
    batchInputPricePerMillionTokens: 0.05,
    batchOutputPricePerMillionTokens: 0.25,
    cacheMinPrefixTokens: 512,
    qualityTiers: SMALL,
    pricingUrl: ANTHROPIC_PRICING_URL,
  }),
  // ---- Google Gemini (Paid tier, Standard rates) ----
  entry({
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    providerId: "google",
    category: "flagship",
    inputPricePerMillionTokens: 4,
    outputPricePerMillionTokens: 20,
    cachedInputPricePerMillionTokens: 0.2,
    batchInputPricePerMillionTokens: 2,
    batchOutputPricePerMillionTokens: 10,
    qualityTiers: FRONTIER,
    pricingUrl: GOOGLE_PRICING_URL,
  }),
  entry({
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    providerId: "google",
    category: "mid",
    inputPricePerMillionTokens: 1.5,
    outputPricePerMillionTokens: 7.5,
    cachedInputPricePerMillionTokens: 0.075,
    batchInputPricePerMillionTokens: 0.75,
    batchOutputPricePerMillionTokens: 3.75,
    qualityTiers: STRONG,
    pricingUrl: GOOGLE_PRICING_URL,
  }),
  entry({
    id: "gemini-3-5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    providerId: "google",
    category: "small",
    inputPricePerMillionTokens: 0.3,
    outputPricePerMillionTokens: 2.5,
    cachedInputPricePerMillionTokens: 0.03,
    batchInputPricePerMillionTokens: 0.15,
    batchOutputPricePerMillionTokens: 1.25,
    qualityTiers: SMALL,
    pricingUrl: GOOGLE_PRICING_URL,
  }),
  // ---- Mistral (Batch = 50% of Standard per Mistral's pricing FAQ) ----
  entry({
    id: "mistral-large-4",
    name: "Mistral Large 4",
    providerId: "mistral",
    category: "flagship",
    inputPricePerMillionTokens: 0.7,
    outputPricePerMillionTokens: 2.1,
    cachedInputPricePerMillionTokens: 0.07,
    batchInputPricePerMillionTokens: 0.35,
    batchOutputPricePerMillionTokens: 1.05,
    qualityTiers: FRONTIER,
    pricingUrl: MISTRAL_PRICING_URL,
  }),
  entry({
    id: "magistral-medium",
    name: "Magistral Medium",
    providerId: "mistral",
    category: "mid",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 5,
    batchInputPricePerMillionTokens: 1,
    batchOutputPricePerMillionTokens: 2.5,
    qualityTiers: STRONG,
    pricingUrl: MISTRAL_PRICING_URL,
  }),
  entry({
    id: "mistral-small-4",
    name: "Mistral Small 4",
    providerId: "mistral",
    category: "small",
    inputPricePerMillionTokens: 0.15,
    outputPricePerMillionTokens: 0.6,
    batchInputPricePerMillionTokens: 0.075,
    batchOutputPricePerMillionTokens: 0.3,
    qualityTiers: SMALL,
    pricingUrl: MISTRAL_PRICING_URL,
  }),
  entry({
    id: "ministral-3-3b",
    name: "Ministral 3 (3B)",
    providerId: "mistral",
    category: "small",
    inputPricePerMillionTokens: 0.1,
    outputPricePerMillionTokens: 0.1,
    batchInputPricePerMillionTokens: 0.05,
    batchOutputPricePerMillionTokens: 0.05,
    qualityTiers: SMALL,
    pricingUrl: MISTRAL_PRICING_URL,
  }),
  // ---- DeepSeek (PEAK cache-miss list prices; off-peak is half — see PRICING_SOURCES.md) ----
  entry({
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    providerId: "deepseek",
    category: "flagship",
    inputPricePerMillionTokens: 1.32,
    outputPricePerMillionTokens: 3.96,
    cachedInputPricePerMillionTokens: 0.044,
    qualityTiers: FRONTIER,
    pricingUrl: DEEPSEEK_PRICING_URL,
  }),
  entry({
    id: "deepseek-flash",
    name: "DeepSeek Flash",
    providerId: "deepseek",
    category: "small",
    inputPricePerMillionTokens: 0.3,
    outputPricePerMillionTokens: 1.2,
    cachedInputPricePerMillionTokens: 0.006,
    qualityTiers: SMALL,
    pricingUrl: DEEPSEEK_PRICING_URL,
  }),
  // ---- Groq-hosted (publicly priced production models only) ----
  entry({
    id: "gpt-oss-120b",
    name: "GPT-OSS 120B (Groq)",
    providerId: "groq",
    category: "flagship",
    inputPricePerMillionTokens: 0.33,
    outputPricePerMillionTokens: 0.71,
    qualityTiers: FRONTIER,
    pricingUrl: GROQ_PRICING_URL,
  }),
  entry({
    id: "gpt-oss-20b",
    name: "GPT-OSS 20B (Groq)",
    providerId: "groq",
    category: "small",
    inputPricePerMillionTokens: 0.17,
    outputPricePerMillionTokens: 0.36,
    qualityTiers: SMALL,
    pricingUrl: GROQ_PRICING_URL,
  }),
  // ---- Together AI (serverless standard rates) ----
  entry({
    id: "kimi-k3",
    name: "Kimi K3 (Together)",
    providerId: "together",
    category: "flagship",
    inputPricePerMillionTokens: 3,
    outputPricePerMillionTokens: 15,
    cachedInputPricePerMillionTokens: 0.3,
    qualityTiers: FRONTIER,
    pricingUrl: TOGETHER_PRICING_URL,
  }),
  entry({
    id: "glm-5-2",
    name: "GLM-5.2 (Together)",
    providerId: "together",
    category: "mid",
    inputPricePerMillionTokens: 1.4,
    outputPricePerMillionTokens: 4.4,
    cachedInputPricePerMillionTokens: 0.26,
    qualityTiers: STRONG,
    pricingUrl: TOGETHER_PRICING_URL,
  }),
  entry({
    id: "qwen3-5-9b",
    name: "Qwen3.5 9B (Together)",
    providerId: "together",
    category: "small",
    inputPricePerMillionTokens: 0.17,
    outputPricePerMillionTokens: 0.25,
    qualityTiers: SMALL,
    pricingUrl: TOGETHER_PRICING_URL,
  }),
];

export function getProviderById(id: ProviderId): Provider | undefined {
  return PROVIDERS.find((provider) => provider.id === id);
}

export function getModelsByProvider(providerId: ProviderId): ModelEntry[] {
  return MODELS.filter((model) => model.providerId === providerId);
}

export function getModelById(id: string): ModelEntry | undefined {
  return MODELS.find((model) => model.id === id);
}

export function getFlagshipModelId(providerId: ProviderId): string {
  const flagship = MODELS.find(
    (model) => model.providerId === providerId && model.category === "flagship",
  );
  return flagship?.id ?? getModelsByProvider(providerId)[0]?.id ?? "";
}
