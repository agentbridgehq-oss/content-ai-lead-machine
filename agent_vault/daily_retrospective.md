# Daily Retrospective

## 2026-12-25
- Worked: live browser QA caught 3 real bugs (missing inputs, CSP, missing script) that syntax checks missed. Fresh-tab console check = ground truth.
- Friction: self-inflicted apostrophe syntax error pushed once (caught seconds later by node --check, fixed, re-verified). Rule promoted: ALWAYS run node --check AND gate push on its exit code in the same command; never chain with `;` after a check.
- Friction: browser cache served stale app.js after deploy — reload with ignoreCache before judging a fix.
- Rule added to skills_library: SOP-01 steps 4-7.
