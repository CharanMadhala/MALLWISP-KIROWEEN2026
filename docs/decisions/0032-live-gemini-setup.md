# 0032: Live Gemini setup

Date: 3 December 2026. Status: accepted (owner approved the live check and Gemini on the live site). Roadmap I-17b. Report: `docs/testing/i17b-live-gemini-check.md`.

## Choices

| Topic | Choice |
|---|---|
| Key | The owner's Google AI Studio key (`AQ.` auth-key format). Stored in the owner's git-ignored `.env` and as a Netlify **secret** environment variable `MALLWISP_GEMINI_API_KEY` in the production context only (shown masked; a functions-only scope could not be set from the CLI on this plan). Never in Git, logs or memory |
| Model | `AI_MODEL=gemini-3.5-flash-lite`: the only stable Flash model that answered on 3 Dec 2026 (others were overloaded or retired) |
| Provider | `AI_PROVIDER=gemini` and `AI_MODEL` set for all contexts (not secret); the scripted demo stays the last fallback |
| Schema sent to Gemini | Size keywords removed (`toGeminiSchema`), because Gemini rejected the full extraction schema as too complex. The full Zod schema still validates every answer |
| Deploy previews | No key in that context, so the app fails closed to the scripted demo and spends no quota |

## Consequences and risks

- Anyone on the public site spends the owner's free-tier quota. When it runs out, Gemini answers 429 and the app falls back to the scripted demo and the manual path. The in-function rate limit is a soft limit only.
- Gemini models are often overloaded (503). The app retries, then falls back.
- The fixed demo prompt may come from the recorded answer instead of Gemini; the shopper sees the same list.
- The owner should set a usage limit in Google AI Studio or Cloud and replace the key after the hackathon.
