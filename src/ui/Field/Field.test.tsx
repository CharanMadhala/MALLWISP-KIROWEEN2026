import { describe, expect, it } from 'vitest';

import { Field } from './Field';
import { Input } from './Input';
import { SearchField } from './SearchField';
import { Textarea } from './Textarea';
import { render } from '../render';

describe('Field', () => {
  it('links the label to the control through htmlFor and id', () => {
    const html = render(
      <Field label="Item name" htmlFor="item" hint="Hint text">
        <Input placeholder="e.g. Shoes" />
      </Field>,
    );
    expect(html).toContain('<label class="label" for="item">Item name</label>');
    expect(html).toContain('id="item"');
    expect(html).toContain('aria-describedby="item-hint"');
    expect(html).toContain('id="item-hint"');
    expect(html).not.toContain('aria-invalid');
  });

  it('wires an error: aria-invalid, aria-describedby and a warning icon', () => {
    const html = render(
      <Field label="Budget" htmlFor="budget" hint="Ignored" error="Enter a number">
        <Input defaultValue="four k" />
      </Field>,
    );
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="budget-error"');
    expect(html).toContain('id="budget-error"');
    expect(html).toContain('Enter a number');
    expect(html).toContain('<svg');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('Ignored');
  });
});

describe('Input, SearchField and Textarea', () => {
  it('Input renders a native input and supports disabled and invalid', () => {
    const html = render(<Input disabled invalid />);
    expect(html).toContain('<input');
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-invalid="true"');
  });

  it('SearchField shows the search icon and the keyboard hint', () => {
    const html = render(<SearchField kbdHint="Ctrl K" placeholder="Where are you?" />);
    expect(html).toContain('<svg');
    expect(html).toContain('type="search"');
    expect(html).toContain('<span class="kbd">Ctrl K</span>');
  });

  it('SearchField omits the hint when none is given', () => {
    expect(render(<SearchField />)).not.toContain('kbd');
  });

  it('Textarea renders the textarea class used for the 7.5em minimum height', () => {
    const html = render(<Textarea placeholder="List" />);
    expect(html).toContain('class="textarea"');
  });
});
