# 0019: S4 assistant, welcome and list choices

Date: 1 December 2026. Sprint S4 (`s4-assistant`), roadmap I-07 and I-13. Status: accepted by the owner when the spec was approved.

## Decisions

1. **One combined spec approval.** Requirements, design and tasks were approved together, then built without stops.
2. **Live AI is later work.** The extract function still answers `config` (taxonomy not wired). The browser calls it and treats any failure as "AI unavailable". Wiring the taxonomy into `netlify/functions/extract.mts` and a live-provider check are next-sprint work.
3. **Demo fallback.** Only the exact demo prompt (case, spacing and final punctuation ignored) falls back to the built-in demo items, with the notice "Using demo answers because AI is unavailable." on Screen 3. Other text shows the error state with Try again, manual entry and the demo list. "Use demo list" never makes a request.
4. **Session schema version 2.** Adds `shoppingList` (max 20 items, strict item schema) and `assistantDraft` (max 1,000 characters). Version 1 sessions are discarded with the existing notice. The confirmed state is the `list` journey step, not a separate flag.
5. **Un-confirm on edit.** Any change to the list (edit, add, remove, replace) cuts the journey back to before `list` (`truncateFrom`), so an unconfirmed list can never reach discovery.
6. **Clarification answers are free text** (one deviation from the preview's radios): the extraction output holds question text only. At most two rounds per item, counted by the client controller; Skip or an unresolved second round keeps the item marked "Best guess".
7. **Unmatched items pause the assistant.** When items have no catalogue match (and the list is not a demo fallback), Screen 2 shows the "not in the demo catalogue" notice and waits for "Continue to my list", so the notice is seen before Screen 3. They stay on the list as notes (category `unsupported`).
8. **Manual entry adds directly to the session list** (category `unknown`; discovery matches such items by name, S5 hand-off) and "Continue to my list" completes the assistant step.
9. **Open clarification questions live in screen state**, not in the session.
10. **Phones edit in a bottom sheet** (new shared `src/ui/Sheet` on `<dialog>`); desktop uses a side editor. Only one editor is mounted at a time. Done is blocked while a field holds text that cannot be saved. Editing an item clears its "Best guess" mark (notes stay marked).
11. **New shared UI:** `Sheet`, `Bubble`, `Eyebrow` icon prop, `BixSprite onError`, extra Lucide icons. Welcome's backdrop is simple original shapes (costume art is F-02).
12. **Demo items** live in `src/domain/shopping/demo.ts`; a test ties them to `categories.json` and to the scripted extraction answer.

## Known limits

- The extract round trip to a real provider has never run; clarification is verified with a fake service only.
- Budgets in the editor show as plain digits (4000), the list cards show ₹4,000.
- The route-change focus on the screen's h1 draws a visible focus ring in some browsers on first load (shell behaviour from S0c, not changed here).
