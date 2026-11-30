# 0010 - Split roadmap task I-02 into sub-entries I-02a, I-02b, I-02c

- **Date:** 30 November 2026
- **Status:** Accepted (owner)
- **Approved by:** the owner, in the S0a requirements update (the split) and at the S0a design approval (decision D11, this record's content).

## Context and problem

Roadmap task I-02 ("Project scaffold, repository and app shell") bundles repository setup, lint, typecheck and test tooling, design tokens, self-hosted fonts, shared UI components, the app shell, React Router, the journey state machine and persistence. One native Kiro spec for all of it would be too large to review, approve and verify as one deliverable, and nothing in it could be demonstrated until the whole sprint was finished.

## Options considered

1. **Keep I-02 as one sprint and one spec.** No roadmap change, but a very large spec, a long gap before anything is verified, and a quality gate (`ci:build`) that arrives only at the end.
2. **Split I-02 into lettered sub-entries I-02a, I-02b and I-02c under the unchanged parent I-02.** Each sub-entry is one sprint with its own spec. The parent ID is kept.
3. **Renumber the roadmap with new top-level IDs.** Clean-looking, but task IDs are stable labels and are never renumbered (`project-planning.md` section 7), and other tasks and documents refer to I-02.

## Decision

Option 2.

| Sub-entry | Sprint | Spec folder | Content | Depends on |
|---|---|---|---|---|
| I-02a | S0a | `s0a-scaffold-tooling` | Repository files, Vite + React + TypeScript placeholder app, lint, typecheck, Vitest and Playwright, scripts and stubs, `netlify.toml`, `.env.example`, setup documentation | I-01 |
| I-02b | S0b | `s0b-tokens-shell` | Design tokens, self-hosted fonts, shared UI components, app shell | I-02a |
| I-02c | S0c | `s0c-router-journey` | React Router, route guards, journey state machine, Zustand persistence, Start over dialog | I-02b |

Rules that go with the split:

- The `Roadmap:` header of each spec lists only its own sub-ID (S0a lists `I-02a`), so the `update-task-checkbox` hook can never tick the parent I-02.
- The parent I-02 keeps its ID and is ticked **by hand**, only after I-02a, I-02b and I-02c are all ticked. The final tasks of the S0c spec must include a manual reminder to do this.
- I-14 (Bix cutout pipeline) stays a separate task with its own sprint. It is not part of I-02.
- Tasks that depend on I-02 (I-03, I-06, I-13, I-14) keep their dependency on the parent and wait until it is ticked.

## Reasoning and trade-offs

- Each sub-entry is a coherent, independently testable deliverable, which matches the sprint rule in `project-planning.md` section 4. The quality gate (`ci:build`, Node 24 pin, Netlify configuration) exists after S0a, so every later sprint starts from a working gate.
- The visual work (S0b) and the routing and state work (S0c) are reviewed separately from the tooling work, so a tooling problem is not mixed with a design-fidelity problem.
- Cost: one manual step (ticking the parent) that no hook performs, and a reminder the S0c spec must carry. Keeping the parent ID unchanged was chosen over renumbering to avoid broken references; the price is that the roadmap shows a parent entry and three child entries.
- Stub scripts that print "not implemented yet" and exit 0 are accepted in S0a so `ci:build` can pass before the dataset exists. This is a consequence of the split's ordering, not of the split itself, and is handled by a separate requirement: I-03 must replace the `validate:data` stub with the real validator.

## Consequences

- `docs/roadmap.md` shows I-02a, I-02b and I-02c as sub-entries of I-02, with a sprint table listing S0a, S0b, S0c and a separate I-14 entry.
- I-02a is ticked and set to Verified only after the S0a validation task passes on Node 24. I-02b, I-02c and the parent I-02 stay unticked at that point.
- Specs S0b and S0c are written later, each with its own requirements, design and tasks approvals.
- A developer must not read a ticked I-02a as "I-02 is done". The parent entry's notes say so.

## Updated

`docs/roadmap.md`, `.kiro/specs/s0a-scaffold-tooling/requirements.md`.
