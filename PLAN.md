# Build Plan — Content AI Lead Machine (COMPLETE, GitHub-ready)

## Confirmed niche (from research brief, 2026-12-23)
**Buyer:** owner-operator of a high-ticket home-services contractor — HVAC, plumbing, roofing — 5–30 field employees, 1–3 locations. Personally owns marketing, not fully booked year-round.

**The gap:** Not another AI writer. It's an answer-ready local proof system — contractors don't publish the facts AI uses to recommend and quote them (service areas, price ranges, FAQs, job proof, reviews, hours, booking path). The offer turns real jobs/reviews/price ranges into local pages that get the company named, quoted correctly, and called.

**Free lead-gen tool:** Answer-to-Call Grader — client-side self-assessment, 0–100 score across AI answer presence, readiness, proof/trust, conversion path.

**Paid offer:** Answer-Ready Local Pages pilot — 30 days, one money service, three towns, price/FAQ explainers, two field-proof stories, schema/Profile cleanup, call tracking. Stripe Payment Link (you set the price).

## Complete file list
- `public/index.html` — grader + lead capture + social tags + privacy link
- `public/pilot.html` — pilot offer + Stripe Payment Link button
- `public/pilot-success.html` — thank you after payment
- `public/pilot-cancel.html` — cancelled checkout
- `public/privacy.html` — privacy notice
- `public/404.html` — page not found
- `public/app.js` — client-side grader, lead capture (Formspree or mailto), Stripe redirect
- `public/styles.css` — design system
- `public/fonts/` — self-hosted Fraunces + Manrope (OFL)
- `GITHUB-PAGES.md` — complete deployment guide
- `research/market-gap-brief.md` — sourced niche brief

## Payments (OFF until you activate)
Stripe Payment Link on pilot.html. Add your link in `data-stripe-payment-link=""`. No keys stored, nothing spent until a customer pays.

## Lead capture (OFF until you configure)
Formspree endpoint in `data-form-endpoint=""` on index.html, or mailto fallback.

## What needs YOUR action (nothing ships without it)
1. Push to GitHub + enable Pages (gives you the live link)
2. Add Stripe Payment Link to pilot.html (activate payments)
3. Add Formspree endpoint to index.html (activate lead capture)
4. Set your pilot price in Stripe
5. Post the link + drive traffic

## Honest note
No sales promised. The machine is complete and ready. Sales depend on traffic you drive.
