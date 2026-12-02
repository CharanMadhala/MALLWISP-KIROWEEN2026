import { describe, expect, it } from 'vitest';

import { render } from '../../ui/render';
import { FacilitySheet, MoreSheet, NextSheet, RelocateSheet } from './ActionSheets';
import type { PanelModel } from './model';
import { NavigationView } from './NavigationView';
import type { NavigationViewProps } from './NavigationView';
import { StepsList } from './StepsList';
import { initialState } from '../location/location-state';

const noop = () => undefined;

const panel: PanelModel = {
  floorLabel: 'Lower Ground',
  nextStopLabel: 'Next: Nike Store · FF',
  instruction: 'Walk 30 m towards the central atrium',
  distanceLabel: '30 m to checkpoint',
  thenLabel: 'Next: Take the escalator up to First Floor',
  pose: 'pointing',
  acknowledged: false,
  stepIndex: 0,
  floorChange: undefined,
  steps: [
    { index: 0, text: 'Walk 30 m', floorShort: 'LGF', state: 'done' },
    { index: 1, text: 'Take the escalator up', floorShort: 'FF', state: 'current' },
    { index: 2, text: 'Nike Store is on your right', floorShort: 'FF', state: 'upcoming' },
  ],
  stopsLeft: 3,
  totalsLabel: '420 m · 9 min',
  arrived: undefined,
  finished: false,
};

function view(extra: Partial<NavigationViewProps> = {}) {
  return render(
    <NavigationView
      status="ready"
      message={undefined}
      panel={panel}
      paused={false}
      rerouting={false}
      notice={undefined}
      panelTab="next"
      map={<div data-testid="map" />}
      mapUnavailable={false}
      shownFilters={['lifts']}
      filtersOpen={false}
      tapping={false}
      onPanelTab={noop}
      onToggleFilter={noop}
      onToggleFilters={noop}
      onCompleted={noop}
      onReached={noop}
      onMore={noop}
      onPause={noop}
      onResume={noop}
      onContinue={noop}
      onFinish={noop}
      onCancelTap={noop}
      onBackToRoute={noop}
      onRetry={noop}
      {...extra}
    />,
  );
}

describe('NavigationView', () => {
  it('shows the instruction, the two distinct confirm buttons and the stop totals', () => {
    const html = view();
    expect(html).toContain('Walk 30 m towards the central atrium');
    expect(html).toContain("I&#x27;ve completed this instruction");
    expect(html).toContain("I&#x27;ve reached the checkpoint");
    expect(html).toContain('3 stops left');
    expect(html).toContain('420 m · 9 min');
    expect(html).toContain('Next: Nike Store · FF');
    expect(html).toContain('bix-pointing');
  });

  it('has a visually hidden h1, the honesty label and no tracking claim', () => {
    const html = view();
    expect(html).toContain('<h1');
    expect(html).toContain('Schematic map, not an official floor plan');
    expect(html).toContain('does not track you');
  });

  it('shows the steps list with done and current steps when that tab is chosen', () => {
    const html = view({ panelTab: 'steps' });
    expect(html).toContain('aria-label="Steps"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('(done)');
  });

  it('shows the acknowledgement after an instruction was completed, without moving on', () => {
    expect(view({ panel: { ...panel, acknowledged: true } })).toContain('Noted.');
  });

  it('shows the rerouting state and a notice', () => {
    const html = view({ rerouting: true, notice: { tone: 'info', text: 'Skipped Nike Store.' } });
    expect(html).toContain('Recalculating the rest of your route');
    expect(html).toContain('Skipped Nike Store.');
  });

  it('shows the paused overlay with Bix resting and a Resume action', () => {
    const html = view({ paused: true });
    expect(html).toContain('Journey paused');
    expect(html).toContain('Resume journey');
    expect(html).toContain('data-testid="paused"');
    expect(html).toContain('bix-resting');
  });

  it('shows the arrival state with Next stop, or Finish on the last stop', () => {
    const arrived = { stopName: 'Nike Store', floorName: 'First Floor', storeId: 'ST-FF-001', group: undefined, facility: false, exit: false, last: false };
    expect(view({ panel: { ...panel, arrived } })).toContain('Next stop');
    const last = view({ panel: { ...panel, arrived: { ...arrived, last: true } } });
    expect(last).toContain('Finish');
    expect(last).toContain('Store reached');
    const exit = view({ panel: { ...panel, arrived: { ...arrived, exit: true, last: true } } });
    expect(exit).toContain('Exit reached');
    expect(exit).toContain('Back to summary');
  });

  it('uses the flying Bix for a floor change', () => {
    expect(view({ panel: { ...panel, pose: 'flying' } })).toContain('bix-flying');
  });

  it('says the map is unavailable and keeps the panel and steps list', () => {
    const html = view({ mapUnavailable: true, map: null });
    expect(html).toContain('The map is not available on this device');
    expect(html).toContain('Steps list');
  });

  it('shows the facility filter button and chips, with a safety label for fire exits', () => {
    const html = view();
    expect(html).toContain('Show on map');
    expect(html).toContain('Washrooms');
    expect(html).toContain('Fire exits (safety only)');
  });

  it('shows loading, error and invalid states with a next action', () => {
    expect(view({ status: 'loading', panel: undefined })).toContain('Loading your route');
    expect(view({ status: 'error', panel: undefined })).toContain('Try again');
    const invalid = view({ status: 'invalid', panel: undefined, message: 'Your saved navigation does not match the mall data any more.' });
    expect(invalid).toContain('could not be used');
    expect(invalid).toContain('Back to my route');
  });

  it('shows the tap bar while the shopper taps the map', () => {
    expect(view({ tapping: true })).toContain('Tap the map where you are.');
  });
});

describe('StepsList', () => {
  it('says so when nothing is left', () => {
    expect(render(<StepsList steps={[]} />)).toContain('No steps left');
  });
});

describe('sheets', () => {
  it('lists every in-journey control', () => {
    const html = render(
      <MoreSheet open canChange onClose={noop} onSomewhereElse={noop} onSkip={noop} onChangeNext={noop} onFacility={noop} onPause={noop} />,
    );
    for (const label of ["I&#x27;m somewhere else", 'Skip destination', 'Change next destination', 'Add a facility stop', 'Pause journey']) {
      expect(html).toContain(label);
    }
  });

  it('disables skip and change when no stop is left', () => {
    const html = render(<MoreSheet open canChange={false} onClose={noop} onSomewhereElse={noop} onSkip={noop} onChangeNext={noop} onFacility={noop} onPause={noop} />);
    expect(html.match(/disabled=""/g)?.length).toBe(2);
  });

  it('offers the stops in the next-destination sheet and the facility types', () => {
    const next = render(
      <NextSheet open stops={[{ id: 'ST-FF-001', name: 'Nike Store', floorName: 'First Floor', facility: false }]} onClose={noop} onPick={noop} />,
    );
    expect(next).toContain('Nike Store · First Floor');
    const facility = render(
      <FacilitySheet open options={[{ type: 'washroom', label: 'Washroom', count: 10 }]} message="That stop is already on your route." onClose={noop} onAdd={noop} />,
    );
    expect(facility).toContain('Washroom');
    expect(facility).toContain('already on your route');
    expect(facility).toContain('does not count towards your 8 stores');
  });

  it('shows the three ways to say where you are', () => {
    const html = render(
      <RelocateSheet
        open
        state={initialState('FF')}
        floors={[{ id: 'FF', name: 'First Floor', shortName: 'FF' }]}
        options={[]}
        hiddenOptions={0}
        search=""
        canTap
        message={undefined}
        onText={noop}
        onFind={noop}
        onSelect={noop}
        onUseSelected={noop}
        onPick={noop}
        onConfirm={noop}
        onReject={noop}
        onManual={noop}
        onFloor={noop}
        onSearch={noop}
        onClose={noop}
      />,
    );
    expect(html).toContain('Describe what you can see');
    expect(html).toContain('Choose a nearby landmark');
    expect(html).toContain('Tap the map');
  });
});
