# Repo audit — 2026-12-25

READ-ONLY audit. No files edited, no commits/pushes/fetches/installs. `git ls-remote` only (does not update local refs).
Local remote-tracking refs may be stale — where noted, ahead/behind vs the *live* remote is marked undeterminable without a fetch.

## Summary

- Local git repos checked: **11** (7 under `C:\Users\hunte\github-clones\`, 3 under `...\Default Project\`, 1 content-ai-lead-machine)
  - Note: 6 of the github-clones entries are **worktrees of one shared repo** (`meridian` + `meridian-audit`, `meridian-autonomy`, `meridian-cards`, `meridian-launch`, `meridian-studio` per `git worktree list`). `meridian-latest` is a separate clone (own `.git`).
- Clean: **3** — `meridian-latest`, `giantbite-work`, `content-ai-lead-machine`
- Dirty: **8** — `meridian` (21), `meridian-audit` (24), `meridian-autonomy` (3), `meridian-cards` (2), `meridian-launch` (45), `meridian-studio` (3), `lead-machine` (2), `market-gap-tools` (1)
- Unreachable origin: **0** — every repo has an `origin` and `git ls-remote origin HEAD` succeeded.
- Detached HEAD: **4** — `meridian-audit`, `meridian-cards`, `meridian-launch`, `meridian-studio`
- `node --check` failures on top-level entry files: **0** (all checked files passed; node v24.22.3)
- GitHub org `agentbridgehq-oss`: **28 repos** accessible via the stored credential (`/user/repos` affiliation list; `/orgs/agentbridgehq-oss/repos` returned 404 for this credential — see GitHub section). Pages enabled on **9**, disabled (404) on **19**.

### Top breaks (most serious first)

1. **`C:\Users\hunte\github-clones\meridian` — diverged/unpushed master + stale remote refs.** Branch `master` @ `25f1752` is **not a branch tip on the server** (live `origin/HEAD`/`main` = `7072aba`). 21 dirty files including `server.mjs`, `package.json`, `lib/pricing.mjs`, tests. Local remote-tracking refs are stale/misleading: local `origin/master` = `efa464d` (no `master` branch exists on the server any more), local `origin/main` = `bdfb589` (live is `7072aba`). Stale-ref counts (197/0 vs `origin/master`; 41/321 vs `origin/main`) are therefore **not** the live ahead/behind — live ahead/behind undeterminable without a fetch. This clone cannot be trusted as deployable truth until reconciled with `main` @ `7072aba`.
2. **`C:\Users\hunte\github-clones\meridian-launch` — detached HEAD + 45 uncommitted files.** Detached @ `1d2c637` (detached from `64d88b9`; `1d2c637` is **not a remote branch tip**). All 45 dirty files are modified `public/*.html`. Work here is at risk of being lost/stranded.
3. **`C:\Users\hunte\github-clones\meridian-audit` — detached HEAD + 24 dirty files.** Detached @ `dbd7ac5` (**not a remote branch tip**). Dirty files include `server.mjs`, `package.json`, `lib/pricing.mjs`, `.github/workflows/ci.yml`, `netlify.toml`, `railway.toml`, `public/index.html`, plus 3 untracked.
4. **`C:\Users\hunte\github-clones\meridian-cards` — detached HEAD @ same `dbd7ac5`, 2 dirty** (`site/src/routeTree.gen.ts` modified, untracked `shots/`); and **`meridian-studio` — detached HEAD @ `bdfb589`, 3 untracked web-studio paths** (`bdfb589` *is* a remote tip — `release/meridian-4-0-heading` — but no local remote-tracking ref for it; detached updates here will not track any branch).
5. **`C:\Users\hunte\github-clones\meridian-autonomy` — tracked `node_modules` symlink deleted in worktree.** `node_modules` is tracked as a symlink (mode `120000`, added in `2c06829`); status shows `D node_modules` plus modified `lib/agent-brain.mjs`, `lib/web-search.mjs`. Branch tip `180ab35` does match live remote `meridian-autonomy`, so the committed state is safe — but the worktree symlink deletion will break local runs that expect `node_modules` present via that link, and must not be committed blindly.
6. **`...\Default Project\lead-machine` — local fix not pushed while Pages serves `main`.** Modified `index.html` + untracked `netlify.toml`; committed HEAD `37565dd` = live origin. Anything changed locally is **not** what the live Pages/Netlify site serves until committed and pushed.

---

## Local repos

### 1. C:\Users\hunte\github-clones\meridian
- Branch / HEAD: `master` @ `25f1752`
- Status: **dirty — 21 files** (all ` M`): `analyzer/test/product.test.mjs`, `lib/meridian-kb.mjs`, `lib/openai-realtime-config.mjs`, `lib/pricing.mjs`, `lib/voice-minute-markup.mjs`, `package-lock.json`, `package.json`, `server.mjs`, `site/prerender.mjs`, `site/src/components/website-analyzer.tsx`, `tests/agency.test.mjs`, `tests/meridian-kb.test.mjs`, `tests/onboarding-agent.test.mjs`, `tests/ops-ui.test.mjs`, `tests/payg-billing.test.mjs`, `tests/runtime-truth.test.mjs`, `tests/server-openai-webhook-order.test.mjs`, `tests/twilio-routes.test.mjs`, `tests/ui-rule.test.mjs`, `tests/voice-demo-ui.test.mjs`, `tests/voice-minute-markup.test.mjs`
- Origin: `https://github.com/agentbridgehq-oss/meridian.git` — `ls-remote origin HEAD` **reachable** → `7072aba4c1160a064480ac4eebd4ba4a2d743f47 HEAD` (remote `main`)
- Ahead/behind: no upstream set. Vs stale local `origin/master` (`efa464d`): 197 ahead / 0 behind — **misleading, no `master` on server**. Vs stale local `origin/main` (`bdfb589`): 41 / 321 — also not live. Vs live `main` @ `7072aba`: **undeterminable without fetch**; `25f1752` is not a remote tip.
- Breakage checks: `package.json` present; `public/index.html` present (no root `index.html` — expected for this app); top-level `engine.mjs`, `server.mjs` pass `node --check`. Other local branches: `meridian-agency-2-0` behind its remote-tracking ref by 709 (stale ref caveat applies).

### 2. C:\Users\hunte\github-clones\meridian-audit  (worktree of `meridian`)
- Branch / HEAD: **detached HEAD** @ `dbd7ac5` (`## HEAD (no branch)`)
- Status: **dirty — 24 files**: 21 modified (`.env.example`, `.github/workflows/README.md`, `.github/workflows/ci.yml`, `DEPLOY-RUNBOOK.md`, `GO-LIVE.md`, `SECURITY.md`, `docs/SECURITY-REVIEW-2026-11-16.md`, `lib/launch-selftest.mjs`, `lib/openai-webhook-route.mjs`, `lib/pricing.mjs`, `lib/processed-events.mjs`, `lib/usage-billing.mjs`, `netlify.toml`, `package-lock.json`, `package.json`, `public/index.html`, `public/js/setup-wizard.js`, `railway.toml`, `server.mjs`, `site/netlify.toml`, `site/src/routes/index.tsx`) + 3 untracked (`WEBSITE-GO-LIVE-CHECKLIST.md`, `public/images/faq-approval-desk.svg`, `site/public/images/faq-approval-desk.svg`)
- Origin: same `meridian.git` — **reachable** → `7072aba… HEAD`
- Ahead/behind: **undeterminable** (detached, no upstream); `dbd7ac5` is not a remote branch tip.
- Checks: `package.json` + `public/index.html` present; `engine.mjs`, `server.mjs` pass `node --check`.

### 3. C:\Users\hunte\github-clones\meridian-autonomy  (worktree of `meridian`)
- Branch / HEAD: `meridian-autonomy` @ `180ab35`
- Status: **dirty — 3 files**: ` M lib/agent-brain.mjs`, ` M lib/web-search.mjs`, ` D node_modules` (tracked symlink, mode `120000`)
- Origin: same `meridian.git` — **reachable** → `7072aba… HEAD`; live remote branch `meridian-autonomy` = `180ab35` (exact match to local HEAD)
- Ahead/behind: no upstream set and no local `origin/meridian-autonomy` ref, but HEAD SHA equals the live remote tip ⇒ **0 ahead / 0 behind vs live `meridian-autonomy`** (dirty worktree aside).
- Checks: `package.json` + `public/index.html` present; `engine.mjs`, `server.mjs` pass `node --check`.

### 4. C:\Users\hunte\github-clones\meridian-cards  (worktree of `meridian`)
- Branch / HEAD: **detached HEAD** @ `dbd7ac5`
- Status: **dirty — 2 entries**: ` M site/src/routeTree.gen.ts`, `?? shots/`
- Origin: same `meridian.git` — **reachable**
- Ahead/behind: **undeterminable** (detached, no upstream); `dbd7ac5` not a remote tip.
- Checks: `package.json` + `public/index.html` present; `engine.mjs`, `server.mjs` pass `node --check`.

### 5. C:\Users\hunte\github-clones\meridian-latest  (separate clone)
- Branch / HEAD: `main` @ `7072aba`
- Status: **clean — 0 files**
- Origin: same `meridian.git` — **reachable** → `7072aba… HEAD` (exact match)
- Ahead/behind: **0 / 0** vs upstream `origin/main`. This is the only github-clones entry that is clean *and* exactly on the live remote tip.
- Checks: `package.json` + `public/index.html` present; `engine.mjs`, `server.mjs` pass `node --check`.

### 6. C:\Users\hunte\github-clones\meridian-launch  (worktree of `meridian`)
- Branch / HEAD: **detached HEAD** @ `1d2c637` (detached from `64d88b9`)
- Status: **dirty — 45 files**, all modified `public/*.html` (`accessibility`, `agents`, `agents/booking`, `agents/sales`, `agents/voice`, `analytics`, `analyze`, `api`, `build`, `cancel`, `capabilities`, `configure`, `consent`, `contact`, `cookies`, `desk`, `faq`, `free-report`, `index`, `integrations`, `knowledge`, `legal`, `live`, `privacy`, `process`, `process/connect-the-api`, `process/deliver-from-the-kit`, `process/sell-the-outcome`, `proposal`, `refunds`, `resources`, `run`, `services`, `services/front-desk-growth`, `services/front-desk-pro`, `services/missed-call-rescue`, `services/starter`, `terms`, `tools`, `trial`, `voice-studio`, `welcome`, `why-agents`, `why-meridian`, `workflows` — all under `public/`)
- Origin: same `meridian.git` — **reachable**
- Ahead/behind: **undeterminable** (detached, no upstream); `1d2c637` not a remote tip.
- Checks: `package.json` + `public/index.html` present; `engine.mjs`, `server.mjs` pass `node --check`.

### 7. C:\Users\hunte\github-clones\meridian-studio  (worktree of `meridian`)
- Branch / HEAD: **detached HEAD** @ `bdfb589`
- Status: **dirty — 3 untracked**: `lib/web-studio/`, `site/src/lib/web-studio/`, `site/src/web-studio.css`
- Origin: same `meridian.git` — **reachable**; `bdfb589` = live tip of remote branch `release/meridian-4-0-heading` (no matching local remote-tracking ref)
- Ahead/behind: **undeterminable locally** (detached); HEAD equals that remote branch tip ⇒ 0/0 vs `release/meridian-4-0-heading` at audit time.
- Checks: `package.json` + `public/index.html` present; `engine.mjs`, `server.mjs` pass `node --check`.

### 8. C:\Users\hunte\OneDrive\Desktop\Imports\Hurley Documents & repots\Default Project\giantbite-work
- Branch / HEAD: `master` @ `e0e8e19`
- Status: **clean — 0 files**
- Origin: `https://github.com/agentbridgehq-oss/giantbiteai.git` — **reachable** → `e0e8e19… HEAD` (exact match)
- Ahead/behind: **0 / 0** vs upstream `origin/master`
- Checks: `package.json` present; no root/public `index.html`, but `client/index.html` exists (app layout: `client/`, `server/`, `marketing/`, `test/`) — not flagged as breakage. No top-level `.js`/`.mjs` entry files to check (0 checked).

### 9. C:\Users\hunte\OneDrive\Desktop\Imports\Hurley Documents & repots\Default Project\lead-machine
- Branch / HEAD: `main` @ `37565dd`
- Status: **dirty — 2 entries**: ` M index.html`, `?? netlify.toml`
- Origin: `https://github.com/agentbridgehq-oss/lead-leak-calculator.git` — **reachable** → `37565dd… HEAD` (exact match)
- Ahead/behind: **0 / 0** vs upstream (committed state); local edits uncommitted.
- Checks: no `package.json` (static site — expected, not flagged); root `index.html` present; `calc.js`, `calc.test.js` pass `node --check`. Pages is enabled from `main` `/` (see GitHub section), so the dirty `index.html` is **not live**.

### 10. C:\Users\hunte\OneDrive\Desktop\Imports\Hurley Documents & repots\Default Project\market-gap-tools
- Branch / HEAD: `main` @ `924b435`
- Status: **dirty — 1 file**: ` M dental-voice/index.html`
- Origin: `https://github.com/agentbridgehq-oss/market-gap-tools.git` — **reachable** → `924b435… HEAD` (exact match)
- Ahead/behind: **0 / 0** vs upstream (committed state); 1 local edit uncommitted.
- Checks: no `package.json` (static — expected); root `index.html` present; no top-level `.js`/`.mjs` (0 checked). Note: this repo also contains `dental-voice/`, `dump-trailer/`, `eu-ai-act/` sub-sites, which exist as separate Pages repos (`tools-dental-voice` etc.) as well.

### 11. C:\Users\hunte\Downloads\My avatar welcome video_files\content-ai-lead-machine
- Branch / HEAD: `main` @ `6a0baba`
- Status: **clean — 0 files** (confirms known live+fixed state)
- Origin: `https://github.com/agentbridgehq-oss/content-ai-lead-machine.git` — **reachable** → `6a0baba… HEAD` (exact match)
- Ahead/behind: **0 / 0** vs upstream `origin/main`
- Checks: no `package.json`; root `index.html` + `public/index.html` present; `app.js`, `server.mjs`, `stripe-redirect.js` all pass `node --check`.

### Default Project subdirectories that are NOT git repos (excluded from counts above)
`.agents`, `ai-answer-ready` (has `package.json`), `contextmiser` (has `package.json`), `growth-machine`, `ready-for-ken`, `upkeep` (has `package.json` + `index.html`), `web-studio` — no `.git` at the subdir level and no parent repo (`git rev-parse` fails upward). Observation only: these have no version control; nothing was audited inside them beyond this check. No deeper nested `.git` found under Default Project (searched to depth 4, excluding `node_modules`) or under github-clones.

---

## GitHub — agentbridgehq-oss

Method: credential obtained in-memory via `git credential fill` for `github.com` (never printed; cleared after use). `GET /orgs/agentbridgehq-oss/repos` returned **404** for this credential, so the repo list was taken from `GET /user/repos?affiliation=owner,collaborator,organization_member` (28 repos, all owner `agentbridgehq-oss`) cross-checked against `GET /users/agentbridgehq-oss/repos` (16 public). Pages checked per repo via `GET /repos/agentbridgehq-oss/{repo}/pages` (404 = disabled). `pushed_at` values are UTC as returned by the API (note `content-ai-lead-machine` shows `2026-12-26T01:39:04Z` = 2026-12-25 US local evening).

| Repo | Visibility | pushed_at (UTC) | Default branch | Pages |
|---|---|---|---|---|
| agentbridge-final | private | 2026-11-09T15:19:22Z | master | **disabled** |
| agentbridgehq-oss | public | 2026-10-12T08:35:30Z | main | **disabled** |
| agentbridgehq-oss.github.io | public | 2026-12-06T19:04:22Z | main | **enabled** — https://agentbridgehq-oss.github.io/ (main, /) |
| autonomous-platform | private | 2026-09-05T10:57:40Z | master | **disabled** |
| cannabis-pricing | private | 2026-12-08T01:32:03Z | main | **disabled** |
| ClaudeCraft | private | 2026-10-25T22:19:19Z | main | **disabled** |
| content-ai-lead-machine | public | 2026-12-26T01:39:04Z | main | **enabled** — https://agentbridgehq-oss.github.io/content-ai-lead-machine/ (main, /) |
| daily-open-source-rankings | public | 2026-12-24T21:03:09Z | main | **enabled** — https://agentbridgehq-oss.github.io/daily-open-source-rankings/ (main, /) |
| giantbiteai | public | 2026-12-16T21:43:51Z | master | **disabled** |
| growth-engine | public | 2026-10-17T06:45:17Z | main | **disabled** |
| hire-native-course | private | 2026-10-12T21:26:50Z | main | **disabled** |
| hirenative | private | 2026-12-16T22:04:28Z | main | **disabled** |
| lead-leak-calculator | public | 2026-11-30T03:04:47Z | main | **enabled** — https://agentbridgehq-oss.github.io/lead-leak-calculator/ (main, /) |
| market-gap-tools | public | 2026-12-01T01:59:10Z | main | **enabled** — https://agentbridgehq-oss.github.io/market-gap-tools/ (main, /) |
| meridian | private | 2026-12-25T00:20:19Z | main | **disabled** |
| OmniRoute | public | 2026-08-10T02:05:07Z | release/v3.8.50 | **disabled** |
| operator-growth-engine | private | 2026-10-15T22:26:31Z | main | **disabled** |
| operator-suite-monitor | private | 2026-12-05T19:07:01Z | main | **disabled** |
| orbit-vault | private | 2026-09-21T21:16:35Z | main | **disabled** |
| Saberclaw | private | 2026-10-25T22:19:23Z | main | **disabled** |
| skills-introduction-to-github | public | 2026-12-24T07:26:57Z | main | **disabled** |
| somnei-studio | public | 2026-09-27T00:28:09Z | main | **disabled** |
| the-operator-suite | private | 2026-12-16T22:06:07Z | main | **disabled** |
| The-Operator-Suite-Website | public | 2026-08-29T01:15:12Z | main | **disabled** |
| tools-dental-voice | public | 2026-12-09T07:32:13Z | main | **enabled** — https://agentbridgehq-oss.github.io/tools-dental-voice/ (main, /) |
| tools-dump-trailer | public | 2026-12-09T07:31:49Z | main | **enabled** — https://agentbridgehq-oss.github.io/tools-dump-trailer/ (main, /) |
| tools-eu-ai-act | public | 2026-12-09T07:31:57Z | main | **enabled** — https://agentbridgehq-oss.github.io/tools-eu-ai-act/ (main, /) |
| tools-landing-page | public | 2026-12-09T07:31:45Z | main | **enabled** — https://agentbridgehq-oss.github.io/tools-landing-page/ (main, /) |

Caveats:
- Pages "disabled" on private repos may reflect plan/API restrictions rather than intent; `meridian` (private, deployed presumably via Netlify/Railway) and app repos (`giantbiteai`, `autonomous-platform`) are not necessarily supposed to use Pages. Flagging as factual state, not automatically a break.
- Worth a look by intent: `The-Operator-Suite-Website` (public, name implies a website, Pages disabled, last push 2026-08-29), `skills-introduction-to-github` (public, pushed 2026-12-24, Pages disabled), `somnei-studio` (public, Pages disabled).
- No local clones were found for 21 of the 28 GitHub repos (only `meridian`, `giantbiteai`, `lead-leak-calculator`, `market-gap-tools`, `content-ai-lead-machine` have local counterparts above).

## Method notes

- Repo discovery: direct-subdirectory `.git` check + `git rev-parse --show-toplevel` per candidate, plus `.git` dir search to depth 4 (excluding `node_modules`).
- `git ls-remote` was run with a 20s timeout and `GIT_TERMINAL_PROMPT=0`; all 11 succeeded (identical `origin/HEAD` SHA `7072aba…` for all seven github-clones entries, as expected for one repo + worktrees).
- Ahead/behind used `git rev-list --left-right --count HEAD...@{u}`, falling back to `HEAD...origin/<branch>`; where neither exists, marked undeterminable and cross-checked HEAD SHA against `ls-remote --heads` tips. No `fetch` was run (read-only), so stale remote-tracking refs (§1) cannot be refreshed within this audit's rules.
- `node --check` limited to top-level `*.js`/`*.mjs`, max 3 per repo, per instructions.
