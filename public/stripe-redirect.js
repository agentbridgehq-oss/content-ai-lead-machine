// Content AI Lead Machine — Stripe Checkout redirect
// OFF by default. Activates only when /api/stripe-config returns a publishable key
// and a pilot price (both set by you via env vars). No keys stored here.
// Nothing is spent unless you activate and publish.

(function () {
  const buyBtn = document.getElementById('buyBtn');
  const priceDisplay = document.getElementById('priceDisplay');
  const priceLabel = document.getElementById('priceLabel');
  const stripeMessage = document.getElementById('stripeMessage');
  let stripe = null;

  function showUnconfigured() {
    if (buyBtn) buyBtn.style.display = 'none';
    if (stripeMessage) {
      stripeMessage.style.display = 'block';
      stripeMessage.textContent = 'Pilot purchases are not configured on this site. Contact the business to request a quote.';
    }
  }

  fetch('/api/stripe-config', { credentials: 'same-origin' })
    .then(async (res) => {
      if (!res.ok) {
        showUnconfigured();
        return null;
      }
      return res.json();
    })
    .then((cfg) => {
      if (!cfg || !cfg.publishableKey || !cfg.priceCents) {
        showUnconfigured();
        return;
      }

      const publishableKey = cfg.publishableKey;
      const priceCents = Number(cfg.priceCents);
      const currency = cfg.currency || 'cad';
      const baseUrl = cfg.baseUrl || window.location.origin;

      const dollars = (priceCents / 100).toFixed(2);
      if (priceDisplay) priceDisplay.textContent = dollars + ' ' + currency.toUpperCase() + ' &mdash; one-time pilot';
      if (priceLabel) priceLabel.textContent = 'Answer-Ready Local Pages pilot &mdash; 30 days';

      // Load Stripe.js from CDN.
      const script = document.createElement('script');
      script.src = 'https://js.stripe.com/v3/';
      script.onload = () => {
        stripe = Stripe(publishableKey);
        buyBtn.disabled = false;
        buyBtn.textContent = 'Start pilot &mdash; ' + dollars + ' ' + currency.toUpperCase();
        wireBuyBtn();
      };
      script.onerror = () => {
        if (buyBtn) {
          buyBtn.disabled = false;
          buyBtn.textContent = 'Payment unavailable';
        }
        if (stripeMessage) {
          stripeMessage.style.display = 'block';
          stripeMessage.textContent = 'Unable to load the payment provider. Please contact the business directly.';
        }
      };
      document.head.appendChild(script);

      function wireBuyBtn() {
        buyBtn.addEventListener('click', async () => {
          buyBtn.disabled = true;
          buyBtn.textContent = 'Creating checkout&hellip;';
          if (stripeMessage) stripeMessage.style.display = 'none';

          try {
            const res = await fetch('/api/create-checkout-session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ price_cents: priceCents, currency: currency }),
              credentials: 'same-origin',
            });

            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json.url) {
              throw new Error(json.error || 'Could not start checkout.');
            }

            const { error } = await stripe.redirectToCheckout({ sessionId: json.id });
            if (error) throw new Error(error.message);
          } catch (err) {
            buyBtn.disabled = false;
            buyBtn.textContent = 'Try again';
            if (stripeMessage) {
              stripeMessage.style.display = 'block';
              stripeMessage.textContent = err.message || 'Something went wrong. Please try again or contact us directly.';
            }
          }
        });
      }
    })
    .catch(showUnconfigured);
})();
