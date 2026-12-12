# Unit Economics

All figures below are **explicit assumptions for planning**, not measured results. TokenWise has no customers yet; the math shows what must be true for the business to work, and which assumptions to validate first.

## Converted customer value

TokenWise's free product creates value in two places: (1) direct model/routing savings the customer implements themselves (the report's headline number, typically hundreds to thousands of dollars per month for the target user), and (2) the committed-capacity scenario — Meterline's hypothetical 20% discount on the *remaining* optimized spend. Only (2) is directly monetizable by Meterline; (1) is the trust-builder and distribution engine.

Worked example (assumption): a customer spends $3,000/mo on LLM APIs. TokenWise finds $2,000/mo of model/routing/batch savings, leaving $1,000/mo optimized. The committed-capacity scenario is then 20% × $1,000 = $200/mo = $2,400/yr of additional discount value. If Meterline's contract captures, say, 50% of that created value as fees (assumption), one converted customer is worth ~$1,200/yr in revenue — before any expansion.

## Margin and contract assumptions

- **Hosting:** Vercel + Neon at current scale ≈ tens of dollars/month at low thousands of reports; near-zero marginal cost per report (stateless calculate, 2 SQL inserts).
- **AI extraction:** GPT-OSS-20B on Groq at $0.17/$0.36 per 1M tokens; a capped extraction call (≤4,000 chars in, ≤1,500 out) costs well under $0.001. Even 10,000 extractions/month ≈ <$10. The $5/day internal cap binds before cost does.
- **Email:** Resend free tier covers early volume; per-email cost is negligible at this scale (and email is currently optional/dormant).
- **Gross margin assumption:** 85–95% on TokenWise-delivered revenue, dominated by fixed platform costs until volume grows. The real margin risk is not inference — it's support and sales time per converted customer.

## Acquisition cost and conversion assumptions

- **Acquisition (organic):** founder/community time only; cash CAC ≈ $0 initially, opportunity cost maybe $20–50 per activated report in the first month if counting time honestly. Paid CAC is *not* in the plan at this stage.
- **Activation:** visitor → completed report. Assumption: 15–25% for warm community traffic with a concrete savings story on the landing page.
- **Report → saved lead:** assumption 10–20% (email requested only after results).
- **Lead → Meterline conversation:** assumption 3–8% for leads with >$1,000/mo identified savings (the conditional Meterline card targets exactly these).
- **Conversation → contract:** assumption 20–30% with a credible report in hand.

Chain math for 100 reports: 100 reports × 15% saved = 15 leads × 5% to conversation ≈ 0.75 conversations × 25% close ≈ 0.2 contracts per 100 reports — i.e., roughly **one contract per 400–500 completed reports** under mid assumptions. That is the number to validate first; every funnel stage is instrumented in `METRICS.md` so these assumptions get replaced by measurements within weeks.

## Path to $1M ARR in 18 months

$1M ARR = $83,333 MRR. At ~$1,200/yr per converted customer (example above), that's ~830 active converted customers — implausible in 18 months from organic alone, which tells us the example's fee capture or ACV must rise. Two levers make the math work:

1. **Bigger accounts:** target customers at $10k–$50k/mo LLM spend. Their committed-capacity value at the same 20% scenario is $2,400–$12,000/yr in created discount; a 50% fee capture ⇒ $1,200–$6,000/yr each. At a $3,000/yr average, $1M ARR needs ~330 customers.
2. **Recurring optimizer value:** re-running reports as volumes/prices change, plus price-drop alerts, turns one-time savings into retained accounts (assumption: 80% gross retention target).

Sensitivity: at $3,000 ACV and 25% close rate, 330 customers ≈ 1,320 conversations ≈ 26,000 saved leads ≈ 175,000 completed reports over 18 months (~320/day). Ambitious but information-rich: if activation or lead rates beat assumptions, required traffic falls proportionally. The honest conclusion from the math: **TokenWise alone is a top-of-funnel and trust engine; the $1M ARR path runs through Meterline contracts on larger accounts**, with TokenWise's organic acquisition keeping blended CAC near the cost of founder time.
