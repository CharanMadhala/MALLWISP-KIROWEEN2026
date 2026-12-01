Roadmap: I-07, I-13
Mode: Initial

# S4 Requirements: Welcome, Shopping Assistant and Editable List

## 1. Objective

Replace the placeholders for Screens 1, 2 and 3 with the locked designs, so a shopper can start, describe a list (free text, manual entry or the demo list), review and edit it, and confirm it. The confirmed list is stored in the session for discovery (S5).

## 2. User problem

The shopper needs to turn "running shoes under 4,000, a formal shirt, a birthday gift" into a list they trust, without losing what they typed when anything fails.

## 3. Owner decisions that shape this sprint (1 December 2026)

1. One combined approval for requirements, design and tasks; implementation then runs without stops.
2. I-07 and I-13 are one sprint.
3. Screens 1 to 3 are rebuilt exactly from `design/previews/01-welcome.html`, `02-assistant.html`, `03-list.html` (decisions 0004, 0007, 0009). No new design.
4. The scripted demo fallback is used in the browser when the extraction call fails. **Wiring the real taxonomy into the Netlify extract function and any live-AI check are later work (next sprint, recorded in the roadmap and the verification report).** Until then the function answers `config` and the app uses the fallback.
5. Persisted session gains the shopping list and draft text; `schemaVersion` goes to 2; older saved sessions are discarded with the existing notice.
6. No git commits and no push by Kiro; the owner commits.
7. Tests cover everything except live AI. No live model is ever called. No AI-mode end-to-end test.
8. Roadmap ticks for I-07 and I-13 only after validation passes. I-08 and later tasks are untouched.

Assumptions Kiro makes (stated so they can be corrected at approval):
- A. Clarification answers are free text (a short input with "Answer" and "Skip question"). The preview shows radio options, but the extraction schema returns question strings only, so no option lists exist. This is the one deviation from the preview.
- B. The shopper's draft text is saved in the session (max 1,000 characters) so a reload or AI failure never loses it.
- C. Open clarification questions live in screen state, not in the session. After a reload the items remain and can be edited on Screen 3.
- D. "Use demo list" on Screen 2 skips AI and loads the demo items straight into Screen 3. "Try demo shopping list" on Screen 1 opens Screen 2 pre-filled with the demo prompt (product.md Screen 1).

## 4. Functional requirements

### Screen 1: Welcome (I-13)

1.1 The screen shows the eyebrow, headline with the highlighted phrase, lede, "Start shopping" (primary), "Try demo shopping list" (secondary), the honesty line, Bix (friendly wave on night), the speech bubble, the "How it works" tiles and the backdrop area, as in the preview. The backdrop is a simple original placeholder shape set (costume art is F-02).
1.2 "Start shopping" marks Welcome complete and opens `/assistant` with the existing draft (empty on a new session).
1.3 "Try demo shopping list" marks Welcome complete, sets the draft to the fixed demo prompt and opens `/assistant`.
1.4 If a Bix image fails to load, the Notice "Some pictures did not load" appears and both actions still work.
1.5 Reduced motion: no looping motion; Bix is static.
1.6 Works with no AI and no network.

### Screen 2: Shopping assistant (I-07)

2.1 Layout as in the preview: heading, prompt textarea card (label, hint, example chips, divider, manual-entry switch, actions), Bix side column with a state-specific bubble and pose (friendly wave, thinking, confused).
2.2 Example chips fill the textarea (Demo list, Idol and kurta, Tech accessories).
2.3 "Understand my list" is disabled while the text is empty or longer than 1,000 characters. While the call runs it shows the Loader, "Bix is reading your list...", Bix thinking, and the controls that would start a second call are disabled.
2.4 The browser sends one extraction request to `/.netlify/functions/extract` (`kind: "extract"`) with a random session id and the text. The response is validated with Zod before use. The call has an 8 second client timeout.
2.5 On success the items are mapped to shopping items (section 6). Items with `category: "unsupported"` and entries in `unsupported[]` become unmatched notes and the Notice "One item is not in the demo catalogue" is shown.
2.6 Clarification: if an item has open questions, show a clarification card (Question n of 2, item name, question text, text answer, "Answer and continue", "Skip question"). An answer calls the `clarify` request and replaces that item. At most two rounds per item; after the second round, or on Skip, the item is kept and marked "Best guess" (flagged). The model never counts rounds; the client counts and the server also limits.
2.7 When no questions remain, Assistant is marked complete and the app opens `/list`.
2.8 Failure of any kind (network, `config`, timeout, rate limit, invalid output): the text stays in the textarea and in the session; the error Notice appears with "Try again" and "Use demo list"; Bix confused. If the sent text equals the demo prompt (case, spacing and punctuation normalised) the app uses the built-in demo items instead, shows the Notice "Using demo answers because AI is unavailable" and continues to `/list`.
2.9 "Use demo list" loads the three demo items without any request and opens `/list`.
2.10 Manual entry: the switch reveals Item and Budget fields with "Add". Added items go to the list as manual items with category `unknown` (see 6.3). The shopper continues with "Continue to my list" once at least one item exists. Invalid budget text shows an inline error and does not add.
2.11 Replacing an already confirmed list by understanding again clears Confirm and everything after it (journey truncated from `list`).

### Screen 3: Editable list (I-07)

3.1 Desktop (above 820px): list of item cards on the left, editor card on the right (sticky). Phones: tapping an item opens the editor in a bottom sheet with "Done". The first item is selected by default on desktop.
3.2 Each list card shows the name, a budget badge (₹ with Indian grouping) or "No budget", brand badge, use badge, and "Best guess" where flagged. "Add another item" adds a blank item and selects it.
3.3 The editor has: Item name, Budget (₹), Preferred brands (comma separated), Use or occasion, Other details, and Remove. Edits apply immediately to the session list.
3.4 Validation: name required (1 to 100 characters); budget empty or a whole number from 1 to 10,000,000 (commas and a leading ₹ are accepted and removed); invalid budget shows the inline error "Enter a number, like 4,000" with `aria-invalid`, and "Confirm and continue" is disabled with "Fix the budget to continue".
3.5 Empty list: the empty card (Bix resting, "Your list is empty", "Add an item", "Describe again") and a disabled Confirm with "Add an item to continue". Removing the last item is allowed and shows this state with an explanation.
3.6 Flagged items trigger the info Notice "Please check <item>".
3.7 "Back" returns to `/assistant` with data kept. "Confirm and continue" marks List complete and opens `/discover` (the S5 placeholder until built).
3.8 Any edit after confirmation un-confirms: List and every later step are cleared, so unconfirmed lists never reach discovery.
3.9 The shopping list is never treated as final without that explicit confirmation.

## 5. Non-functional requirements

5.1 Light and night treatments follow `route-table.ts` (Assistant and List use the night header). Welcome keeps its route-table header (light).
5.2 Touch targets at least 44px; visible focus; no colour-only status; `prefers-reduced-motion` honoured; text contrast per `design-system.md`.
5.3 No secrets in client code. AI text is rendered as text only. The response is never trusted before Zod validation. The persisted session is Zod-validated on restore.
5.4 Matches the previews at 390px and 1280px. No import from `design/`. Fonts self-hosted, Lucide from the npm package.
5.5 No new dependencies.
5.6 Bix poses used: friendly-wave (Welcome, Assistant default), thinking and confused (Assistant), resting (empty list), friendly-wave small (List header). The Welcome pose is approved on night; the rest sit on light surfaces. Use `BixSprite` with the right `surface`.

## 6. Data requirements

6.1 Shopping item (session): `id`, `name`, `category` (taxonomy id or `unsupported`, or `unknown` for manual items), `subcategory?`, `brands: string[]`, `budgetRupees?`, `useCase?`, `notes?`, `attributes: Record<string,string>`, `flagged: boolean`, `source: "ai" | "demo" | "manual"`.
6.2 Session adds `shoppingList` (max 20 items) and `assistantDraft` (max 1,000 characters). Strict schema, `schemaVersion` 2.
6.3 Manual items have category `unknown`; S5 treats them as "match by name and keywords" (hand-off note for S5).
6.4 The demo items are a typed constant that equals the three-item scripted extraction (running shoes under 4,000 with Nike and Adidas; formal shirt for office; birthday gift under 2,000), checked by a test against the real `categories.json` ids.

## 7. AI responsibilities

AI only turns text into structured items and asks targeted questions. It does not decide matching, ordering or destinations. Output is validated and unknown categories are rejected on the server. The client trusts nothing without its own Zod check.

## 8. Edge cases

Empty or whitespace-only text; text over 1,000 characters; budget "four k"; negative or zero budget; duplicate item names (allowed); 21st item (blocked with a message); double-click on Understand; response arrives after leaving the screen (ignored); storage unavailable (app works, nothing saved); a saved list from schema 1 (discarded with the notice); `unsupported` items only (all notes, list still reachable, Notice shown).

## 9. Acceptance criteria

9.1 The demo prompt, with the AI function unavailable, yields exactly three items with the budgets and brands in section 6.4 and the fallback notice.
9.2 With an injected fake service: an ambiguous item asks a question, an answer replaces the item, a second round is the last, Skip flags the item.
9.3 An AI failure never clears the text, and the text survives a reload.
9.4 Welcome: both actions work; the demo action pre-fills the demo prompt; asset failure still shows both actions.
9.5 List: edits persist across a reload; an invalid budget blocks Confirm; removing all items shows the empty state; editing after Confirm clears the confirmation; `/discover` is not reachable without Confirm.
9.6 Screens match the previews at 390px and 1280px. No console errors. `ci:build` and the Playwright suite pass on Node 24. No live model call anywhere.

## 10. Dependencies and hand-off

Depends on I-02 (shell, router, session), I-06 (extract endpoint and schemas), I-03 (taxonomy), I-14 (Bix sprites): all verified.
Hand-off to the next sprint: (a) wire the real taxonomy into `netlify/functions/extract.mts`; (b) a live-provider extraction and clarification check; (c) S5 consumes `shoppingList` and treats `unknown` category items by name.

## 11. Out of scope

Discovery, location, route, planning; live AI calls; costume art; any deploy; commits.
