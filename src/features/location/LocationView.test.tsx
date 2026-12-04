import { describe, expect, it } from 'vitest';
import type { Candidate } from '../../domain/location';
import { render } from '../../ui/render';
import { initialState, reduce } from './location-state';
import type { LocationState } from './location-state';
import { LocationView } from './LocationView';
import type { LocationViewProps } from './LocationView';
import { testFloors, testIndex } from './test-index';

const noop = () => undefined;
const pillar = testIndex.byId.get('LM-LGF-P-B12') as Candidate;
const lifts = [...testIndex.byId.values()].filter((c) => c.id.includes('-LIFT-') && c.floor === 'FF');

function view(state: LocationState, extra: Partial<LocationViewProps> = {}) {
  return render(
    <LocationView
      status="ready"
      state={state}
      floors={testFloors}
      options={[pillar]}
      search=""
      tapMessage={undefined}
      map={<div data-testid="map" />}
      onText={noop}
      onClear={noop}
      onFind={noop}
      onSelect={noop}
      onUseSelected={noop}
      onPick={noop}
      onConfirm={noop}
      onReject={noop}
      onManual={noop}
      onFloor={noop}
      onSearch={noop}
      onBack={noop}
      onRetry={noop}
      {...extra}
    />,
  );
}

describe('LocationView', () => {
  it('asks the prompt with the three manual and example controls and no QR, camera or microphone', () => {
    const html = view(initialState('LGF'));
    expect(html).toContain('Where are you in the mall right now?');
    expect(html).toContain('Find me');
    expect(html).toContain('Choose a landmark');
    expect(html).toContain('Tap the map');
    expect(html).toContain('near pillar B12');
    expect(html).toContain('Schematic map');
    expect(html).not.toMatch(/\bQR\b|camera|microphone/i);
    expect(html).not.toContain('Yes, this is me');
  });

  it('shows the landmark card with both actions for an exact match', () => {
    const state = reduce(initialState('LGF'), { type: 'pick', candidate: pillar });
    const html = view(state);
    expect(html).toContain('Exact match');
    expect(html).toContain('Pillar B12');
    expect(html).toContain('Yes, this is me');
    expect(html).toContain('Not right');
  });

  it('shows radio candidates with the question and a blocked button until one is selected', () => {
    const state = reduce(initialState('FF'), { type: 'resolved', resolution: { confidence: 'ambiguous', candidates: lifts, question: 'Which lift is closest to you?', needsAi: false } });
    const html = view(state);
    expect(html).toContain('Which lift is closest to you?');
    expect(html.match(/type="radio" name="start-candidate"/g)?.length).toBe(lifts.length);
    expect(html).toContain('aria-disabled="true"');
  });

  it('shows the needs-detail notice with the list, and the AI-unavailable notice with the typed text kept', () => {
    const detail = reduce(initialState('LGF'), { type: 'resolved', resolution: { confidence: 'none', candidates: [], needsAi: false } });
    expect(view(detail)).toContain("I couldn&#x27;t match that to a place");
    expect(view(detail)).toContain('Choose a nearby landmark');
    let down = reduce(initialState('LGF', 'near the thing'), { type: 'resolving' });
    down = reduce(down, { type: 'ai-failed', message: 'The assistant is unavailable. Your text is kept.' });
    const html = view(down);
    expect(html).toContain('The assistant is unavailable');
    expect(html).toContain('value="near the thing"');
    expect(html).toContain('Choose a nearby landmark');
  });

  it('shows the resolving loader and the tap help', () => {
    expect(view(reduce(initialState('LGF', 'x'), { type: 'resolving' }))).toContain('Matching your description to mall landmarks');
    expect(view(reduce(initialState('LGF'), { type: 'manual', mode: 'tap' }))).toContain('Tap the map where you are');
  });

  it('shows retry and back when the data fails to load', () => {
    const html = view(initialState('LGF'), { status: 'error' });
    expect(html).toContain('The mall map did not load');
    expect(html).toContain('Try again');
    expect(html).not.toContain('Find me');
  });
});
