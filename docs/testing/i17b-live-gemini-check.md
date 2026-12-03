# I-17b live Gemini check

Date: 3 December 2026. Owner-approved. Windows, Node 24.22.3, local Netlify functions (`netlify functions:serve`) with `AI_PROVIDER=gemini`. Key: the owner's Google AI Studio key (new `AQ.` auth-key format; native endpoint with the `x-goog-api-key` header, which this format supports). The key was never printed, logged or committed. Decision 0032.

## Model choice

`GET /v1beta/models` with the key listed every current Flash model. One tiny request each:

| Model | Result |
|---|---|
| `gemini-3.8-flash`, `gemini-3.7-flash`, `gemini-flash-latest`, `gemini-3.1-flash-lite` | 503 "experiencing high demand" |
| `gemini-3.5-flash` | no answer in 30 s |
| `gemini-2.5-flash` | 404, not available to new users (Google recommends `gemini-3.5-flash-lite`) |
| **`gemini-3.5-flash-lite`** | **200 in 3.5 s. Chosen** |
| `gemini-flash-lite-latest` | 200 in 5.3 s (alias, may change) |

## Bug found and fixed

With the real taxonomy, every extraction call failed: Gemini answered 400 INVALID_ARGUMENT, "The specified schema produces a constraint that has too many states for serving". The app mapped this to `unavailable` and fell back to the scripted demo, so only the exact demo prompt worked. Location calls were fine (small schema).

Fix: `toGeminiSchema` in `src/server/ai/providers/gemini.ts` sends Gemini the schema without `maxLength`, `minLength`, `maxItems`, `minItems` and `$schema`. Category consts, attribute enums, required fields and `additionalProperties: false` stay. Every answer is still validated against the full Zod schema, so the dropped limits are enforced after the call. A flat-item variant was also probed and rejected (one answer broke the clarification limit). New tests: `src/server/ai/providers/gemini-schema.test.ts` (3).

## Results through the app's own handlers (after the fix)

| # | Input | Time | Provider | Result |
|---|---|---|---|---|
| 1 | Fixed demo prompt | 4.5 s | scripted (fallback) | Gemini's answer failed validation twice (`invalid_output`), so the recorded demo answer was used. The shopper sees the correct demo list |
| 2 | Birthday gift for my sister under 1500 and casual sandals | 2.5 s | gemini | `gifts.birthday` (budget 1500, recipient, price band) and `footwear.sandals`. Valid |
| 3 | Brass Ganesha idol and formal leather shoes | 8.4 s | gemini | `decor.idols` (material metal) and `footwear.formal-shoes` (leather). Valid |
| 4 | A laptop and a chocolate cake | 4.9 s | gemini | No items; both listed as unsupported. Valid |
| 5 | Location: "came out of the west lift on the lower ground floor", 4 LGF candidates | 1.7 s | gemini | `LM-LGF-LIFT-01` West lift, confidence exact. Correct |

Before the fix (same day): extraction 0 of 4 from Gemini; location 1 of 1.

## Notes

- Some invented attribute values appear plausible but are guesses (for example a sandal colour the shopper never gave). They are inside the allowed enums, and the shopper can edit the list.
- Case 3 took 8.4 s, above the 8 s client cut-off in the browser. Some slow answers will reach the shopper as the manual-edit path. Not changed in this check.
- About 30 Gemini requests were used in total, all on the free tier.
- Firefox, WebKit and real devices were not part of this check.

## Own key disabled, Gateway fallback (same day, later)

- About 30 minutes after the results above, the owner's key returned 401 `ACCOUNT_STATE_INVALID` ("The bound service account is deleted or disabled") for every model, on the live site and directly. The owner and teammate changed nothing. The key was confirmed absent from every file, commit, build output and the live bundle.
- Added the Netlify AI Gateway as the fallback with the Gemini REST format (decision 0033). Checked on a throwaway draft deploy (200 in about 0.8 s), then unit-tested (1194 tests pass in `ci:build`).
- Live results after the deploy are recorded below.

### Live results through the Gateway (deploy `2ac3b86`)

| Input | Time | Provider | Result |
|---|---|---|---|
| Demo prompt + "I also need a black belt." | 2.7 s | gateway (own key 401, then Gateway) | Running shoes, formal shirt, birthday gift; "black belt" listed as unsupported (no belt category in the demo catalogue) |
| Demo prompt + "Also some sunglasses for my dad." | 2.8 s | gateway | Same three items; "sunglasses" unsupported |
| Brass Ganesha idol and formal leather shoes | 2.3 s | gateway | `decor.idols`, `footwear.formal-shoes` |

`attempts=2` in each case: one fast 401 from the own key, then one Gateway call.
