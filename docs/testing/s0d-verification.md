# S0d Verification Report

Sprint S0d (`s0d-bix-cutouts`), roadmap **I-14**. Mode: Initial.

**Result in one line: I-14 is verified. All eight poses are approved by the owner on white and soft lilac, and the four night poses are also approved on night.** Environment: Windows, Node **v24.22.3** (`node --version` run first).

## 1. Commands

| Command | Exit | Notes |
|---|---|---|
| `node --version` | 0 | v24.22.3 |
| `npm run bix:cutout` | 0 | Eight poses, 14 files. Sources hashed before and after each run: unchanged |
| `npm run ci:build` | 0 | typecheck, lint (max-warnings 0), Vitest 71 files and 667 tests passed, `validate:data` OK (0 warnings), `vite build` (JavaScript 415.81 kB, 129.39 kB gzip, unchanged: no screen uses `BixSprite` yet) |
| `npm audit` | 0 | 0 vulnerabilities |

New dependency: `sharp` 0.35.6 (Apache-2.0), dev only, never imported from `src/`. `npm run test:e2e` was not run: this sprint adds no screen and no route.

## 2. Results per requirement

| Requirement | Result | Evidence |
|---|---|---|
| 1 Poses, naming, config | Pass | Eight poses named by action; `config.test.ts`: all poses once, duplicate names and sizes, empty alt, unknown pose, bad matte, out-of-bounds crop rejected |
| 2 Cleaning | Pass | Bubbles erased, ground shadows removed, Apple logos patched (thinking, celebrating), no halo. `image-processing.test.ts` covers the matte, soft edge, holes, edge cleaning, component filter, patch. Owner reviewed the real outputs on the contact sheet |
| 3 Export | Pass | WebP with alpha, 14 files from 12.6 KB to 84.4 KB (limit 100 KB); sizes that would upscale are skipped and reported (friendly-wave 1024; thinking 256 uses its native 243); budget failure throws; sources unchanged |
| 4 Command | Pass | `npm run bix:cutout` replaces the stub, runs on Node 24, not part of `ci:build`; `sharp` only. The resulting files are identical when re-run on the same config |
| 5 Manifest | Pass | `src/assets/bix/manifest.test.ts`: eight poses, alt text and meaning, files on disk match the manifest exactly, names and sizes correct, all under 100 KB |
| 6 Owner review | Pass | `design/previews/bix-cutouts.html` (white and lilac for all poses; night also for the four night poses). Owner approved all eight on white and lilac and the four night poses on night (1 December 2026). Approval flags survive a re-run |
| 7 BixSprite | Pass | `BixSprite.test.tsx`: sprite with alt and sticker class, larger file for larger size, placeholder when not approved, placeholder when missing, decorative hidden from assistive technology, night surface blocked unless approved on night |
| 8 Follow-ups | Recorded | Decision 0018: brand mark tile, map Bix marker, use in I-13 and I-07 |
| 9 Documentation | Pass | `bix.md` sections 2, 5 and 9 corrected, `engineering-practices.md` section 13, `docs/setup/getting-started.md`, decision 0018 |

## 3. Known limitations

- Friendly wave exists at 512 px only (native width 978 px, so no 1024 file).
- On night, thinking and pointing keep a small glare sliver at one lens edge, and thinking has a tiny speck between the ears. Pointing is not approved on night anyway. Accepted by the owner (decision 0018).
- No screen uses the sprites yet. The brand mark tile and the map Bix marker still show placeholders (follow-up tasks, not part of this sprint).
- No browser check of `BixSprite` was run (unit tests render to a string); the first screen that uses it (I-13) checks the sticker outline in the browser.
