# Content AI Lead Machine — Answer-to-Call Grader

A free, self-serve lead-generation machine for a content-AI offer aimed at home-services contractors (HVAC, plumbing, roofing).

**What it does:** A contractor enters their business → the Answer-to-Call Grader scores whether AI answer engines (ChatGPT, Google AI) recommend them for their top services, whether quoted prices are right, and what one extra booked job a month is worth → shows a prioritized fix list → captures an email for the follow-up report.

**Funnel:** Free grader → opt-in report request → 15-minute walkthrough → Answer-Ready Local Pages pilot (done-for-you local proof pages).

## Status
- Market-gap brief complete: `research/market-gap-brief.md` (niche confirmed: HVAC/plumbing/roofing owner-operators).
- Machine shell, design system, and grader page built below, ready for Ken's niche/offer approval.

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
