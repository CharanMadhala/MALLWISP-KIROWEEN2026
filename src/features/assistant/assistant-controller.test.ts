import { describe, expect, it, vi } from 'vitest';
import { DEMO_PROMPT } from '../../domain/shopping/demo';
import type { ShoppingItem } from '../../domain/shopping/types';
import type { AssistantService, ClarifyOutcome, ExtractOutcome } from './assistant-service';
import { createAssistantController } from './assistant-controller';

function item(id: string, name: string, extra: Partial<ShoppingItem> = {}): ShoppingItem {
  return { id, name, category: 'gifts.birthday', brands: [], attributes: {}, flagged: false, source: 'ai', ...extra };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function setup(service: Partial<AssistantService>) {
  const full: AssistantService = {
    extract: () => Promise.resolve({ ok: false, reason: 'unavailable' }),
    clarify: () => Promise.resolve({ ok: false, reason: 'unavailable' }),
    ...service,
  };
  const onDone = vi.fn();
  const controller = createAssistantController(full, onDone);
  return { controller, onDone };
}

const extractOk = (items: ShoppingItem[], questions: Record<string, string[]> = {}): ExtractOutcome => ({
  ok: true,
  items,
  questions,
});

describe('assistant controller', () => {
  it('finishes straight away when no questions remain', async () => {
    const items = [item('item-1', 'Shoes')];
    const { controller, onDone } = setup({ extract: () => Promise.resolve(extractOk(items)) });
    await controller.understand('shoes');
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(items, { usedFallback: false });
    expect(controller.getSnapshot().phase).toBe('idle');
  });

  it('ignores empty, whitespace and over-long text', async () => {
    const extract = vi.fn(() => Promise.resolve(extractOk([item('item-1', 'x')])));
    const { controller } = setup({ extract });
    await controller.understand('   ');
    await controller.understand('x'.repeat(1001));
    expect(extract).not.toHaveBeenCalled();
  });

  it('ignores a second request while one is running', async () => {
    const gate = deferred<ExtractOutcome>();
    const extract = vi.fn(() => gate.promise);
    const { controller } = setup({ extract });
    const first = controller.understand('shoes');
    await controller.understand('shoes again');
    expect(extract).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().phase).toBe('loading');
    gate.resolve(extractOk([item('item-1', 'Shoes')]));
    await first;
  });

  it('asks a question, replaces the item with the answer and then finishes', async () => {
    const gift = item('item-1', 'Gift');
    const better = item('item-1', 'Gift', { budgetRupees: 2000 });
    const { controller, onDone } = setup({
      extract: () => Promise.resolve(extractOk([gift], { 'item-1': ['Who is it for?'] })),
      clarify: () => Promise.resolve({ ok: true, item: better, questions: [] } satisfies ClarifyOutcome),
    });
    await controller.understand('a gift');
    const snap = controller.getSnapshot();
    expect(snap.phase).toBe('clarifying');
    expect(snap.question).toMatchObject({ itemId: 'item-1', itemName: 'Gift', text: 'Who is it for?', round: 1 });
    expect(onDone).not.toHaveBeenCalled();
    await controller.answer('my sister');
    expect(onDone).toHaveBeenCalledWith([better], { usedFallback: false });
  });

  it('asks at most two rounds, then keeps a flagged best guess', async () => {
    const gift = item('item-1', 'Gift');
    const clarify = vi.fn(() => Promise.resolve({ ok: true, item: gift, questions: ['Still unclear?'] } as ClarifyOutcome));
    const { controller, onDone } = setup({
      extract: () => Promise.resolve(extractOk([gift], { 'item-1': ['Who?'] })),
      clarify,
    });
    await controller.understand('a gift');
    await controller.answer('hmm');
    expect(controller.getSnapshot().question).toMatchObject({ round: 2, text: 'Still unclear?' });
    await controller.answer('dunno');
    expect(clarify).toHaveBeenCalledTimes(2);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone.mock.calls[0]?.[0]).toEqual([{ ...gift, flagged: true }]);
  });

  it('skip flags the item and moves on', async () => {
    const a = item('item-1', 'Gift');
    const b = item('item-2', 'Shirt');
    const { controller, onDone } = setup({
      extract: () => Promise.resolve(extractOk([a, b], { 'item-1': ['Who?'], 'item-2': ['Colour?'] })),
    });
    await controller.understand('x');
    controller.skip();
    expect(controller.getSnapshot().question).toMatchObject({ itemId: 'item-2' });
    controller.skip();
    expect(onDone.mock.calls[0]?.[0]).toEqual([{ ...a, flagged: true }, { ...b, flagged: true }]);
  });

  it('keeps the question and shows a failure when an answer fails, then lets the shopper retry', async () => {
    const gift = item('item-1', 'Gift');
    let fail = true;
    const { controller, onDone } = setup({
      extract: () => Promise.resolve(extractOk([gift], { 'item-1': ['Who?'] })),
      clarify: () => Promise.resolve(fail ? { ok: false, reason: 'timeout' } : { ok: true, item: gift, questions: [] }),
    });
    await controller.understand('gift');
    await controller.answer('sister');
    expect(controller.getSnapshot()).toMatchObject({ phase: 'clarifying', failure: 'timeout' });
    fail = false;
    await controller.answer('sister');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('fails without losing anything for ordinary text, and recovers on retry', async () => {
    let ok = false;
    const { controller, onDone } = setup({
      extract: () => Promise.resolve(ok ? extractOk([item('item-1', 'Shoes')]) : { ok: false, reason: 'unavailable' }),
    });
    await controller.understand('running shoes');
    expect(controller.getSnapshot()).toMatchObject({ phase: 'failed', failure: 'unavailable' });
    expect(onDone).not.toHaveBeenCalled();
    ok = true;
    await controller.understand('running shoes');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('answers the demo sentence on the device: no AI call and no questions (S12)', async () => {
    const extract = vi.fn(() => Promise.resolve(extractOk([item('item-1', 'x')], { 'item-1': ['Which colour?'] })));
    const { controller, onDone } = setup({ extract });
    await controller.understand(DEMO_PROMPT);
    expect(extract).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(1);
    const [items] = onDone.mock.calls[0] as [ShoppingItem[], { usedFallback: boolean }];
    expect(items.map((i) => i.name)).toEqual(['Running shoes', 'Formal shirt', 'Birthday gift']);
  });

  it('keeps earlier details when an answer only adds new ones (S12)', async () => {
    const shoes = item('item-1', 'Running shoes', { category: 'footwear.running-shoes', brands: ['Nike'], budgetRupees: 4000, attributes: { gender: 'men' } });
    const answer = item('item-1', 'Running shoes', { category: 'footwear.running-shoes', attributes: { colour: 'black' } });
    const { controller, onDone } = setup({
      extract: () => Promise.resolve(extractOk([shoes], { 'item-1': ['Which colour?'] })),
      clarify: () => Promise.resolve({ ok: true, item: answer, questions: [] } satisfies ClarifyOutcome),
    });
    await controller.understand('running shoes');
    await controller.answer('black');
    const [items] = onDone.mock.calls[0] as [ShoppingItem[]];
    expect(items[0]).toMatchObject({ brands: ['Nike'], budgetRupees: 4000, attributes: { gender: 'men', colour: 'black' } });
  });

  it('moves to the next item question after an answer (S12)', async () => {
    const a = item('item-1', 'Shoes');
    const b = item('item-2', 'Gift');
    const { controller } = setup({
      extract: () => Promise.resolve(extractOk([a, b], { 'item-1': ['Colour?'], 'item-2': ['Who is it for?'] })),
      clarify: (target) => Promise.resolve({ ok: true, item: target, questions: [] } satisfies ClarifyOutcome),
    });
    await controller.understand('shoes and a gift');
    expect(controller.getSnapshot().question).toMatchObject({ itemId: 'item-1', round: 1 });
    await controller.answer('black');
    expect(controller.getSnapshot()).toMatchObject({ phase: 'clarifying', question: { itemId: 'item-2', text: 'Who is it for?' } });
  });

  it('waits for the shopper when some items have no catalogue match', async () => {
    const odd = item('item-2', 'Pet food', { category: 'unsupported', flagged: true });
    const { controller, onDone } = setup({
      extract: () => Promise.resolve(extractOk([item('item-1', 'Shoes'), odd])),
    });
    await controller.understand('shoes and pet food');
    expect(controller.getSnapshot()).toMatchObject({ phase: 'ready', unmatchedCount: 1 });
    expect(onDone).not.toHaveBeenCalled();
    controller.continueToList();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('useDemoList finishes without a request', () => {
    const extract = vi.fn();
    const { controller, onDone } = setup({ extract });
    controller.useDemoList();
    expect(extract).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone.mock.calls[0]?.[1]).toEqual({ usedFallback: false });
  });

  it('ignores a late answer after dispose or after a newer request', async () => {
    const gate = deferred<ExtractOutcome>();
    const { controller, onDone } = setup({ extract: () => gate.promise });
    const run = controller.understand('shoes');
    controller.dispose();
    gate.resolve(extractOk([item('item-1', 'Shoes')]));
    await run;
    expect(onDone).not.toHaveBeenCalled();
  });

  it('notifies subscribers and stops after unsubscribe', async () => {
    const { controller } = setup({ extract: () => Promise.resolve(extractOk([item('item-1', 'Shoes')])) });
    const listener = vi.fn();
    const off = controller.subscribe(listener);
    await controller.understand('shoes');
    expect(listener).toHaveBeenCalled();
    const calls = listener.mock.calls.length;
    off();
    controller.useDemoList();
    expect(listener.mock.calls.length).toBe(calls);
  });
});
