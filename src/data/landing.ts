/**
 * Landing-page content data, kept outside components so copy and the
 * illustrative example can be reviewed/changed without touching JSX.
 *
 * The example report below is ILLUSTRATIVE ONLY. It is a worked example
 * with made-up volumes to show the shape of a report — it is not a
 * customer, a benchmark, or a savings promise.
 */

export const providers = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Groq-hosted models",
  "Together AI",
] as const;

export interface ExampleWorkload {
  name: string;
  task: string;
  currentModel: string;
  currentMonthlyCost: number;
  recommendedModel: string;
  optimizedMonthlyCost: number;
}

export const exampleWorkloads: ExampleWorkload[] = [
  {
    name: "Customer support chatbot",
    task: "Chat",
    currentModel: "Frontier model",
    currentMonthlyCost: 4180,
    recommendedModel: "Mid-tier model + routing",
    optimizedMonthlyCost: 1624,
  },
  {
    name: "Nightly ticket classification",
    task: "Classification / extraction",
    currentModel: "Frontier model",
    currentMonthlyCost: 2340,
    recommendedModel: "Small model + batch",
    optimizedMonthlyCost: 386,
  },
  {
    name: "Weekly summarization job",
    task: "Summarization",
    currentModel: "Mid-tier model",
    currentMonthlyCost: 860,
    recommendedModel: "Small model + caching",
    optimizedMonthlyCost: 204,
  },
];

export interface ExampleLever {
  label: string;
  monthlySavings: number;
}

/** Sequential contributions — they sum to the example total savings. */
export const exampleLevers: ExampleLever[] = [
  { label: "Model downgrade", monthlySavings: 2890 },
  { label: "Prompt caching", monthlySavings: 940 },
  { label: "Batch pricing", monthlySavings: 612 },
  { label: "Intelligent routing", monthlySavings: 724 },
];

export const exampleTotals = {
  currentMonthlyCost: 7380,
  optimizedMonthlyCost: 2214,
  monthlySavings: 5166,
  annualSavings: 61992,
  savingsPercentage: 70,
};

export interface Faq {
  question: string;
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: "Is my data stored?",
    answer:
      "You don't need an account to run an analysis. Your workload inputs stay in your browser while you edit them. If you choose to save a report with your email, we store that report and your email so we can send you the link — the public report page never shows your email or company details.",
  },
  {
    question: "How accurate is this?",
    answer:
      "TokenWise calculates costs from published per-token pricing and the volumes you enter, and shows every assumption (cache hit rates, batch eligibility, routing split) next to the result. Quality tiers are documented per task type. Treat the output as a planning estimate: validate a recommended model on your own traffic before switching production traffic.",
  },
  {
    question: "Do I need API keys to use TokenWise?",
    answer:
      "No. You describe your workloads manually or in plain English, and TokenWise does the arithmetic against public pricing. No provider credentials are ever requested.",
  },
  {
    question: "Will cheaper models hurt quality?",
    answer:
      "Not automatically — many tasks (classification, extraction, routine chat) don't need a frontier model. TokenWise only suggests a cheaper model when its documented quality tier fits your task and the quality requirement you set, and it shows the top alternatives with their trade-offs so you can decide.",
  },
  {
    question: "What if my usage is already efficient?",
    answer:
      "Then the report should say so. If potential savings are small, TokenWise tells you your current setup looks efficient rather than inventing savings, and offers a price-drop notification instead.",
  },
];
