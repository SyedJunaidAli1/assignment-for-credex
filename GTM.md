# Go-To-Market

## The exact target user

A technical founder, CTO, or platform/ML engineer at a 5–50 person SaaS company whose product calls LLM APIs in production and whose monthly AI bill has crossed roughly $1,000. They are not a procurement department and not a hobbyist: they own the AWS/OpenAI invoice personally, they chose the models themselves (usually frontier models everywhere, "just to be safe"), and they feel the bill every month. Budget authority sits with them, they can test a cheaper model on a schedule without a six-month procurement cycle, and a shareable report is exactly the artifact they forward to a cofounder or engineering lead.

## When they need it

The trigger is a bill shock or a scaling event, not idle curiosity: the month the OpenAI/Anthropic invoice becomes one of the top three line items; a support chatbot's volume doubles; a nightly classification job quietly becomes the most expensive cron job in the company; a board or investor deck forces a "what does AI cost per customer?" answer. TokenWise is built for that week — the user arrives with numbers in their head and needs a defensible answer fast, which is why there is no signup wall before the report.

## Where they spend time

- **Builder communities:** Indie Hackers, Y Combinator's forum/Slack, Product Hunt launches, and AI-builder Discords/Slacks where "my API bill" threads recur weekly.
- **Developer media:** Hacker News (Show HN posts about cost tools reliably draw the exact reader), dev.to/HackerNoon engineering blogs, and YouTube build-in-public channels.
- **Niche subreddits and forums:** r/SaaS, r/startups, and LLM-focused communities where model-choice and cost questions are daily traffic.
- **Inside companies:** the report's shareable URL travels in Slack/email to cofounders — distribution through the product itself.

## First 100 users in 30 days (no paid ads)

- **Days 1–7 — seed:** Launch on Product Hunt and Show HN with the live report as the demo ("we analyzed a $2,300/mo workload and found $2,265/mo of savings — try yours"). Post the same story, with real numbers from my own test reports, in 3–5 targeted communities (Indie Hackers cost thread, one AI-builder Discord, r/SaaS). Target: 30–40 reports.
- **Days 8–21 — content loop:** Publish two teardown posts ("a $1,440/mo chatbot on GPT-6.3 Astra — what downgrade + routing actually saves") using anonymized real reports, and answer every "which model should I use?" thread that week with a TokenWise link instead of an opinion. Target: +40 reports.
- **Days 22–30 — referral surface:** Every report page already carries a shareable URL; add "analyze yours" CTAs and an Open Graph card that shows the savings headline (already built). Ask the first 20 users directly for an introduction to one peer. Target: +30 reports, ≥100 total.

These are targets to be measured, not results claimed.

## One distribution channel unique to Meterline

Meterline's committed-capacity relationships: companies already buying committed cloud/AI capacity through Meterline get periodic cost reviews. TokenWise can be embedded as the LLM line-item of that review — the report's committed-capacity scenario (the hypothetical 20% discount) is literally the bridge: TokenWise finds the model/routing savings, then Meterline captures the committed-capacity discount on what remains. That bundles distribution (existing customer base, trusted advisor motion) with monetization (the 20% scenario becomes a real contract) in a way no standalone calculator can copy.

## Week-one success metrics

North Star input: **completed reports** (a user confirms workloads and clicks Calculate). Week-one targets: ≥25 completed reports; ≥40% of them from the AI-intake path (validates natural-language intake); ≥10% saved via email/lead capture (intent to return); ≥5 reports shared (URL copied or lead form's copy-link used); median time-to-report under 5 minutes. If reports are healthy but saves are near zero, the fix is report quality/sharing, not traffic. If traffic is healthy but completion is low, the fix is intake friction (likely token-count fields) — the metrics are ordered to tell us which lever to pull first.
