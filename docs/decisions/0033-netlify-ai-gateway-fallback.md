# 0033: Netlify AI Gateway as the Gemini fallback

Date: 3 December 2026. Status: accepted (owner: keep the own Gemini key for now, add the Netlify AI Gateway as its fallback). Roadmap I-17b. Report: `docs/testing/i17b-live-gemini-check.md` (section "Gateway fallback").

## Why

About 30 minutes after the live Gemini check passed, every call with the owner's key started to return 401 `ACCOUNT_STATE_INVALID` ("The bound service account is deleted or disabled"). The owner and teammate changed nothing. Google staff describe this error as the result of a Google Cloud compliance restriction on the project or account. Until the owner sorts that out (new key from another account), the live site needs a working AI path that does not depend on that key.

## Choices

| Topic | Choice |
|---|---|
| Failover chain | Own Gemini key, then the **Netlify AI Gateway**, then the scripted demo (unchanged order, `buildChain`) |
| Gateway request format | **Gemini REST** (`{NETLIFY_AI_GATEWAY_URL}/v1beta/models/{model}:generateContent`, `x-goog-api-key: {NETLIFY_AI_GATEWAY_KEY}`), reusing the Gemini provider and its reduced schema (decision 0032). The old OpenAI-style `/chat/completions` guess (decision 0014) was never checked and is replaced |
| Gateway model | `AI_GATEWAY_MODEL=gemini-3.5-flash-lite` (listed in the Gateway's model table), production context only |
| Who pays | Netlify credits on the Free plan, not the owner's Google key. Free-plan Gateway limit: 90 credits per minute for the team |
| Deploy previews | No own key and no `AI_GATEWAY_MODEL` there, so they fail closed to the scripted demo |

## Verified

- On a throwaway draft deploy with one token-protected test function (deleted afterwards): `NETLIFY_AI_GATEWAY_URL` is `https://<deploy>--mallwisp-kiroween.netlify.app/.netlify/ai`; it equals `GOOGLE_GEMINI_BASE_URL`, and `NETLIFY_AI_GATEWAY_KEY` equals `GEMINI_API_KEY`. A Gemini-format structured-output call answered 200 in about 0.8 s.
- Direct Gateway calls from the owner's PC (`netlify dev:exec`) are refused: 403 "Direct AI Gateway access is not available on the free tier". The Gateway works only from deployed functions.
- Unit tests: the Gateway uses the Gemini path, the key header and the reduced schema; a 401 from the own key falls over to the Gateway on the first try.

## Consequences

- While the own key is blocked, each AI request first gets a fast 401 from Google (under 1 s), then the Gateway answers.
- When the owner adds a new working key, nothing else changes: it becomes primary again and the Gateway stays the fallback.
- Credit use should be watched in the Netlify usage page. When credits run out, the app falls back to the scripted demo and manual entry.
