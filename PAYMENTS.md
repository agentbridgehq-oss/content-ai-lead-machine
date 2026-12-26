# Payments & Sales Setup — Content AI Lead Machine

## What this is
A complete Stripe Checkout sales path for the Answer-Ready Local Pages pilot, built as **code only**. It is OFF by default and does nothing live until you:
1. Add your own Stripe keys (test then live) as environment variables.
2. Set the pilot price (I have not invented any price).
3. Give explicit yes to publish and activate.

## What is NOT done (and must stay that way until you say yes)
- No Stripe account created or connected.
- No API keys generated, stored, or committed.
- No money spent.
- Nothing published, advertised, or sent to anyone.
- No sales promised or projected.

## Files
- `public/pilot.html` — offer page for the Answer-Ready Local Pages pilot (price placeholder, Stripe button).
- `public/pilot-success.html` — thank-you page after payment.
- `public/pilot-cancel.html` — cancelled checkout page.
- `server.mjs` — `POST /api/create-checkout-session` (gated on `STRIPE_SECRET_KEY`).
- `public/stripe-redirect.js` — loads Stripe.js from CDN only when a publishable key is configured; redirects to Checkout.
- `PAYMENTS.md` — this file.

## How to activate (your actions only)
1. Create a Stripe account (stripe.com) and get test keys, then live keys when ready.
2. Set these env vars before starting `server.mjs`:
   - `STRIPE_SECRET_KEY=sk_test_...` (or `sk_live_...`)
   - `STRIPE_PUBLISHABLE_KEY=pk_test_...` (or `pk_live_...`)
   - `PILOT_PRICE_CENTS=49700`  (example only — YOU set the real price in cents)
   - `PILOT_PRICE_CURRENCY=cad` (or usd)
   - `BASE_URL=https://your-domain.com` (used for success/cancel redirects)
3. Start `node server.mjs` and open `/pilot`.
4. Test in Stripe test mode first. Switch to live keys only when you're ready to take real money.
5. Publish the pilot page and link it from the grader's "done-for-you" CTA — only after you give explicit yes.

## Safety
- The checkout endpoint returns 503 with a clear message if `STRIPE_SECRET_KEY` is missing — it never silently takes orders.
- The Stripe button on `/pilot` is hidden/disabled unless `STRIPE_PUBLISHABLE_KEY` is present in the page (set by the server when configured).
- No keys are written to any file in this repo. Keys live only in your environment.
- Stripe webhooks are NOT wired up yet. Fulfillment (sending the pilot access details) is manual until you add a webhook endpoint. Do not promise automated delivery until that's built.

## Price integrity
No price appears anywhere in code except a clearly-marked placeholder. You set the pilot price in `PILOT_PRICE_CENTS`. Do not quote a price publicly until it's confirmed in Stripe and on a live page you approve.
