# Content AI Lead Machine — Answer-to-Call Grader

A free, self-serve lead-generation machine for a content-AI offer aimed at home-services contractors (HVAC, plumbing, roofing).

**What it does:** A contractor enters their business → the Answer-to-Call Grader scores whether AI answer engines (ChatGPT, Google AI) recommend them for their top services, whether quoted prices are right, and what one extra booked job a month is worth → shows a prioritized fix list → captures an email for the follow-up report.

**Funnel:** Free grader → opt-in report request → 15-minute walkthrough → Answer-Ready Local Pages pilot (done-for-you local proof pages).

## Status — LIVE
- **Live:** https://agentbridgehq-oss.github.io/content-ai-lead-machine/ (GitHub Pages, repo `agentbridgehq-oss/content-ai-lead-machine`)
- Market-gap brief complete: `research/market-gap-brief.md` (niche confirmed: HVAC/plumbing/roofing owner-operators).
- Grader is a client-side self-assessment (8-question self-check → 0–100 score + fix list → lead capture). Payments via Stripe Payment Link on `pilot.html` — add your link to `data-stripe-payment-link=""` to activate; lead capture via Formspree endpoint in `data-form-endpoint=""` on `index.html` (mailto fallback until set). See `GITHUB-PAGES.md`.

## Files
```
content-ai-lead-machine/
  README.md            this file
  PLAN.md              build plan + niche notes
  netlify.toml         static deploy config (Netlify Forms ready)
  server.mjs           optional Node host: /api/grade + /api/lead
  public/
    index.html         Answer-to-Call Grader page
    styles.css         design system
    app.js             interactions
    fonts/             self-hosted brand fonts (OFL licensed)
  research/
    market-gap-brief.md  sourced niche brief
```

## Hard lines (Team of Five)
- Nothing is published, sent, contacted, or spent without Ken's explicit yes.
- No invented prices, stats, or claims. Every figure gets a source URL + confidence label.
- The grader is deterministic — no unverifiable AI claims baked into the score. Missing data shows "not measured," never zero.
