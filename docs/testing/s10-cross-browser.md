# S10 tablet and cross-browser e2e

Status: tablet verified; Firefox and WebKit configured but **could not launch** on the development host.

- `tablet` project (Chromium, 768 x 1024, touch) is always on. `e2e/tablet-journey.spec.ts` walks the whole journey and checks no horizontal overflow, the two-column discovery grid, the compact "Step n of 7" header, route summary, navigation panel, done, and axe (serious and critical) at that width.
- `firefox` and `webkit` projects are opt-in: `npm run test:e2e:cross` (sets `MALLWISP_BROWSERS=cross`). They are **Playwright's own builds, not real Safari and not real devices**; a pass would not prove behaviour on an iPhone or iPad.
- Existing project-name checks were reviewed: phone-only sheet and tap-target tests (`mobile` only) and the 901 px header test stay skipped on tablet on purpose; touch tests run on tablet because it has touch.

## Counts (default run, `npm run test:e2e`, Node 24.22.1)

| Project | Passed | Skipped | Failed |
|---|---|---|---|
| mobile | 168 | 23 | 0 |
| desktop | 166 | 25 | 0 |
| tablet | 167 | 24 | 0 |

(Skips are the explicit-run screenshot/perf specs and project-specific tests.)

## Firefox and WebKit

Host: Amazon Linux 2023 (glibc 2.34), no apt, package repos blocked. Both browsers fail at launch (missing GTK3 and NSS versions for Firefox; GStreamer set and a newer glibc for WebKit). Details: `.agents/s10-logs/cross-launch.txt`. `npm run test:e2e:cross` here: 340 failed (all "browserType.launch: Host system is missing dependencies"), 42 skipped, 0 passed. No Firefox or WebKit result exists. Run it on a machine with `npx playwright install --with-deps firefox webkit`.
