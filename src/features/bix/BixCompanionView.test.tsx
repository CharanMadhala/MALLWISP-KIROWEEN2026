import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { render } from '../../ui/render';
import { BixCompanionView } from './BixCompanionView';
import { deriveCompanion } from './companion-state';
import type { CompanionCue } from './companion-state';

function view(cue: CompanionCue | undefined, extra: { surface?: 'light' | 'night'; placed?: boolean; showBubble?: boolean } = {}) {
  return render(
    <BixCompanionView
      ref={createRef()}
      companion={deriveCompanion({ pathname: '/list', paused: false, cue })}
      size={88}
      surface={extra.surface ?? 'light'}
      showBubble={extra.showBubble ?? false}
      placed={extra.placed ?? true}
      side="right"
      motion="live"
      onSpriteError={() => undefined}
    />,
  );
}

describe('BixCompanionView', () => {
  it('is hidden from assistive technology and carries the state hooks', () => {
    const html = view('thinking');
    expect(html).toContain('data-testid="bix-companion"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-bix-state="thinking"');
    expect(html).toContain('data-bix-pose="thinking"');
    expect(html).toContain('data-bix-motion="live"');
    expect(html).toContain('<img');
    expect(html).not.toContain('data-bix-sprite');
  });
  it('shows hidden placement and the bubble only when told to', () => {
    expect(view('thinking', { placed: false })).toContain('data-bix-placed="false"');
    expect(view('thinking')).not.toContain('checking the catalogue');
    expect(view('thinking', { showBubble: true })).toContain('checking the catalogue');
  });
  it('puts poses that are not night-approved on a light tile over a dark surface', () => {
    expect(view('no-match', { surface: 'night' })).toContain('data-bix-tile="true"');
    expect(view('no-match', { surface: 'light' })).toContain('data-bix-tile="false"');
    expect(view('thinking', { surface: 'night' })).toContain('data-bix-tile="false"');
  });
  it('renders the composed expressions', () => {
    expect(view('route-planning')).toContain('data-expression="route-planning"');
    expect(view('floor-transition')).toContain('data-expression="floor-transition"');
    expect(render(<BixCompanionView ref={createRef()} companion={deriveCompanion({ pathname: '/assistant', paused: false, cue: undefined })} size={56} surface="light" showBubble={false} placed side="left" motion="static" onSpriteError={() => undefined} />)).toContain('data-expression="curious"');
  });
});
