# 0001 - Final review of steering, skills and hooks

- **Date:** 29 November 2026
- **Status:** Accepted (owner approved all recommended fixes; Q5 chosen as "Kiro scripts the Bix cutouts, owner reviews")
- **Context:** An expert review of `.kiro/` and `docs/` against `raw_references/` found contradictions, ordering bugs and missing specifications that would make Kiro invent details. This record lists every decision taken.

## Decisions

| ID | Decision |
|---|---|
| C1 | The steering files are the **live source of truth**. `raw_references/project_idea.md` and `raw_references/locked_decisions/` are historical inputs (locked_decisions is a frozen snapshot). Later approved changes go into steering plus a record in `docs/decisions/`. |
| C2 | One or two **public staircases** beside the central atrium on every floor make "stairs" a valid route preference. Corner fire stairs are fire exits, never routed. |
| C3 | Demo prompt: "I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000." |
| C4 | AI extraction returns categories from a fixed taxonomy (`data/.../categories.json`) or `unsupported`; free text only in notes. |
| C5 | App shell, router, journey state machine and persistence move into I-02; Bix cutout pipeline (I-14) moves to sprint S0; welcome screen (I-13) moves to S4. Placeholder sprites are allowed until cutouts are reviewed. |
| C6 | `update-task-checkbox` updates the roadmap when a spec's final "Validate sprint and update roadmap" task completes. Specs list their roadmap IDs in a header. |
| H1 | Map coordinates in metres; walking 1.2 m/s; connector cost table (proposed defaults, tuned in I-04). |
| H2 | Floor layouts authored as a compact layout file; a generator builds nodes, edges (weights from coordinates) and pillars; a validator checks overlaps and walkability. |
| H3 | Checkpoints and instruction text are deterministic and templated. |
| H4 | Location resolution is deterministic first, AI only on a shortlist; match explanations are templated; per-journey AI-call budget. |
| H5 | Env vars `AI_PROVIDER`, `AI_MODEL`, `MALLWISP_GEMINI_API_KEY`, `LOCAL_AI_BASE_URL`; failover own key, then Netlify AI Gateway (`NETLIFY_AI_GATEWAY_KEY/URL`), then scripted demo. Tests always use the scripted provider. |
| H6 | Midnight tokens: `night-base`, `night-line`, `night-text`, `night-text-muted` (proposed, approved with the palette). |
| H7 | Focus ring: `bix-violet` on light surfaces, `primary` on midnight (WCAG 2.2 focus contrast). |
| H8 | Kiro designs the logo (wordmark plus Bix-face brand mark), header, footer and progress indicator in the web-architect phase. |
| H9 | React Router with guarded routes; back, refresh and deep-link behaviour defined; journey restored from localStorage. |
| H10 | Publish own work only; `.gitignore` excludes the Plinth pack, stock and website screenshots, and real-mall data; MIT licence unless the hackathon rules require otherwise (owner to check). Explained in `raw_references/TEMP-publishing-explained.md`. |
| H11 / Q5 | Bix cutouts by a Kiro-written script using an npm background-removal library plus `sharp`; owner reviews every output; Apple logo painted out; no upscaling of sheet crops; baked ground shadow removed. |
| M1 | Performance budgets and browser support matrix in `engineering-practices.md`. |
| M2 | Up to 8 store destinations; same-store items form one stop; route ends at the last store; optional "Guide me to an exit"; resume always confirms location; "Start over" control; text steps list; `en-IN` number formatting. |
| M3-M4 | Rate-limit availability on the Free plan and the function timeout remain to be verified; Node 24 pinned. |
| M5 | Wireframes in `design/wireframes/`, previews in `design/previews/`, outside the app build. |
| M6 | Map and store-category colour tokens (proposed). |
| M7 | Intentionally invalid fixtures live in `data/fixtures/invalid/` and are excluded from the default validator run; dataset tasks always run `validate:data` explicitly. |
| M8 | Hand-off notes: memories are per user; the friend installs the Netlify power and receives the private reference folders. |
| M9 | Spec folder naming `.kiro/specs/s<n>-<slug>/`; roadmap IDs in each spec header; validation and docs tasks required. |
| M10 | `locked_decisions/` marked as a frozen snapshot; counts corrected. |
| M11 | Netlify build gate: `npm run ci:build` (typecheck, lint, unit tests, data validation, build). |

## Consequences

Steering, skills, the hook, the roadmap and the overview were updated in the same change. Items still open: palette approval, mall blueprint approval, local AI model choice, Netlify timeout, credit quota and rate-limit availability, hackathon publishing rules.
