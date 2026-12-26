// Review Leak Grader — client-side, GitHub Pages compatible.
// All scoring rules are transparent (shown per-check) and all math uses ONLY
// visitor-entered numbers + two clearly-labelled adjustable slider estimates.

(function () {
  const $ = (id) => document.getElementById(id);
  const gradeBtn = $('grade-btn');
  const askRange = $('askRate');
  const leaveRange = $('leaveRate');
  const formError = $('form-error');
  const leadForm = $('leadForm');
  const formEndpoint = leadForm ? (leadForm.dataset.formEndpoint || '') : '';

  function esc(text) {
    const d = document.createElement('div');
    d.textContent = String(text == null ? '' : text);
    return d.innerHTML;
  }
  function num(id) {
    const el = $(id);
    const v = el ? Number(el.value) : NaN;
    return Number.isFinite(v) ? v : null;
  }
  function fmt$(v) { return '$' + Math.round(v).toLocaleString('en-US'); }

  function syncSliders() {
    if (askRange) $('askRateVal').textContent = `${askRange.value} of 10 (${askRange.value * 10}%)`;
    if (leaveRange) $('leaveRateVal').textContent = `${leaveRange.value}%`;
  }
  if (askRange) askRange.addEventListener('input', syncSliders);
  if (leaveRange) leaveRange.addEventListener('input', syncSliders);
  syncSliders();

  // ---- scoring: each component 0-25, rules printed on the card ----
  function bandPoints(value, stops) {
    // stops: [minValue, points] descending
    for (const [min, pts] of stops) if (value >= min) return pts;
    return 0;
  }

  function grade(r) {
    const checks = [];
    const volStops = [[100, 25], [50, 20], [25, 15], [10, 8], [0, 0]];
    const respStops = [[80, 25], [50, 18], [25, 10], [1, 4], [0, 0]];
    const askStops = [[50, 25], [30, 18], [15, 10], [1, 4], [0, 0]];
    const velStops = [[5, 25], [3, 18], [1, 10], [0, 0]];

    const askPct = Number(askRange.value) * 10;
    const leavePct = Number(leaveRange.value);

    const volPts = r.reviewCount == null ? null : bandPoints(r.reviewCount, volStops);
    const respPts = r.responseRate == null ? null : bandPoints(r.responseRate, respStops);
    const askPts = bandPoints(askPct, askStops);
    const velPts = r.recentReviews == null ? null : bandPoints(r.recentReviews, velStops);

    function push(id, title, pts, possible, why, fix) {
      const status = pts == null ? 'warn' : pts === possible ? 'pass' : pts >= possible * 0.5 ? 'warn' : 'fail';
      checks.push({ id, title, earned: pts == null ? 0 : pts, possible, status, why, fix, missing: pts == null });
    }
    push('volume', 'Review volume', volPts, 25,
      r.reviewCount == null ? 'Not measured — enter your total review count.' : `${r.reviewCount} reviews (25 pts at 100+, 20 at 50+, 15 at 25+, 8 at 10+).`,
      'Ask every completed job for a review — volume compounds fastest when asking is automatic, not optional.');
    push('response', 'Response rate', respPts, 25,
      r.responseRate == null ? 'Not measured — enter the % of reviews you reply to.' : `${r.responseRate}% replied (25 pts at 80%+, 18 at 50%+, 10 at 25%+).`,
      'Reply to every review — even 2-line replies. Unanswered reviews read as "doesn\'t care" to shoppers comparing you.');
    push('ask', 'Ask rate', askPts, 25,
      `You ask ${askRange.value} of 10 customers (${askPct}%). Most happy customers never leave a review unprompted — the ask is the engine.`,
      'Build the ask into job completion: same-day text/email prompt with a direct review link, before the truck leaves.');
    push('velocity', 'Recent velocity', velPts, 25,
      r.recentReviews == null ? 'Not measured — enter reviews in the last 30 days.' : `${r.recentReviews} in 30 days (25 pts at 5+, 18 at 3+, 10 at 1+). Recency is what shoppers (and AI answers) weight.`,
      'Velocity beats totals: a steady 3-5 fresh reviews/month beats a one-time burst of 40.');

    const possible = checks.reduce((s, c) => s + c.possible, 0);
    const earned = checks.reduce((s, c) => s + c.earned, 0);
    const score = Math.round((100 * earned) / possible);

    let key, label, headline, summary;
    if (score >= 85) { key = 'ready'; label = 'Review ready'; headline = 'Your review engine is working — keep the streak going.'; summary = 'Strong volume, responses, and velocity. Your main job now is not letting it slip.'; }
    else if (score >= 65) { key = 'almost'; label = 'Almost there'; headline = 'Close — a few leaks are costing you visible trust.'; summary = 'Solid base with high-impact gaps in the checks below.'; }
    else if (score >= 40) { key = 'leaky'; label = 'Leaky'; headline = 'You\'re leaving reviews (and jobs) on the table.'; summary = 'Several basics missing — shoppers comparing you will pick the competitor with more, fresher proof.'; }
    else { key = 'risk'; label = 'High risk'; headline = 'Most of the review basics are missing right now.'; summary = 'Low volume, slow responses, or few asks — AI answers and shoppers have little proof to recommend you.'; }

    const topFixes = checks
      .filter((c) => c.earned < c.possible)
      .sort((a, b) => (b.possible - b.earned) - (a.possible - a.earned))
      .slice(0, 4)
      .map((c) => ({ title: c.title, fix: c.fix }));

    // Velocity math: visitor numbers + labelled slider estimates only.
    let velocityExtra = null;
    if (r.jobsPerMonth && r.jobsPerMonth > 0) {
      const nowRate = (askPct / 100) * (leavePct / 100);
      const targetRate = 0.8 * (leavePct / 100); // 80% ask target = planning assumption, labelled in UI copy via summary
      const nowRev = r.jobsPerMonth * nowRate;
      const targetRev = r.jobsPerMonth * targetRate;
      velocityExtra = { nowRev, targetRev, extra: targetRev - nowRev };
    }

    return { score, grade: { key, label }, headline, summary, checks, topFixes, velocityExtra, input: r };
  }

  function render(rep) {
    $('score-number').textContent = rep.score;
    $('grade-text').textContent = rep.grade.label;
    $('grade-headline').textContent = rep.headline;
    $('summary').textContent = rep.summary;
    const verdict = $('verdict');
    verdict.textContent = rep.grade.label;
    verdict.className = 'verdict ' + rep.grade.key;
    $('score-band').textContent = rep.grade.label;

    const vBox = $('velocity-box');
    const vVal = $('velocity-value');
    if (rep.velocityExtra && rep.velocityExtra.extra > 0.05) {
      vVal.textContent = `+${rep.velocityExtra.extra.toFixed(1)} reviews/mo (now ~${rep.velocityExtra.nowRev.toFixed(1)} → ~${rep.velocityExtra.targetRev.toFixed(1)} at an 80% ask rate, using your sliders)`;
      vBox.hidden = false;
    } else if (rep.velocityExtra) {
      vVal.textContent = `~${rep.velocityExtra.nowRev.toFixed(1)} reviews/mo at your current ask rate — you're already asking most customers`;
      vBox.hidden = false;
    } else {
      vBox.hidden = true;
    }

    const rBox = $('revenue-box');
    const rVal = $('revenue-value');
    if (rep.input.jobValue && rep.input.jobValue > 0) {
      rVal.textContent = fmt$(rep.input.jobValue) + ' at your input — one more booked job covers a lot of review engine';
      rBox.hidden = false;
    } else {
      rBox.hidden = true;
    }

    const topList = $('topfix-list');
    topList.innerHTML = '';
    rep.topFixes.forEach((f) => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${esc(f.title)}</strong> — ${esc(f.fix)}`;
      topList.appendChild(li);
    });
    $('topfix-card').hidden = !rep.topFixes.length;

    const grid = $('checks-grid');
    grid.innerHTML = '';
    rep.checks.forEach((c) => {
      const pct = c.possible ? Math.round((100 * c.earned) / c.possible) : 0;
      const card = document.createElement('div');
      card.className = 'check-card';
      card.innerHTML = `
        <h3>${esc(c.title)}</h3>
        <div class="check-bar"><div class="check-fill ${c.status}" style="width:${pct}%"></div></div>
        <div class="check-note">${esc(c.why)}</div>
        <div class="check-status">${c.missing ? 'NOT MEASURED' : c.status.toUpperCase()} • ${c.earned}/${c.possible}</div>`;
      grid.appendChild(card);
    });

    const results = $('results');
    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });

    $('lead-score').value = rep.score;
    $('lead-band').value = rep.grade.key;
    $('leadSection').style.display = 'block';
    leadForm.reset();
    $('lead-error').hidden = true;
    $('lead-success').hidden = true;
    $('leadStatus').textContent = '';
  }

  if (gradeBtn) gradeBtn.addEventListener('click', () => {
    formError.hidden = true;
    formError.textContent = '';
    const biz = ($('biz').value || '').trim();
    const rating = num('rating');
    const reviewCount = num('reviewCount');
    const recentReviews = num('recentReviews');
    const responseRate = num('responseRate');
    const jobsPerMonth = num('jobsPerMonth');
    const jobValue = num('jobValue');

    if (rating != null && (rating < 1 || rating > 5)) {
      formError.textContent = 'Rating must be between 1 and 5.';
      formError.hidden = false;
      return;
    }
    if (reviewCount == null && recentReviews == null && responseRate == null) {
      formError.textContent = 'Enter at least your review count (from your Google profile) so we can score you.';
      formError.hidden = false;
      $('reviewCount').focus();
      return;
    }

    const rep = grade({ biz, rating, reviewCount, recentReviews, responseRate, jobsPerMonth, jobValue });
    render(rep);
  });

  // ---- lead capture ----
  const leadBtn = $('lead-btn');
  if (leadBtn) leadBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    const err = $('lead-error');
    const okBox = $('lead-success');
    err.hidden = true; okBox.hidden = true;
    const email = $('lead-email').value.trim();
    const consent = $('lead-consent').checked;
    if (!consent) { err.textContent = 'Please confirm we can email you about your report.'; err.hidden = false; return; }
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(email)) { err.textContent = 'Enter a valid email address.'; err.hidden = false; return; }

    const payload = {
      email,
      consent: true,
      tool: 'review-leak-grader',
      business: ($('biz').value || '').trim(),
      score: Number($('lead-score').value) || null,
      band: $('lead-band').value || '',
      rating: num('rating'), reviewCount: num('reviewCount'),
      recentReviews: num('recentReviews'), responseRate: num('responseRate'),
      jobsPerMonth: num('jobsPerMonth'), jobValue: num('jobValue'),
    };

    leadBtn.disabled = true;
    leadBtn.textContent = 'Sending…';
    let ok = false;
    if (formEndpoint) {
      try {
        const res = await fetch(formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        ok = res.ok;
        if (!ok) err.textContent = 'Could not send right now. Please try again.';
      } catch { err.textContent = 'Could not send right now. Please try again.'; }
    } else {
      const subject = encodeURIComponent('Review Leak Grader — report request (' + (payload.business || 'contractor') + ')');
      const body = encodeURIComponent(
        'New Review Leak Grader report request\n' +
        'Email: ' + email + '\nBusiness: ' + payload.business + '\n' +
        'Score: ' + (payload.score || 'n/a') + ' (' + payload.band + ')\n' +
        'Rating: ' + (payload.rating ?? 'n/a') + ' | Reviews: ' + (payload.reviewCount ?? 'n/a') +
        ' | Last 30d: ' + (payload.recentReviews ?? 'n/a') + ' | Responds: ' + (payload.responseRate ?? 'n/a') + '%\n' +
        'Jobs/mo: ' + (payload.jobsPerMonth ?? 'n/a') + ' | Avg job: $' + (payload.jobValue ?? 'n/a') + '\n');
      location.href = 'mailto:hunter82kh@gmail.com?subject=' + subject + '&body=' + body;
      ok = true;
    }
    leadBtn.disabled = false;
    leadBtn.textContent = 'Send my review plan';
    if (ok) {
      okBox.hidden = false;
      okBox.textContent = 'Thanks — your review plan request was sent. We\'ll follow up shortly.';
      leadForm.reset();
    } else {
      err.hidden = false;
    }
  });
})();
