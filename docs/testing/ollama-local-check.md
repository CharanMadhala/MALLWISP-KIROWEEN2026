# Ollama local model check (AI_PROVIDER=local)

Date: 2 December 2026. Branch `test/ollama-local` from `docs/handover-4-merge-state`. This is the first time the app's AI layer talked to a live model. No Gemini, Gateway or other remote AI was called. No app code was changed.

## Summary

- **Structured output works.** Ollama's OpenAI-compatible `/v1/chat/completions` honours `response_format: { type: "json_schema", strict: true }`. Output is grammar-constrained: a prompt that asked for the word "hello" still returned schema JSON. Every reply received from the model in the handler runs passed the app's Zod validation: 34 of 34 for qwen2.5:3b and 16 of 16 for llama3.2:3b (dev-timeout runs, where raw replies were recorded). When a request failed, the cause was a timeout, never bad JSON.
- **It is too slow for the default timeouts on CPU.** The demo prompt takes about 19 to 25 s with qwen2.5:3b on 8 server cores. With `AI_TIMEOUT_MS=8000` and `AI_TOTAL_TIMEOUT_MS=20000`, every demo-prompt request timed out and fell back to the scripted provider. Prompts with no scripted entry failed with `unavailable`.
- **The browser has its own fixed 8 s cut-off.** `REQUEST_TIMEOUT_MS` in `src/features/assistant/http-service.ts` and `LOCATION_TIMEOUT_MS` in `src/features/location/location-service.ts` are both 8000 ms and cannot be changed from `.env`. In the real UI, every local extraction was aborted by the browser, even a short prompt answered by the server in 8.3 s. Raising the server env alone does not help the UI.
- **The answers pass the schema but are often wrong.** Budgets go missing, brands and attribute values get invented ("colour: black", "Versace", "Under Armour"), and enum fields default to the first value ("under 2000 rupees" became `priceBand: under-500` in 5 of 5 runs). The schema keeps the output safe, but it cannot make it correct.
- **Location works and is fast enough.** The shortlist path the app really uses (one `probable` fuzzy hit) answered in about 4 s and returned the only allowed ID every time.

## Setup used

| Item | Value |
|---|---|
| Sandbox | Linux x86_64, 8 vCPU Intel Xeon Platinum 8488C, about 30 GB RAM, no GPU |
| Ollama | 0.40.19, Linux amd64 release tarball (`ollama-linux-amd64.tar.zst`; no `.tgz` exists for this release) |
| Main model | `qwen2.5:3b` (3.1B parameters, Q4_K_M, 1.9 GB download) |
| Comparison model | `llama3.2:3b` (3.2B parameters, Q4_K_M, 2.0 GB) |
| Node | v24.22.1 |
| Context | Ollama default `num_ctx` 4096 on CPU. The extraction prompt is about 1,100 tokens |

**Why qwen2.5:3b.** It is in the 3B to 4B range that decision 0014 recommends for a 16 GB, no-GPU laptop, it fits in about 3 GB of RAM when loaded, and the Qwen 2.5 family is known for following JSON formats well at small sizes. llama3.2:3b was tried as a second opinion and did worse (see below). gemma3:4b was not tried: it is larger, so it would be slower on CPU, which is already the main problem.

### Install steps (no root, outside the repo)

```bash
D=/projects/sandbox/.ollama            # any folder outside the repo
mkdir -p "$D/home" && cd "$D"
curl -L -o ollama.tar.zst https://github.com/ollama/ollama/releases/download/v0.40.19/ollama-linux-amd64.tar.zst
# zstd was not installed, so the archive was unpacked with the Python zstandard module:
pip install --target ./pylib zstandard
PYTHONPATH=./pylib python3 -c "import zstandard; zstandard.ZstdDecompressor().copy_stream(open('ollama.tar.zst','rb'), open('ollama.tar','wb'))"
tar xf ollama.tar && rm ollama.tar ollama.tar.zst
# The home folder was read-only here, so HOME and OLLAMA_MODELS point inside $D:
HOME=$D/home OLLAMA_MODELS=$D/models ./bin/ollama serve &
HOME=$D/home ./bin/ollama pull qwen2.5:3b
```

On a normal laptop the official installer from [ollama.com](https://ollama.com) does all of this. In this sandbox a background process did not outlive one shell command, so each test run started `ollama serve`, ran, and stopped it. As a result every run began with a cold model load (see the "first call" note below).

## What was run

1. **Direct call** (`direct.py`, Python `urllib`): the app's exact request body (system and user messages, `response_format` with the app's extraction JSON schema and `strict: true`) sent to `http://127.0.0.1:11434/v1/chat/completions`. It also sent a tiny two-value enum schema with a prompt that asked the model to ignore the format.
2. **Real handlers** (a Vitest harness kept outside the repo, with a config whose `root` is the repo): `createExtractHandler` and `createLocationHandler` built with `createAiDeps` from env `AI_PROVIDER=local`, `AI_MODEL`, `LOCAL_AI_BASE_URL=http://127.0.0.1:11434`, the real `categories.json` taxonomy and the real landmark and store IDs. The fetch passed in wraps the real `fetch` and records the raw model reply, which is then parsed with the same Zod schema to explain any failure. Each case ran 5 times, or 3 times with the default timeouts. A fresh session ID was used per run so the call budget did not interfere. The rate limit was raised to 1000 for the test only.
3. **Real UI** (Playwright, Chromium, 390 x 844): `npx vite` with a config kept outside the repo that adds a proxy from `/.netlify/functions` to a small Node server running the same handlers. The script opens the Assistant, types a prompt and presses "Understand my list".

Cases:

| ID | Request |
|---|---|
| E1 | Fixed demo prompt: "I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000." |
| E2 | "running shoes under 4000" |
| E3 | "a birthday gift for my sister" |
| E4 | "I need a gift" (vague, should ask a question) |
| C1 | Clarification round: item "Gift", answer "for my sister, under 2000 rupees" |
| L1 | Location, the path the app uses: "near Skecher" resolves deterministically to one `probable` candidate (`ST-FF-004`), which is sent as the shortlist |
| L2 | Location stress test: "I am near the lift beside the food court" with a 15-lift shortlist. The app never sends this today (ambiguous results go straight to the shopper, decision 0021); it only tests the model's choosing |

## Results

### 1. Direct call

| Call | Time | Result |
|---|---|---|
| Tiny enum schema, prompt says "reply hello" (cold model load) | 3.0 s | `{ "colour" :"blue"}`: the schema was enforced |
| Same prompt without `response_format` | 0.1 s | `hello` |
| Demo prompt, app schema, run 1 to 3 | 30.0 s, 25.0 s, 28.5 s | Valid JSON with the 3 right categories. 309 to 394 output tokens, about 12 tokens per second |
| Demo prompt without `response_format` | 26.5 s | A made-up nested structure that does not match the schema |

So `json_schema` is honoured, and without it the model does not follow the schema. The app always sends it.

### 2. qwen2.5:3b, default timeouts (AI_TIMEOUT_MS 8000, AI_TOTAL_TIMEOUT_MS 20000), 3 runs per case

| Case | Answered by local | Fell back to scripted | Failed | Latency of local answers | Notes |
|---|---|---|---|---|---|
| E1 demo | 0/3 | 3/3 | 0 | none | Every attempt timed out at 8 s (3 attempts, 20 s deadline). Scripted answered the demo correctly |
| E2 shoes | 0/3 | 0/3 | 3/3 `unavailable` | none | Timed out; scripted has no entry for this text |
| E3 sister gift | 3/3 | 0 | 0 | 7.6 to 15.9 s | One run needed a retry after an 8 s timeout |
| E4 vague gift | 1/3 | 2/3 | 0 | 6.7 s | |
| C1 clarify | 3/3 | 0 | 0 | 6.2 to 14.7 s | One retry after a timeout |
| L1 location | 3/3 | 0 | 0 | 3.7 to 4.8 s | |
| L2 lifts | 3/3 | 0 | 0 | 6.3 to 14.2 s | One retry after a timeout |

### 3. qwen2.5:3b, dev timeouts (AI_TIMEOUT_MS 25000, AI_TOTAL_TIMEOUT_MS 60000, the maximum `env.ts` allows), 5 runs per case

| Case | Local answered | Scripted fallback | Zod pass (replies received) | Content right | Median (min to max) of local answers |
|---|---|---|---|---|---|
| E1 demo | 4/5 | 1/5 (first call after start, 3 timeouts of 25 s) | 4/4 | 1/4 | 21.2 s (19.0 to 24.6) |
| E2 shoes | 5/5 | 0 | 5/5 | 2/5 (budget 4000 present) | 8.6 s (7.8 to 9.3) |
| E3 sister gift | 5/5 | 0 | 5/5 | Category right 4/5; recipient "her" only 1/5 | 7.8 s (7.6 to 16.6) |
| E4 vague gift | 5/5 | 0 | 5/5 | 5/5 asked a question | 9.3 s (7.5 to 10.7) |
| C1 clarify | 5/5 | 0 | 5/5 | 0/5 (no `budgetRupees`; `priceBand` `under-500` for "under 2000") | 6.3 s (6.2 to 14.1) |
| L1 location | 5/5 | 0 | 5/5 | 5/5 (`ST-FF-004`, probable) | 4.1 s (3.6 to 4.6) |
| L2 lifts | 5/5 | 0 | 5/5 | Food-court floor (TF) lifts in 1/5; Second Floor lifts in 4/5 | 6.3 s (6.1 to 11.4) |

"Content right" was judged by the harness checks: E1 needs 3 items, shoes budget 4000 with both brands, gift budget 2000 and a formal shirt; E2 needs budget 4000; C1 needs budget 2000. Problems seen in the raw replies:

- **Missing budgets.** The shoe and gift budgets were missing in 3 of 4 demo answers. "under 4000" lost its budget in 3 of 5 E2 runs. The C1 budget was always missing.
- **Invented values.** `colour: black` and `material: synthetic` or `mesh` appeared on shoes that never mentioned them. Brands nobody asked for appeared ("Versace", "Hugo Boss", "Suit & Tie", "Under Armour", "New Balance", "unbranded"). One E3 run turned "a birthday gift for my sister" into a `decor.idols` "Gnome Statues Set" with a ₹500 budget. Another put `"gifts.birthday"` in the brands list. The direct runs also gave the formal shirt an invented budget of ₹2,000 or ₹3,000.
- **Weak questions.** Some `clarifications` entries are fragments ("price under 4000", "material"). In the UI this showed up as the question "running shoes material".
- **First call after start.** The first extraction after the model loads processes the 1,100-token system prompt with nothing cached and takes about 16 s (short prompt) or more than 25 s (demo prompt). Later calls reuse Ollama's prompt cache. Ollama unloads an idle model after 5 minutes by default, so this cold cost comes back after a pause.

### 4. llama3.2:3b, dev timeouts, 5 runs per case (comparison)

| Case | Local answered | Scripted fallback | Failed | Zod pass | Content right | Median local latency |
|---|---|---|---|---|---|---|
| E1 demo | 2/5 | 3/5 | 0 | 2/2 | 0/2 | 22.6 s |
| E2 shoes | 4/5 | 0 | 1/5 `unavailable` | 4/4 | 0/4 | 20.1 s |
| C1 clarify | 5/5 | 0 | 0 | 5/5 | 0/5 (copied the answer into `clarifications`) | 8.8 s |
| L2 lifts | 5/5 | 0 | 0 | 5/5 | Several lifts marked `exact` at once | 10.2 s |

llama3.2:3b was slower, timed out more often, split one request into two or three items, and invented product model names ("Nike Air Zoom Pegasus 37"). qwen2.5:3b is the better of the two.

### 5. Real UI (Assistant screen, 390 x 844, local provider behind a dev proxy)

| Prompt | Server time | What the shopper saw |
|---|---|---|
| "a birthday gift for my sister" (cold) | 15.6 to 15.9 s | After 8.8 s: "Bix couldn't reach the assistant right now. The assistant took too long to answer. Your text is safe." |
| Same prompt, warm | 8.3 s | The same timeout alert. The browser had already aborted at 8 s |
| Demo prompt | about 20 s or more | After 8.8 s: the list screen with "Using demo answers because AI is unavailable" (the client's demo fallback) |
| Gift prompt, with the 8000 ms browser timer stretched to 60 s inside the test page only | 15.9 s | "Question 1 of 2 · Birthday Gift for Her: Can you specify if she prefers accessories, home decor, toys, or beauty products?" ([screenshot](ollama-local-assistant.webp)) |
| Demo prompt, browser timer stretched | 47.9 s | "Question 1 of 2 · running shoes material" (a fragment, not a real question) |

The stretched runs patched `window.setTimeout` for an 8000 ms delay inside the Playwright page only. The app code was not changed. In every UI run the fallback and error states behaved as designed: the text was kept and the next actions were offered.

## Timeouts: what is needed for local development

| Setting | Default | Measured need on this sandbox (qwen2.5:3b) | Can `.env` set it? |
|---|---|---|---|
| `AI_TIMEOUT_MS` (per attempt, server) | 8000 | Short prompts about 8 to 10 s warm, about 16 s cold. Demo prompt 19 to 25 s warm, 30 s or more cold | Yes, but the maximum is 25000 |
| `AI_TOTAL_TIMEOUT_MS` (all retries, server) | 20000 | 60000 so one slow attempt plus a retry fits | Yes, the maximum is 60000 |
| Browser `REQUEST_TIMEOUT_MS` and `LOCATION_TIMEOUT_MS` | 8000, hard-coded | The same as the server need | No |

For local development only, the useful setting is `AI_TIMEOUT_MS=25000` and `AI_TOTAL_TIMEOUT_MS=60000`. That is enough for the handlers called from a script. It is not enough for the demo prompt on a cold model, and it does nothing for the browser, which still stops at 8 s. Production defaults were not changed.

Making the real UI usable with a CPU model would need an app change, for example a development-only override of the two client timeouts and a higher `AI_TIMEOUT_MS` ceiling in development. That is a proposal for the owner, not something this check did.

## What this means for the owner's laptop (16 GB RAM, no GPU)

- **Memory is fine.** qwen2.5:3b Q4_K_M needs about 3 GB of RAM when loaded.
- **Speed will be worse than here.** This sandbox has 8 server-class cores. A typical laptop CPU is likely slower, so expect the demo prompt to take 20 to 40 s or more and short prompts 10 to 20 s. Those figures are an estimate, not a measurement.
- **Use it to check plumbing, not quality.** Local is good for checking that the request shape, schema enforcement, Zod validation, failover and error states work without spending credits. It is not a good guide to how Gemini will extract, because the 3B model's content errors are frequent.
- **The browser flow will mostly show the timeout or the demo fallback**, because of the fixed 8 s client timeout. To exercise the UI with real answers, use the scripted provider (the default) or a hosted model once the owner approves one.
- **Keep the model warm** before a session (`ollama run qwen2.5:3b "hi"`), or set `OLLAMA_KEEP_ALIVE=30m`, to avoid the cold first call.

## Limits of this check

- One machine, one Ollama version, two models, 3 to 5 runs per case. Pass rates are small samples.
- Sampling used the model defaults; the app sends no `temperature`. Results vary between runs.
- The harness, the proxy config and the UI script live outside the repo (`/projects/sandbox/.ollama/`) and were not committed, nor were the Ollama binaries, the models or the logs.
- No prompt changes were tried. Telling the model to leave unknown attributes out and to always copy a stated budget into `budgetRupees` might help, but that would be a prompt version change for the owner to approve.
- `netlify dev` was not used (the Netlify CLI is not installed here). The handlers were called directly, as the thin `netlify/functions/*.mts` wrappers do.
