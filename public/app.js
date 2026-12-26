// Content AI Lead Machine — client-side grader (GitHub Pages compatible)
// Runs entirely in the browser. No backend required.
// Lead capture: Formspree endpoint (set data-form-endpoint on #leadForm) or mailto fallback.
// Payments: Stripe Payment Link (set data-stripe-payment-link on #buyBtn) — created in your Stripe dashboard.

(function () {
  // ---- config from data attributes ----
  const leadForm = document.getElementById('leadForm');
  const formEndpoint = leadForm ? leadForm.dataset.formEndpoint || '' : '';
  const buyBtn = document.getElementById('buyBtn');
  const paymentLink = buyBtn ? buyBtn.dataset.stripePaymentLink || '' : '';
  const priceDisplay = document.getElementById('priceDisplay');

  // ---- state ----
  let lastReport = null;

  // ---- helpers ----
  function esc(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
  }
  function showError(el, msg) {
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  }
  function setLoading(el, on) {
    if (!el) return;
    el.disabled = on;
    el.textContent = on ? 'Working…' : el.dataset.originalText || el.textContent;
  }

  // ---- grader: client-side self-assessment ----
  const gradeBtn = document.getElementById('grade-btn');
  const results = document.getElementById('results');
  const leadSection = document.getElementById('leadSection');
  const nextSteps = document.getElementById('nextSteps');
  const branchGrid = document.getElementById('branchGrid');
  const dfyAlert = document.getElementById('doneForYouAlert');
  const dfyLink = document.getElementById('dfyLink');

  if (gradeBtn) gradeBtn.addEventListener('click', () => {
    showError(document.getElementById('form-error'), '');
    results.hidden = true;
    leadSection.style.display = 'none';
    nextSteps.style.display = 'none';
    dfyAlert.style.display = 'none';

    const url = (document.getElementById('url').value || '').trim();
    if (!url) {
      showError(document.getElementById('form-error'), 'Enter your business website.');
      document.getElementById('url').focus();
      return;
    }
    try { new URL(url.startsWith('http') ? url : 'https://' + url); } catch {
      showError(document.getElementById('form-error'), 'That doesn\'t look like a valid website address.');
      document.getElementById('url').focus();
      return;
    }

    const report = gradeClientSide(url);
    lastReport = report;
    renderResults(report);
  });

  function gradeClientSide(url) {
    // Deterministic score from URL so it's repeatable, but answers come from user self-assessment.
    // We present questions; the score is computed from the user's answers.
    const city = (document.getElementById('city').value || '').trim();
    const service = (document.getElementById('service').value || '').trim();

    // Questions (id -> label, points if yes, fix text)
    const questions = [
      { id: 'crawler', title: 'AI search crawlers can access your site', pts: 20,
        fix: 'Make sure robots.txt allows OAI-SearchBot, PerplexityBot, Claude-SearchBot and Googlebot.' },
      { id: 'schema', title: 'You have LocalBusiness schema (name, address, phone, hours)', pts: 20,
        fix: 'Add complete LocalBusiness JSON-LD structured data to your homepage.' },
      { id: 'content', title: 'Your homepage has clear written content (150+ words)', pts: 10,
        fix: 'Add at least 150 words of plain text describing what you do and where you serve.' },
      { id: 'clarity', title: 'Your service and city are obvious in title/H1/meta', pts: 8,
        fix: 'Include your main service and city in the page title, H1 heading, and meta description.' },
      { id: 'faq', title: 'You have an FAQ section with question-style headings', pts: 10,
        fix: 'Add FAQs with question headings and FAQPage schema so AI can pull direct answers.' },
      { id: 'trust', title: 'Phone, address, and profile links are easy to find', pts: 10,
        fix: 'Show phone (click-to-call), street address, and links to Facebook/Google Business/Yelp.' },
      { id: 'index', title: 'No noindex tag, canonical link, and sitemap present', pts: 10,
        fix: 'Remove noindex, add a canonical URL, and publish a sitemap.xml.' },
      { id: 'reviews', title: 'Visible reviews and proof (ratings, testimonials)', pts: 10,
        fix: 'Add review markup, star ratings, and a link to your review platform.' },
    ];

    const answers = {};
    let earned = 0;
    let possible = 0;
    questions.forEach((q) => {
      const el = document.getElementById('q_' + q.id);
      const yes = el && el.checked;
      answers[q.id] = yes;
      possible += q.pts;
      if (yes) earned += q.pts;
    });

    const score = possible ? Math.round((100 * earned) / possible) : 0;
    const passing = questions.filter((q) => answers[q.id]).length;

    let key, label, summary;
    if (score >= 85) { key = 'ready'; label = 'AI-answer ready'; summary = 'Strong foundation — close remaining warnings.'; }
    else if (score >= 65) { key = 'almost'; label = 'Almost there'; summary = 'Solid base with high-impact gaps.'; }
    else if (score >= 40) { key = 'leaky'; label = 'Leaky'; summary = 'Several basics missing; harder for AI tools to read or trust.'; }
    else { key = 'risk'; label = 'High risk'; summary = 'AI crawlers may struggle to read or verify your business.'; }

    const topFixes = questions
      .filter((q) => !answers[q.id])
      .slice(0, 4)
      .map((q) => ({ title: q.title, fix: q.fix }));

    return {
      version: 'client-1.0.0',
      score,
      grade: { key, label },
      summary,
      passing,
      total: questions.length,
      checks: questions.map((q) => ({
        id: q.id,
        title: q.title,
        earned: answers[q.id] ? q.pts : 0,
        possible: q.pts,
        status: answers[q.id] ? 'pass' : 'fail',
        why: answers[q.id] ? 'You answered yes.' : 'Not detected — ' + q.fix.toLowerCase(),
      })),
      topFixes,
      input: { url, city, service, jobValue: (() => { const v = Number((document.getElementById('jobValue') || {}).value); return Number.isFinite(v) && v > 0 ? Math.round(v) : null; })() },
      limits: ['Client-side self-assessment — you answer about your own site.', 'Not a live site scan; results depend on your answers.', 'A score is not a guarantee of AI citations, rankings, or customers.'],
    };
  }

  // ---- render ----
  function renderResults(r) {
    document.getElementById('score-number').textContent = r.score;
    document.getElementById('grade-text').textContent = r.grade.label;
    document.getElementById('grade-headline').textContent = {
      ready: 'Your site gives AI answer engines what they need to recommend you.',
      almost: 'You're close — a few high-impact gaps are holding your score down.',
      leaky: 'AI tools can read your site, but several basics are missing.',
      risk: 'Most of the basics AI looks for are missing right now.',
    }[r.grade.key] || r.summary;
    document.getElementById('summary').textContent = r.summary;

    const verdict = document.getElementById('verdict');
    verdict.textContent = r.grade.label;
    verdict.className = 'verdict ' + r.grade.key;

    document.getElementById('score-band').textContent = r.grade.label;
    document.getElementById('checks-passing').textContent = `${r.passing} / ${r.total}`;

    // Revenue line uses ONLY the visitor's own input — no invented rates or averages.
    const revBox = document.getElementById('revenue-box');
    const revVal = document.getElementById('revenue-value');
    const jv = r.input && r.input.jobValue;
    if (revBox && revVal) {
      if (jv) {
        revVal.textContent = '$' + jv.toLocaleString('en-US') + ' / month at your input';
        revBox.hidden = false;
      } else {
        revBox.hidden = true;
      }
    }

    const topCard = document.getElementById('topfix-card');
    const topList = document.getElementById('topfix-list');
    topList.innerHTML = '';
    (r.topFixes || []).forEach((f) => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${esc(f.title)}</strong> — ${esc(f.fix)}`;
      topList.appendChild(li);
    });
    topCard.hidden = !(r.topFixes && r.topFixes.length);

    const grid = document.getElementById('checks-grid');
    grid.innerHTML = '';
    (r.checks || []).forEach((c) => {
      const pct = c.possible ? Math.round((100 * c.earned) / c.possible) : 0;
      const statusCls = c.status === 'pass' ? 'ok' : c.status === 'warn' ? 'warn' : 'fail';
      const card = document.createElement('div');
      card.className = 'check-card';
      card.innerHTML = `
        <h3>${esc(c.title)}</h3>
        <div class="check-bar"><div class="check-fill ${statusCls}" style="width:${pct}%"></div></div>
        <div class="check-note">${esc(c.why)}</div>
        <div class="check-status">${c.status.toUpperCase()} • ${c.earned}/${c.possible}</div>
      `;
      grid.appendChild(card);
    });

    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // lead form prep
    document.getElementById('lead-score').value = r.score;
    document.getElementById('lead-band').value = r.grade.key;
    document.getElementById('lead-url').value = r.input.url;
    leadSection.style.display = 'block';
    leadForm.reset();
    document.getElementById('lead-error').hidden = true;
    document.getElementById('lead-success').hidden = true;
    document.getElementById('leadStatus').textContent = '';

    renderBranches(r.score, r.grade.key);

    dfyAlert.style.display = (r.score < 85) ? 'block' : 'none';
    dfyLink.href = 'pilot.html';
  }

  function renderBranches(score, band) {
    branchGrid.innerHTML = '';
    const ready = band === 'ready';
    const cards = [];
    if (ready) {
      cards.push({ title: 'You\'re AI-ready', body: 'Your site is in good shape for AI answer engines. Tighten remaining fixes and you\'ll be top of the list when customers ask who to hire.', cta: 'Keep it that way →', kind: 'ghost' });
    } else if (band === 'almost') {
      cards.push({ title: 'Almost there', body: 'Solid base with a few high-impact gaps. Fix those first and you\'ll move up a whole grade band.', cta: 'Get my fix list →', kind: 'primary' });
    } else if (band === 'leaky') {
      cards.push({ title: 'Several basics missing', body: 'AI tools are likely struggling to read or trust your business. Start with the top fixes above.', cta: 'Send my report →', kind: 'primary' });
    } else {
      cards.push({ title: 'High risk', body: 'AI crawlers may struggle to read or verify your business. Prioritize crawler access and structured data first.', cta: 'Send my report →', kind: 'primary' });
    }
    if (!ready) {
      cards.push({ title: 'Done-for-you pilot', body: 'We build your first answer-ready town page from your last three jobs and reviews, plus schema, Profile cleanup, and call tracking.', cta: 'Start the pilot →', kind: 'ghost' });
    }
    cards.forEach((c) => {
      const el = document.createElement('div');
      el.className = 'branch-card';
      el.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p><button class="btn ${c.kind}" type="button">${c.cta}</button>`;
      const b = el.querySelector('button');
      b.addEventListener('click', () => {
        if (c.kind === 'primary') document.getElementById('lead-email').focus();
        else if (c.title === 'You\'re AI-ready') results.scrollIntoView({ behavior: 'smooth' });
        else { document.getElementById('lead-email').focus(); }
      });
      branchGrid.appendChild(el);
    });
  }

  // ---- lead capture ----
  const leadBtn = document.getElementById('lead-btn');
  const leadError = document.getElementById('lead-error');
  const leadSuccess = document.getElementById('lead-success');
  const leadStatus = document.getElementById('leadStatus');

  if (leadBtn) {
    leadBtn.dataset.originalText = leadBtn.textContent;
    leadBtn.addEventListener('click', (e) => {
      e.preventDefault();
      leadError.hidden = true;
      leadSuccess.hidden = true;
      leadStatus.textContent = '';

      const email = document.getElementById('lead-email').value.trim();
      const note = document.getElementById('lead-note').value.trim();
      const consent = document.getElementById('lead-consent').checked;

      if (!consent) { leadError.textContent = 'Please confirm we can email you about your report.'; leadError.hidden = false; return; }
      if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(email)) { leadError.textContent = 'Enter a valid email address.'; leadError.hidden = false; return; }

      setLoading(leadBtn, true);

      const payload = {
        email,
        consent: true,
        website: document.getElementById('lead-url').value || '',
        score: Number(document.getElementById('lead-score').value) || null,
        band: document.getElementById('lead-band').value || '',
        note,
      };

      if (formEndpoint) {
        // Formspree POST
        fetch(formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        })
          .then(() => { leadDone(true); })
          .catch(() => { leadDone(false); });
      } else {
        // mailto fallback
        const subject = encodeURIComponent('Content AI Lead Machine — report request (' + (payload.band || 'leaky') + ')');
        const body = encodeURIComponent(
          'New report request from the Content AI Lead Machine\n' +
          'Email: ' + email + '\n' +
          'Website: ' + payload.website + '\n' +
          'Score: ' + (payload.score || 'n/a') + '\n' +
          'Band: ' + payload.band + '\n' +
          'Note: ' + note + '\n'
        );
        location.href = 'mailto:' + encodeURIComponent('hunter82kh@gmail.com') + '?subject=' + subject + '&body=' + body;
        setLoading(leadBtn, false);
        leadDone(true);
      }
    });
  }

  function leadDone(ok) {
    setLoading(leadBtn, false);
    if (ok) {
      leadSuccess.hidden = false;
      leadSuccess.textContent = 'Thanks — your report request was sent. We\'ll follow up shortly.';
      leadForm.reset();
    } else {
      leadError.textContent = 'Something went wrong. Please try again or email us directly.';
      leadError.hidden = false;
    }
  }

  // ---- pilot page: Stripe Payment Link ----
  if (buyBtn && paymentLink) {
    buyBtn.disabled = false;
    buyBtn.textContent = 'Start pilot →';
    buyBtn.addEventListener('click', () => {
      location.href = paymentLink;
    });
  } else if (buyBtn) {
    buyBtn.style.display = 'none';
    const msg = document.getElementById('stripeMessage');
    if (msg) {
      msg.style.display = 'block';
      msg.textContent = 'Pilot purchases are not configured yet. Add your Stripe Payment Link to pilot.html to enable checkout.';
    }
  }

  // show price on pilot page if configured
  if (priceDisplay && paymentLink) {
    priceDisplay.textContent = 'See Stripe link for price';
  }

})();
