import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Tabs } from './Tabs';

const items = [
  { id: 'lgf', label: 'LGF' },
  { id: 'ugf', label: 'UGF' },
  { id: 'ff', label: 'FF' },
];

describe('Tabs', () => {
  it('renders a tablist with a label and one tab per item', () => {
    const html = render(<Tabs ariaLabel="Floor" items={items} selectedId="ugf" onChange={() => undefined} idPrefix="f" />);
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-label="Floor"');
    expect(html.match(/role="tab"/g)).toHaveLength(3);
    expect(html).toContain('id="f-tab-ugf"');
  });

  it('marks only the selected tab with aria-selected and keeps only it in the tab order', () => {
    const html = render(<Tabs ariaLabel="Floor" items={items} selectedId="ugf" onChange={() => undefined} />);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html.match(/aria-selected="false"/g)).toHaveLength(2);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html.match(/tabindex="-1"/g)).toHaveLength(2);
    expect(html).toMatch(/aria-selected="true"[^>]*tabindex="0"|tabindex="0"[^>]*aria-selected="true"/);
  });

  it('links each tab to its panel through aria-controls', () => {
    const html = render(
      <Tabs ariaLabel="Floor" items={items} selectedId="lgf" onChange={() => undefined} panelIdFor={(id) => `panel-${id}`} />,
    );
    expect(html).toContain('aria-controls="panel-lgf"');
    expect(html).toContain('aria-controls="panel-ff"');
  });

  it('keeps the first tab reachable when nothing is selected', () => {
    const html = render(<Tabs ariaLabel="Floor" items={items} selectedId="none" onChange={() => undefined} />);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
  });

  it('renders an empty valid tablist for no items (a caller error documented by the helper)', () => {
    const html = render(<Tabs ariaLabel="Empty" items={[]} selectedId="" onChange={() => undefined} />);
    expect(html).toContain('role="tablist"');
    expect(html).not.toContain('role="tab"');
  });
});
