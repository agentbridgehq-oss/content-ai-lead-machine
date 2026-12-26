# Skills Library — Reusable Playbooks

## SOP-01: Static lead machine on GitHub Pages ($0)
1. Build plain HTML/CSS/JS in public/, copy to repo root (Pages serves root).
2. Payments via Stripe Payment Link URL in a data attribute — no backend, no keys in code. Button hidden until link set.
3. Lead capture: Formspree endpoint data attribute, else mailto fallback with prefilled subject/body.
4. Verify EVERY id the JS reads exists in HTML (missing inputs = silent zero scores).
5. CSP meta must allow what markup uses: external src only for scripts; inline styles need 'unsafe-inline'.
6. Load app.js exactly once. Grep script tags before deploy.
7. After push, poll live URL until new markup appears; test in a FRESH browser tab (0 console errors) + one real interaction (not just load).

## SOP-02: HyperFrames promo render (Windows)
1. CLI: node <hyperframes skill>/scripts/plugin-cli.mjs init <dir> --skip-skills --skill=hyperframes
2. FFmpeg required: set HYPERFRAMES_FFMPEG_PATH / HYPERFRAMES_FFPROBE_PATH to winget Gyan.FFmpeg bin.
3. Composition contract: clips need class=clip + data-start + data-duration; animate children, never display on .clip; register window.__timelines[id]; no Date.now/network in composition logic.
4. Gate: `check --json` must be ok:true 0 errors before render. Render output ~1MB/12s at 1080p.
