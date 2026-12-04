import { describe, expect, it } from 'vitest';
import { DEMO_PROMPT } from '../../domain/shopping/demo';
import type { ShoppingItem } from '../../domain/shopping/types';
import { render } from '../../ui/render';
import type { AssistantSnapshot } from './assistant-controller';
import { AssistantView } from './AssistantView';
import type { AssistantViewProps } from './AssistantView';

const noop = () => undefined;
const IDLE: AssistantSnapshot = {
  phase: 'idle',
  failure: undefined,
  question: undefined,
  items: [],
  unmatchedCount: 0,
  usedFallback: false,
};

function view(overrides: Partial<AssistantViewProps> = {}) {
  return render(
    <AssistantView
      snapshot={IDLE}
      draft=""
      manualOpen={false}
      listNames={[]}
      onDraftChange={noop}
      onUnderstand={noop}
      onUseDemo={noop}
      onAnswer={noop}
      onSkip={noop}
      onContinue={noop}
      onManualOpenChange={noop}
      onManualAdd={() => undefined}
      onManualContinue={noop}
      onUseExampleTrip={noop}
      {...overrides}
    />,
  );
}

/** The opening tag of the button whose label contains `label`. */
function buttonTag(html: string, label: string): string {
  const match = new RegExp(`<button[^>]*>(?:(?!</button>).)*${label}`, 's').exec(html);
  return match?.[0].slice(0, match[0].indexOf('>') + 1) ?? '';
}

const unmatchedItem: ShoppingItem = {
  id: 'item-2',
  name: 'Pet food',
  category: 'unsupported',
  brands: [],
  attributes: {},
  flagged: true,
  source: 'ai',
};

describe('AssistantView', () => {
  it('empty: guidance, examples, disabled Understand, welcome pose bubble', () => {
    const html = view();
    expect(html).toContain('What do you need today?');
    expect(html).toContain('Start typing, or tap an example below.');
    expect(html).toContain('Demo list');
    expect(html).toContain('Idol and kurta');
    expect(html).toContain('Tech accessories');
    expect(html).toContain("Tell me what you&#x27;re shopping for!");
    expect(buttonTag(html, 'Understand my list')).toContain('disabled');
    expect(buttonTag(html, 'Use demo list')).not.toContain('disabled');
  });

  it('with text: Understand is enabled and the text is in the textarea', () => {
    const html = view({ draft: DEMO_PROMPT });
    expect(buttonTag(html, 'Understand my list')).not.toContain('disabled');
    expect(html).toContain('Bix will split this into items you can check on the next screen.');
    expect(html).toContain('maxLength="1000"');
  });

  it('loading: shows the working row, locks the controls and uses the thinking bubble', () => {
    const html = view({ draft: 'shoes', snapshot: { ...IDLE, phase: 'loading' } });
    expect(html).toContain('Bix is reading your list…');
    expect(html).toContain('Thinking… splitting your list into items.');
    expect(html).not.toContain('Understand my list');
    expect(html).toMatch(/<textarea[^>]*disabled/);
  });

  it('clarifying: shows question n of 2 with the item name, an answer field and Skip', () => {
    const html = view({
      draft: 'a gift',
      snapshot: {
        ...IDLE,
        phase: 'clarifying',
        question: { itemId: 'item-1', itemName: 'Gift', text: 'Who is it for?', round: 1 },
      },
    });
    expect(html).toContain('Question 1 of 2');
    expect(html).toContain('Gift');
    expect(html).toContain('Who is it for?');
    expect(html).toContain('Answer and continue');
    expect(html).toContain('Skip question');
  });

  it('failed: keeps the text, explains, and offers Try again, manual entry and the demo list', () => {
    const html = view({ draft: 'my precious text', snapshot: { ...IDLE, phase: 'failed', failure: 'unavailable' } });
    expect(html).toContain('my precious text');
    expect(html).toContain('Your text is safe');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Try again');
    expect(html).toContain('Use demo list');
    expect(html).toContain('Add items one by one instead');
    expect(buttonTag(html, 'Try again')).not.toContain('disabled');
  });

  it('ready with unmatched items: names them and waits for Continue', () => {
    const html = view({
      draft: 'shoes and pet food',
      snapshot: { ...IDLE, phase: 'ready', items: [unmatchedItem], unmatchedCount: 1 },
    });
    expect(html).toContain('One item is not in the demo catalogue');
    expect(html).toContain('&quot;Pet food&quot;');
    expect(html).toContain('Continue to my list');
  });

  it('manual entry: the switch offers the step-by-step pop-up and shows what is on the list (S12)', () => {
    const closed = view();
    expect(closed).not.toContain('Add another item');
    const open = view({ manualOpen: true, listNames: ['Running shoes'] });
    expect(open).toContain('Add another item');
    expect(open).toContain('On your list: Running shoes');
    expect(open).toContain('Continue to my list');
  });

  it('shows the AI-limits note with a More details link (S12)', () => {
    const html = view();
    expect(html).toContain('The AI in this demo is limited and can be slow');
    expect(html).toContain('More details');
  });

  it('long text shows the character count', () => {
    expect(view({ draft: 'x'.repeat(950) })).toContain('950 of 1000 characters');
  });
});
