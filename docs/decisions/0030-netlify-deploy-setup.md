# 0030: Netlify site and deploy setup

Date: 3 December 2026. Status: accepted (owner, in the owner's Kiro session on 2 and 3 December 2026). Roadmap I-16b (in progress), I-17b.

## Choices

| Topic | Owner answer | Done |
|---|---|---|
| Who runs Netlify | Kiro installs the CLI; the owner logs in | Netlify CLI 27.22.0 on the owner's PC; logged in as `mallwisp01@gmail.com` |
| Site | New site named `mallwisp-kiroween` (fallback `-2026` not needed) | https://mallwisp-kiroween.netlify.app, team "Mall Wisp's team" (`mall-wisp`, Free plan) |
| How deploys happen | Connect GitHub; `main` goes live on every push | Repository `CharanMadhala/MALLWISP-KIROWEEN2026`, branch `main`, settings from `netlify.toml` |
| Preview first | Replaced: the first GitHub build is a production deploy with the scripted AI and no key | `78f5153` deployed and live (public; visitor protection off) |
| Live AI | Gemini on the live site after a local check passes | Not done. Key stored only in the owner's git-ignored `.env`; no Netlify AI variables set |
| Database | None. Data is bundled JSON; progress is in the shopper's browser | Nothing extra to deploy; only the three AI functions |
| Line endings | Add `.gitattributes` (LF) so `ci:build` passes on Windows | Commit `78f5153` |

This overrides the "preview first" steps in `deployment.md` section 3 and the `deployment-workflow` skill for this site only. Any change to plans, domains or paid features still needs the owner's approval.

## Open

- **Blocked builds:** Netlify's Free plan builds a private repository only for commits by verified team members. Commit `0dbbd07` (author `mads026`) was blocked, so the live site lacks the S11 changes. Owner to choose a fix.
- Netlify facts still unverified: function timeout, free credit quota, rate-limit rules on the Free plan, client IP header, Node runtime, India latency.
- The Gemini key starts with `AQ.`, not `AIza`; it may not work with the AI Studio endpoint the app calls.
