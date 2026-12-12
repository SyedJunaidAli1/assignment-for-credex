# Landing Copy

The copy below is the text shipped on the landing page (`/`, assembled from `src/components/landing/*` and `src/data/landing.ts`). Word-count constraints from the assignment are verified inline.

## Hero

- **Headline (6 words):** "Stop overpaying for AI API calls."
- **Subheadline (23 words):** "Analyze your LLM workloads, discover cheaper model alternatives, and uncover how much your team could save — monthly and annually, with every assumption shown."
- **Primary CTA:** "Analyze My AI Costs" (shipped as "Analyze my AI costs")
- **Secondary CTA:** "See How It Works"
- **Trust microcopy:** "No account. No API keys. Manual entry always available."

## Social proof

> **MOCKED — PLACEHOLDER, NOT REAL.** The following is intentionally fake example copy to show intended placement/format. It must be replaced with a real, permissioned quote or removed before launch. No such customer statement exists today.
>
> "We found out our nightly classification job was costing more than our entire support chatbot. TokenWise's report gave us numbers our CTO actually believed." — *Mocked example quote; not a real customer.*

The shipped landing page currently uses **no** testimonials. Its only quantified claim is the product-preview card, labeled "Illustrative example" everywhere it appears, with the footer note: "Example figures on this site are illustrative. Pricing is sourced from official provider pages."

## FAQs (as shipped)

1. **Is my data stored?**
   You don't need an account to run an analysis. Your workload inputs stay in your browser while you edit them. If you choose to save a report with your email, we store that report and your email so we can send you the link — the public report page never shows your email or company details.

2. **How accurate is this?**
   TokenWise calculates costs from published per-token pricing and the volumes you enter, and shows every assumption (cache hit rates, batch eligibility, routing split) next to the result. Quality tiers are documented per task type. Treat the output as a planning estimate: validate a recommended model on your own traffic before switching production traffic.

3. **Do I need API keys to use TokenWise?**
   No. You describe your workloads manually or in plain English, and TokenWise does the arithmetic against public pricing. No provider credentials are ever requested.

4. **Will cheaper models hurt quality?**
   Not automatically — many tasks (classification, extraction, routine chat) don't need a frontier model. TokenWise only suggests a cheaper model when its documented quality tier fits your task and the quality requirement you set, and it shows the top alternatives with their trade-offs so you can decide.

5. **What if my usage is already efficient?**
   Then the report should say so. If potential savings are small, TokenWise tells you your current setup looks efficient rather than inventing savings, and offers a price-drop notification instead.
