/**
 * Centralized model catalog.
 *
 * PHASE 2 STATUS — PROVISIONAL SCAFFOLDING ONLY:
 * Model names/categories below exist so the analyzer form has real options
 * to select from. PRICING IS INTENTIONALLY `null` (`priceStatus:
 * "pending_verification"`) — no prices are used or displayed until
 * Phase 4, when every entry is verified against the provider's official
 * pricing page (see PRICING_SOURCES.md) and quality tiers are documented
 * (see MODEL_TIERS.md). Never fill in prices from memory or third parties.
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

export type ModelCategory = "flagship" | "mid" | "small";

export interface ModelEntry {
  /** Internal catalog ID (slug). Phase 4 maps entries to provider API IDs. */
  id: string;
  name: string;
  providerId: ProviderId;
  category: ModelCategory;
  priceStatus: "pending_verification" | "verified";
  inputPricePerMillionTokens: number | null;
  outputPricePerMillionTokens: number | null;
  cachedInputPricePerMillionTokens: number | null;
  cacheWritePricePerMillionTokens: number | null;
  batchInputPricePerMillionTokens: number | null;
  batchOutputPricePerMillionTokens: number | null;
  pricingUrl: string | null;
  priceCheckedAt: string | null;
}

function provisional(
  entry: Pick<ModelEntry, "id" | "name" | "providerId" | "category">,
): ModelEntry {
  return {
    ...entry,
    priceStatus: "pending_verification",
    inputPricePerMillionTokens: null,
    outputPricePerMillionTokens: null,
    cachedInputPricePerMillionTokens: null,
    cacheWritePricePerMillionTokens: null,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    pricingUrl: null,
    priceCheckedAt: null,
  };
}

export const MODELS: readonly ModelEntry[] = [
  // OpenAI
  provisional({ id: "gpt-5", name: "GPT-5", providerId: "openai", category: "flagship" }),
  provisional({ id: "gpt-5-mini", name: "GPT-5 mini", providerId: "openai", category: "mid" }),
  provisional({ id: "gpt-5-nano", name: "GPT-5 nano", providerId: "openai", category: "small" }),
  // Anthropic
  provisional({ id: "claude-opus-4-1", name: "Claude Opus 4.1", providerId: "anthropic", category: "flagship" }),
  provisional({ id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5", providerId: "anthropic", category: "mid" }),
  provisional({ id: "claude-haiku-4-5", name: "Claude Haiku 4.5", providerId: "anthropic", category: "small" }),
  // Google Gemini
  provisional({ id: "gemini-2-5-pro", name: "Gemini 2.5 Pro", providerId: "google", category: "flagship" }),
  provisional({ id: "gemini-2-5-flash", name: "Gemini 2.5 Flash", providerId: "google", category: "mid" }),
  provisional({ id: "gemini-2-5-flash-lite", name: "Gemini 2.5 Flash-Lite", providerId: "google", category: "small" }),
  // Mistral
  provisional({ id: "mistral-large", name: "Mistral Large", providerId: "mistral", category: "flagship" }),
  provisional({ id: "mistral-medium", name: "Mistral Medium", providerId: "mistral", category: "mid" }),
  provisional({ id: "mistral-small", name: "Mistral Small", providerId: "mistral", category: "small" }),
  // DeepSeek
  provisional({ id: "deepseek-v3", name: "DeepSeek V3", providerId: "deepseek", category: "flagship" }),
  provisional({ id: "deepseek-r1", name: "DeepSeek R1", providerId: "deepseek", category: "mid" }),
  provisional({ id: "deepseek-coder", name: "DeepSeek Coder", providerId: "deepseek", category: "small" }),
  // Groq-hosted open-weight models
  provisional({ id: "llama-3-3-70b-groq", name: "Llama 3.3 70B (Groq)", providerId: "groq", category: "flagship" }),
  provisional({ id: "qwen-qwq-32b-groq", name: "Qwen QwQ 32B (Groq)", providerId: "groq", category: "mid" }),
  provisional({ id: "llama-3-1-8b-groq", name: "Llama 3.1 8B Instant (Groq)", providerId: "groq", category: "small" }),
  // Together AI hosted models
  provisional({ id: "llama-3-3-70b-together", name: "Llama 3.3 70B (Together)", providerId: "together", category: "flagship" }),
  provisional({ id: "mixtral-8x22b-together", name: "Mixtral 8x22B (Together)", providerId: "together", category: "mid" }),
  provisional({ id: "llama-3-1-8b-together", name: "Llama 3.1 8B (Together)", providerId: "together", category: "small" }),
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
