import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { ConfirmDialog } from './ConfirmDialog';

const noop = () => undefined;

function html(open = false) {
  return render(
    <ConfirmDialog
      open={open}
      title="Start over?"
      message="This clears your list and journey on this device."
      confirmLabel="Start over"
      cancelLabel="Cancel"
      onConfirm={noop}
      onCancel={noop}
    />,
  );
}

describe('ConfirmDialog', () => {
  it('renders a native dialog that is closed until showModal runs', () => {
    expect(html(true)).toMatch(/^<dialog /);
    expect(html(true)).not.toMatch(/<dialog[^>]* open/);
  });

  it('links the title and the message with aria-labelledby and aria-describedby', () => {
    const markup = html();
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(markup)?.[1] ?? 'missing';
    const describedBy = /aria-describedby="([^"]+)"/.exec(markup)?.[1] ?? 'missing';
    expect(markup).toContain(`<h2 class="title" id="${labelledBy}">Start over?</h2>`);
    expect(markup).toContain(`id="${describedBy}">This clears your list and journey on this device.</p>`);
    expect(labelledBy).not.toBe(describedBy);
  });

  it('shows a ghost cancel button and a primary confirm button', () => {
    const markup = html();
    expect(markup).toMatch(/<button data-dialog-cancel="true" type="button" class="btn ghost">.*Cancel/);
    expect(markup).toMatch(/<button[^>]*class="btn primary"[^>]*>.*Start over<\/span><\/button>/);
  });
});
