# 0031: Licence and hackathon compliance

Date: 3 December 2026. Status: accepted (owner). Checked against https://kiroween.devpost.com/rules (public GitHub repo with all code, assets and instructions; open-source licence detectable in the About section; `/.kiro` committed and not ignored; original work, solely owned, no IP violation; pre-existing work disclosed).

## Choices

| Topic | Owner answer | Done |
|---|---|---|
| Licence | MIT, "Copyright (c) 2026 Charan and mads026 (MallWisp team)" | Standard MIT text in `LICENSE` (unchanged text so GitHub detects it) |
| Third-party material | Separate notice; say the Plinth pack was purchased | `THIRD_PARTY_NOTICES.md`: Plinth-derived styles excluded from MIT; fonts, icons, Kenney, libraries, brands, layout reference, AI services |
| `rawfile` branch | Delete | Deleted on GitHub. Its single commit (`4af1510`) was never part of `main`, so no history was rewritten. GitHub may keep an unreachable commit visible by its id for a while; GitHub Support can purge it on request |
| History rewrite | Only if it affects nothing else | Not done. Rewriting `main` would break the teammate's clone and Netlify |
| Reference mall name | Remove everywhere, including `locked_decisions/` (explicit approval) | Replaced with "a real Bengaluru mall (layout reference only)" in 7 files; older commits still contain it |
| Publishing explainer | Delete | `raw_references/TEMP-publishing-explained.md` removed |
| Bix | Option A: keep, disclose the AI tools | Disclosure in `README.md` and `THIRD_PARTY_NOTICES.md`; the four original renders (`Bix_2` shows a third-party logo) are untracked and git-ignored, kept only on the owner's PC; the app uses the committed cutouts |
| Real brand names | Keep (plain text, no logos, "not affiliated" label) | Unchanged |
| Leftover branches | Not needed | Unchanged |

## Remaining owner actions

- Check that the GitHub page shows "MIT license" in the About section (GitHub detects it automatically after the push).
- In the Devpost form, disclose the purchased Plinth pack and the AI-generated Bix renders.
- Older commits on `main` still contain the original Bix renders and the reference mall's name. Removing them needs a history rewrite and a force push, which the owner chose not to do.
