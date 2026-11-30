import { describe, expect, it } from 'vitest';

import { RadioGroup } from './RadioGroup';
import { render } from '../render';

const options = [
  { value: 'escalators', label: 'Escalators' },
  { value: 'lifts', label: 'Lifts' },
  { value: 'stairs', label: 'Public stairs', disabled: true },
];

describe('RadioGroup', () => {
  it('renders a fieldset with a legend and one native radio per option', () => {
    const html = render(
      <RadioGroup legend="Moving between floors" name="g" options={options} value="lifts" onChange={() => undefined} />,
    );
    expect(html).toMatch(/^<fieldset class="group">/);
    expect(html).toContain('<legend class="legend">Moving between floors</legend>');
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html.match(/name="g"/g)).toHaveLength(3);
  });

  it('checks only the option that matches value', () => {
    const html = render(
      <RadioGroup legend="L" name="g" options={options} value="lifts" onChange={() => undefined} />,
    );
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toMatch(/value="lifts"[^>]*checked=""|checked=""[^>]*value="lifts"/);
  });

  it('disables an option and applies the row layout class', () => {
    const html = render(
      <RadioGroup legend="L" name="g" options={options} value="lifts" onChange={() => undefined} layout="row" />,
    );
    expect(html).toContain('class="group row"');
    expect(html.match(/disabled=""/g)).toHaveLength(1);
  });

  it('does not add the row class in the column layout', () => {
    const html = render(
      <RadioGroup legend="L" name="g" options={options} value="lifts" onChange={() => undefined} />,
    );
    expect(html).not.toContain('row');
  });
});
