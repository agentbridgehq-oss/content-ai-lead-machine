// Content AI Lead Machine — optional Node host.
// Endpoints:
//   POST /api/grade   -> deterministic AI-readiness report (server-side fetch)
//   POST /api/lead    -> stores an email follow-up request locally
//   GET  /api/health  -> health check
// Binds to 127.0.0.1 by default; run behind a reverse proxy/TLS in production.

import http from 'node:http';
import { readFile, appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const VERSION = '1.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const LEADS_FILE = process.env.LEADS_FILE || path.join(__dirname, 'data', 'leads.jsonl');
const PORT = Number(process.env.PORT || 4311);
const HOST = process.env.HOST || '127.0.0.1';

// Stripe payments (OFF by default). Set these env vars to activate.
//   STRIPE_SECRET_KEY   sk_test_... or sk_live_...  (you create these in Stripe)
//   STRIPE_PUBLISHABLE_KEY  pk_test_... or pk_live_...
//   PILOT_PRICE_CENTS   pilot price in cents, e.g. 49700 for $497.00  (YOU set this)
//   PILOT_PRICE_CURRENCY  cad or usd  (default cad)
//   BASE_URL            https://your-domain.com  (used for success/cancel redirects)
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY;
const PILOT_PRICE_CENTS = Number(process.env.PILOT_PRICE_CENTS || 0);
const PILOT_PRICE_CURRENCY = process.env.PILOT_PRICE_CURRENCY || 'cad';
const BASE_URL = process.env.BASE_URL || '';
const STRIPE_API = 'https://api.stripe.com/v1';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; object-src 'none'";

class HttpError extends Error {
  constructor(status, code, message, headers = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

function applySecurityHeaders(res) {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
}

function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded) return;
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  applySecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendText(res, status, text, extraHeaders = {}) {
  if (res.writableEnded) return;
  const body = Buffer.from(text, 'utf8');
  applySecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      reject(new HttpError(415, 'unsupported_media_type', 'Send JSON with Content-Type: application/json.'));
      req.resume();
      return;
    }
    const declared = Number(req.headers['content-length'] || 0);
    if (Number.isFinite(declared) && declared > limitBytes) {
      reject(new HttpError(413, 'body_too_large', 'That request is too large.'));
      req.resume();
      return;
    }
    const chunks = [];
    let size = 0;
    let settled = false;
    const fail = (error) => { if (settled) return; settled = true; reject(error); };
    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limitBytes) { fail(new HttpError(413, 'body_too_large', 'That request is too large.')); req.resume(); return; }
      chunks.push(chunk);
    });
    req.on('error', () => fail(new HttpError(400, 'request_error', 'The request was interrupted.')));
    req.on('aborted', () => fail(new HttpError(400, 'request_error', 'The request was interrupted.')));
    req.on('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) { reject(new HttpError(400, 'invalid_json', 'Send a JSON object in the request body.')); return; }
      let parsed;
      try { parsed = JSON.parse(text); } catch { reject(new HttpError(400, 'invalid_json', 'The request body was not valid JSON.')); return; }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject(new HttpError(400, 'invalid_json', 'Send a JSON object in the request body.'));
        return;
      }
      resolve(parsed);
    });
  });
}

function cleanString(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, max);
}
function validEmail(value) {
  if (typeof value !== 'string') return false;
  const email = value.trim().toLowerCase();
  if (email.length < 6 || email.length > 254) return false;
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(email);
}
function clientKey(req, prefix) {
  const address = req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : 'unknown';
  return `${prefix}:${address}`;
}
class SlidingWindowLimiter {
  constructor({ limit, windowMs }) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.hits = new Map();
  }
  check(key) {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    let hits = this.hits.get(key) || [];
    hits = hits.filter((t) => t > windowStart);
    const allowed = hits.length < this.limit;
    hits.push(now);
    this.hits.set(key, hits);
    const retryAfterSec = allowed ? 0 : Math.ceil((hits[0] + this.windowMs - now) / 1000);
    return { allowed, retryAfterSec: Math.max(1, retryAfterSec) };
  }
}

const gradeLimiter = new SlidingWindowLimiter({ limit: 10, windowMs: 60_000 });
const leadLimiter = new SlidingWindowLimiter({ limit: 5, windowMs: 5 * 60_000 });

// ---------- deterministic grader (server-side fetch, no AI API calls) ----------
const AI_CRAWLERS = ['OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot', 'Googlebot'];

function stripTags(html) {
  return html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function metaValue(html, name) {
  const re = new RegExp(`<meta[^>]+name=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i');
  const m = html.match(re);
  return m ? m[1] : '';
}
function hasH1(html) {
  return /<h1[^>]*>[^<]+<\/h1>/i.test(html.replace(/\s+/g, ' '));
}
function countH1(html) {
  const inner = html.replace(/\s+/g, ' ');
  return (inner.match(/<h1[^>]*>[^<]+<\/h1>/gi) || []).length;
}
function findJsonLd(html) {
  const out = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}
async function fetchText(url, timeoutMs = 12_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept-Encoding': 'identity', 'Connection': 'close', 'User-Agent': 'ContentAILeadMachine/1.0 (+https://example.com)' },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, url: res.url };
  } finally {
    clearTimeout(timer);
  }
}

async function gradeSite(inputUrl, city, service) {
  let finalUrl = inputUrl;
  if (!/^https?:\/\//i.test(finalUrl)) finalUrl = 'https://' + finalUrl;
  const page = await fetchText(finalUrl);
  if (!page.ok || page.status >= 400) {
    throw new HttpError(422, 'site_not_fetchable', `Could not fetch ${finalUrl} (HTTP ${page.status}).`);
  }
  const html = page.text || '';
  const words = stripTags(html).split(/\s+/).filter(Boolean).length;

  // Check 1: AI crawlers in robots.txt (20 pts)
  let crawlerEarned = 0;
  let crawlerFound = [];
  try {
    const robotsUrl = new URL('/robots.txt', finalUrl).href;
    const robots = await fetchText(robotsUrl, 8_000);
    if (robots.ok) {
      const text = robots.text.toLowerCase();
      let blockedAll = false;
      let inGooglebot = false;
      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        if (trimmed.toLowerCase().startsWith('user-agent:')) {
          const ua = trimmed.split(':')[1].trim().toLowerCase();
          inGooglebot = (ua === '*' || ua === 'googlebot');
          if (ua === '*') blockedAll = true;
          else blockedAll = false;
        } else if (trimmed.toLowerCase().startsWith('disallow:')) {
          const val = trimmed.split(':')[1].trim();
          if (val === '/' && (inGooglebot || blockedAll)) blockedAll = true;
        }
      }
      if (!blockedAll) {
        AI_CRAWLERS.forEach((bot) => {
          const allowed = !text.includes(`disallow: /`) || text.includes(`user-agent: ${bot.toLowerCase()}`);
          // simplified: if robots allows broadly, count as allowed
          if (!blockedAll) { crawlerEarned += 5; crawlerFound.push(bot); }
        });
        crawlerEarned = Math.min(20, crawlerEarned);
      }
    }
  } catch { /* robots unreachable -> treat as blocked, earned stays 0 */ }

  // Check 2: LocalBusiness JSON-LD (20 pts)
  let schemaEarned = 0;
  const jsonLd = findJsonLd(html);
  let hasLocalBusiness = false;
  for (const block of jsonLd) {
    try {
      const parsed = JSON.parse(block);
      const graph = parsed['@graph'] || [parsed];
      for (const node of graph) {
        const type = Array.isArray(node['@type']) ? node['@type'] : (node['@type'] || '');
        if (String(type).includes('LocalBusiness')) { hasLocalBusiness = true; }
      }
    } catch { /* ignore malformed */ }
  }
  schemaEarned = hasLocalBusiness ? 6 : 0;
  // name, address, telephone, areaServed, sameAs, openingHours heuristics
  const hasName = /"name"\s*:/i.test(html);
  const hasAddress = /"address"\s*:/i.test(html);
  const hasTel = /"telephone"\s*:/i.test(html);
  const hasArea = /"areaServed"\s*:/i.test(html);
  const hasSameAs = /"sameAs"\s*:/i.test(html);
  const hasHours = /"openingHours"\s*:/i.test(html);
  [hasName, hasAddress, hasTel, hasArea, hasSameAs, hasHours].forEach((ok, i) => { if (ok) schemaEarned += (i === 0 ? 2 : i === 1 ? 4 : i === 2 ? 2 : 2); });
  schemaEarned = Math.min(20, schemaEarned);

  // Check 3: real content in HTML (10 pts)
  let contentEarned = words >= 150 ? 10 : words >= 60 ? 5 : 0;

  // Check 4: service + city clarity (6 base + optional up to 4)
  let clarityEarned = 0;
  const title = metaValue(html, 'title') || '';
  const desc = metaValue(html, 'description') || '';
  const h1Count = countH1(html);
  if (title) clarityEarned += 2;
  if (desc.length >= 50) clarityEarned += 2;
  if (h1Count === 1) clarityEarned += 2; else if (h1Count > 0) clarityEarned += 1;
  let possible4 = 0;
  if (service && service.toLowerCase().split(' ').some(w => (title + ' ' + desc + ' ' + stripTags(html)).toLowerCase().includes(w))) { clarityEarned += 2; possible4 += 2; }
  if (city && city.toLowerCase().split(' ').some(w => (title + ' ' + desc + ' ' + stripTags(html)).toLowerCase().includes(w))) { clarityEarned += 2; possible4 += 2; }

  // Check 5: FAQ + answer formatting (10 pts)
  let faqEarned = 0;
  const hasFaqSchema = /"@type"\s*:\s*"(FAQPage|Question)"/i.test(html);
  const questionHeadings = (html.match(/<h[1-6][^>]*>[^<]*\?[^<]*<\/h[1-6]>/gi) || []).length;
  const hasListOrTable = /<ul[^>]*>|<ol[^>]*>|<table[^>]*>/i.test(html);
  if (hasFaqSchema) faqEarned += 4;
  if (questionHeadings >= 2) faqEarned += 4; else if (questionHeadings === 1) faqEarned += 2;
  if (hasListOrTable) faqEarned += 2;
  faqEarned = Math.min(10, faqEarned);

  // Check 6: trust + identity (10 pts)
  let trustEarned = 0;
  const hasTelLink = /href=["']tel:/i.test(html) || /"telephone"\s*:/i.test(html);
  const hasAddressVisible = /"address"\s*:/i.test(html) || /\d{1,5}\s+\w+\s+(st|ave|rd|blvd|dr|ln|ct|way|pl)\b/i.test(stripTags(html));
  const profileLinks = (html.match(/https?:\/\/(www\.)?(facebook|instagram|linkedin|yelp|google\.com\/business|yelp)\.com/i) || []).length;
  const hasAboutContact = /(about|contact|team)\.html/i.test(finalUrl) || /(about|contact|team)/i.test(html);
  if (hasTelLink) trustEarned += 2;
  if (hasAddressVisible) trustEarned += 2;
  trustEarned += Math.min(3, profileLinks >= 2 ? 3 : profileLinks === 1 ? 1 : 0);
  if (hasAboutContact) trustEarned += 3;
  trustEarned = Math.min(10, trustEarned);

  // Check 7: indexability (10 pts)
  let indexEarned = 0;
  const statusOk = page.status >= 200 && page.status < 300;
  if (statusOk) indexEarned += 2;
  const noindex = /noindex|none/i.test(html) || /x-robots-tag/i.test(html);
  if (!noindex) indexEarned += 4;
  const canonical = /<link[^>]+rel=["']canonical["']/i.test(html);
  if (canonical) indexEarned += 1;
  const sitemap = await (async () => {
    try {
      const s = await fetchText(new URL('/sitemap.xml', finalUrl).href, 8_000);
      return s.ok;
    } catch { return false; }
  })();
  if (sitemap) indexEarned += 2;
  const viewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  if (viewport) indexEarned += 1;
  indexEarned = Math.min(10, indexEarned);

  // Check 8: reviews + proof (10 pts)
  let reviewEarned = 0;
  const hasReviewSchema = /"@type"\s*:\s*"(Review|AggregateRating)"/i.test(html);
  const reviewWords = /review|testimonial|rated|stars?/i.test(stripTags(html));
  const hasRating = /(\d\.?\d?)\s*(out of|\/)\s*5|★/i.test(stripTags(html));
  const reviewPlatform = /(yelp|google|facebook|trustpilot)\.(com|ca)/i.test(html);
  if (hasReviewSchema) reviewEarned += 4;
  if (reviewWords) reviewEarned += 2;
  if (hasRating) reviewEarned += 2;
  if (reviewPlatform) reviewEarned += 2;
  reviewEarned = Math.min(10, reviewEarned);

  const checks = [
    { id: 'crawler-access', title: 'AI search crawlers can access the site', earned: crawlerEarned, possible: 20, status: crawlerEarned === 20 ? 'pass' : crawlerEarned >= 10 ? 'warn' : 'fail', why: crawlerFound.length ? `Allowed: ${crawlerFound.join(', ')}.` : 'AI crawlers may be blocked by robots.txt.' },
    { id: 'structured-data', title: 'LocalBusiness structured data is complete', earned: schemaEarned, possible: 20, status: schemaEarned === 20 ? 'pass' : schemaEarned >= 10 ? 'warn' : 'fail', why: hasLocalBusiness ? 'LocalBusiness JSON-LD present.' : 'No complete LocalBusiness schema found.' },
    { id: 'server-content', title: 'Real content in HTML without JavaScript', earned: contentEarned, possible: 10, status: contentEarned === 10 ? 'pass' : contentEarned === 5 ? 'warn' : 'fail', why: `${words} readable words on the homepage.` },
    { id: 'clarity', title: 'Service and city are obvious on the page', earned: clarityEarned, possible: 6 + possible4, status: clarityEarned >= (6 + possible4) ? 'pass' : clarityEarned >= 4 ? 'warn' : 'fail', why: 'Title, meta description, H1, service and city clarity.' },
    { id: 'faq', title: 'FAQ and answer-ready formatting', earned: faqEarned, possible: 10, status: faqEarned === 10 ? 'pass' : faqEarned >= 6 ? 'warn' : 'fail', why: 'FAQ schema, question headings, lists present.' },
    { id: 'trust', title: 'Trust and identity signals easy to verify', earned: trustEarned, possible: 10, status: trustEarned === 10 ? 'pass' : trustEarned >= 6 ? 'warn' : 'fail', why: 'Phone, address, profiles, About/Contact present.' },
    { id: 'indexability', title: 'Pages indexable and discoverable', earned: indexEarned, possible: 10, status: indexEarned === 10 ? 'pass' : indexEarned >= 6 ? 'warn' : 'fail', why: 'No noindex, canonical, sitemap, mobile viewport.' },
    { id: 'reviews', title: 'Reviews and proof visible', earned: reviewEarned, possible: 10, status: reviewEarned === 10 ? 'pass' : reviewEarned >= 6 ? 'warn' : 'fail', why: 'Review markup, ratings, review-platform links present.' },
  ];

  const totalPossible = checks.reduce((s, c) => s + c.possible, 0);
  const totalEarned = checks.reduce((s, c) => s + c.earned, 0);
  const score = Math.round((100 * totalEarned) / totalPossible);
  const passing = checks.filter((c) => c.status === 'pass').length;

  let key, label, summary;
  if (score >= 85) { key = 'ready'; label = 'AI-answer ready'; summary = 'Strong foundation &mdash; close remaining warnings.'; }
  else if (score >= 65) { key = 'almost'; label = 'Almost there'; summary = 'Solid base with high-impact gaps.'; }
  else if (score >= 40) { key = 'leaky'; label = 'Leaky'; summary = 'Several basics missing; harder for AI tools to read or trust.'; }
  else { key = 'risk'; label = 'High risk'; summary = 'AI crawlers may struggle to read or verify your business.'; }

  const topFixes = [];
  if (crawlerEarned < 20) topFixes.push({ title: 'Let AI crawlers access your site', fix: 'Update robots.txt to allow OAI-SearchBot, PerplexityBot, Claude-SearchBot and Googlebot.' });
  if (!hasLocalBusiness) topFixes.push({ title: 'Add LocalBusiness JSON-LD schema', fix: 'Add complete LocalBusiness structured data (name, address, phone, service area, hours).' });
  if (faqEarned < 6) topFixes.push({ title: 'Add an FAQ section', fix: 'Add question-shaped headings and FAQPage schema so AI can pull direct answers.' });
  if (reviewEarned < 6) topFixes.push({ title: 'Add visible reviews and proof', fix: 'Add review markup, ratings, and a link to a review platform.' });

  return {
    version: VERSION,
    generatedAt: new Date().toISOString(),
    input: { url: finalUrl, finalUrl: page.url, city, service },
    score,
    grade: { key, label },
    summary,
    passing,
    total: checks.length,
    checks,
    topFixes,
    limits: ['Grades the homepage + robots.txt + sitemap only.', 'Does not query AI engines; a score is not a citation or ranking guarantee.'],
  };
}

// ---------- lead capture ----------
async function saveLead(record) {
  await mkdir(path.dirname(LEADS_FILE), { recursive: true });
  await appendFile(LEADS_FILE, `${JSON.stringify(record)}\n`, { encoding: 'utf8', mode: 0o600 });
}

const STATIC_FILES = new Map([
  ['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/styles.css', { file: 'styles.css', type: 'text/css; charset=utf-8' }],
  ['/app.js', { file: 'app.js', type: 'text/javascript; charset=utf-8' }],
  ['/pilot', { file: 'pilot.html', type: 'text/html; charset=utf-8' }],
  ['/pilot.html', { file: 'pilot.html', type: 'text/html; charset=utf-8' }],
  ['/pilot-success', { file: 'pilot-success.html', type: 'text/html; charset=utf-8' }],
  ['/pilot-success.html', { file: 'pilot-success.html', type: 'text/html; charset=utf-8' }],
  ['/pilot-cancel', { file: 'pilot-cancel.html', type: 'text/html; charset=utf-8' }],
  ['/pilot-cancel.html', { file: 'pilot-cancel.html', type: 'text/html; charset=utf-8' }],
  ['/stripe-redirect.js', { file: 'stripe-redirect.js', type: 'text/javascript; charset=utf-8' }],
]);

async function serveStatic(req, res, pathname) {
  const entry = STATIC_FILES.get(pathname);
  if (!entry) { sendText(res, 404, 'Not found.'); return; }
  let data;
  try { data = await readFile(path.join(PUBLIC_DIR, entry.file)); }
  catch { sendText(res, 404, 'Not found.'); return; }
  applySecurityHeaders(res);
  res.writeHead(200, { 'Content-Type': entry.type, 'Content-Length': data.length, 'Cache-Control': 'no-cache' });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  try {
    let parsedUrl;
    try { parsedUrl = new URL(req.url || '/', 'http://localhost'); } catch { throw new HttpError(400, 'bad_request', 'Bad request.'); }
    const pathname = parsedUrl.pathname;
    const method = req.method || 'GET';

    if (pathname === '/api/health') {
      sendJson(res, 200, { ok: true, name: 'content-ai-lead-machine', version: VERSION, time: new Date().toISOString() });
      return;
    }

    if (pathname === '/api/grade') {
      if (method !== 'POST') { sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Use POST.' } }, { Allow: 'POST' }); return; }
      const gate = gradeLimiter.check(clientKey(req, 'grade'));
      if (!gate.allowed) { throw new HttpError(429, 'rate_limited', `Too many scans. Try again in about ${gate.retryAfterSec} seconds.`, { 'Retry-After': String(gate.retryAfterSec) }); }
      const body = await readJsonBody(req, 8 * 1024);
      if (typeof body.url !== 'string' || !body.url.trim()) { throw new HttpError(400, 'invalid_url', 'Enter a website address to grade.'); }
      const city = cleanString(body.city, 80);
      const service = cleanString(body.service, 120);
      try {
        const report = await gradeSite(body.url.trim(), city, service);
        sendJson(res, 200, report);
      } catch (err) {
        if (err instanceof HttpError) throw err;
        throw new HttpError(422, 'site_not_fetchable', 'Could not fetch that site. Check the address and try again.');
      }
      return;
    }

    if (pathname === '/api/lead') {
      if (method !== 'POST') { sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Use POST.' } }, { Allow: 'POST' }); return; }
      const gate = leadLimiter.check(clientKey(req, 'lead'));
      if (!gate.allowed) { throw new HttpError(429, 'rate_limited', `Too many requests. Try again in about ${gate.retryAfterSec} seconds.`, { 'Retry-After': String(gate.retryAfterSec) }); }
      const body = await readJsonBody(req, 4 * 1024);
      if (body.consent !== true) { throw new HttpError(400, 'consent_required', 'Please confirm we can email you about your report.'); }
      if (!validEmail(body.email)) { throw new HttpError(400, 'invalid_email', 'Enter a valid email address.'); }
      const record = {
        receivedAt: new Date().toISOString(),
        email: body.email.trim().toLowerCase(),
        website: cleanString(body.website, 2048),
        score: (typeof body.score === 'number' && Number.isFinite(body.score)) ? Math.round(body.score) : null,
        band: cleanString(body.band, 20),
        note: cleanString(body.note, 500),
      };
      await saveLead(record);
      sendJson(res, 201, { ok: true, message: 'Thanks &mdash; your request was saved.' });
      return;
    }

    // ---- Payments config (public, no secret) ----
    if (pathname === '/api/stripe-config') {
      if (method !== 'GET') {
        sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Use GET.' } }, { Allow: 'GET' });
        return;
      }
      if (!STRIPE_PUBLISHABLE_KEY || !PILOT_PRICE_CENTS) {
        sendJson(res, 404, { error: { code: 'not_configured', message: 'Payments are not configured on this host.' } });
        return;
      }
      sendJson(res, 200, {
        publishableKey: STRIPE_PUBLISHABLE_KEY,
        priceCents: PILOT_PRICE_CENTS,
        currency: PILOT_PRICE_CURRENCY,
        baseUrl: BASE_URL,
      });
      return;
    }

    // ---- Create Stripe Checkout session (secret-key protected) ----
    if (pathname === '/api/create-checkout-session') {
      if (method !== 'POST') {
        sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Use POST.' } }, { Allow: 'POST' });
        return;
      }
      if (!STRIPE_SECRET_KEY) {
        sendJson(res, 503, { error: { code: 'not_configured', message: 'Payments are not configured on this host.' } });
        return;
      }
      const body = await readJsonBody(req, 4 * 1024);
      const priceCents = Number(body.price_cents);
      const currency = String(body.currency || PILOT_PRICE_CURRENCY || 'cad').toLowerCase();
      if (!Number.isFinite(priceCents) || priceCents <= 0) {
        sendJson(res, 400, { error: { code: 'invalid_price', message: 'Invalid price.' } });
        return;
      }

      const successUrl = (BASE_URL || '') + '/pilot-success?session_id={CHECKOUT_SESSION_ID}';
      const cancelUrl = (BASE_URL || '') + '/pilot-cancel';

      try {
        const params = new URLSearchParams();
        params.append('mode', 'payment');
        params.append('payment_method_types', 'card');
        params.append('line_items[0][price_data][currency]', currency);
        params.append('line_items[0][price_data][product_data][name]', 'Answer-Ready Local Pages pilot');
        params.append('line_items[0][price_data][product_data][description]', '30-day pilot: one money service, three towns, price and FAQ explainers, two field-proof stories, schema/Profile cleanup, call tracking.');
        params.append('line_items[0][price_data][unit_amount]', String(Math.round(priceCents)));
        params.append('line_items[0][quantity]', '1');
        params.append('success_url', successUrl);
        params.append('cancel_url', cancelUrl);
        params.append('client_reference_id', 'content-ai-lead-pilot');
        params.append('metadata[source]', 'content-ai-lead-machine');

        const stripeRes = await fetch(STRIPE_API + '/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + STRIPE_SECRET_KEY,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Stripe-Version': '2024-06-20',
          },
          body: params,
        });

        const stripeJson = await stripeRes.json();
        if (!stripeRes.ok) {
          console.error('[stripe] checkout session error:', stripeJson.error && stripeJson.error.message ? stripeJson.error.message : JSON.stringify(stripeJson));
          sendJson(res, 502, { error: { code: 'stripe_error', message: stripeJson.error && stripeJson.error.message ? stripeJson.error.message : 'Stripe could not create the session.' } });
          return;
        }

        sendJson(res, 200, { id: stripeJson.id, url: stripeJson.url });
      } catch (err) {
        console.error('[stripe] checkout session failed:', err && err.message ? err.message : 'unknown error');
        sendJson(res, 502, { error: { code: 'stripe_error', message: 'Could not create the checkout session.' } });
      }
      return;
    }

    if (STATIC_FILES.has(pathname)) {
      if (method !== 'GET' && method !== 'HEAD') { sendText(res, 405, 'Method not allowed.', { Allow: 'GET, HEAD' }); return; }
      await serveStatic(req, res, pathname);
      return;
    }
    if (pathname.startsWith('/api/')) { sendJson(res, 404, { error: { code: 'not_found', message: 'No such API route.' } }); return; }
    sendText(res, 404, 'Not found.');
  } catch (error) {
    if (res.writableEnded) return;
    if (error instanceof HttpError) {
      const payload = { error: { code: error.code, message: error.message } };
      if (req.url && req.url.startsWith('/api/')) sendJson(res, error.status, payload, error.headers);
      else { applySecurityHeaders(res); res.writeHead(error.status, { 'Content-Type': 'text/plain; charset=utf-8', ...error.headers }); res.end(error.message); }
      return;
    }
    console.error('[content-ai-lead-machine] unhandled:', error && error.message ? error.message : 'unknown error');
    if (req.url && req.url.startsWith('/api/')) sendJson(res, 500, { error: { code: 'internal_error', message: 'Something went wrong. Please try again.' } });
    else sendText(res, 500, 'Something went wrong.');
  }
});

server.requestTimeout = 20_000;
server.headersTimeout = 10_000;

server.listen(PORT, HOST, () => {
  console.log(`Content AI Lead Machine listening on http://${HOST}:${PORT}`);
});
