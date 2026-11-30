import { describe, expect, it } from 'vitest';

import { render } from '../render';
import { Divider } from './Divider';
import { Eyebrow } from './Eyebrow';
import { Grid } from './Grid';
import { Gutter } from './Gutter';
import { Highlight } from './Highlight';
import { Main } from './Main';
import { NightScope } from './NightScope';
import { PageFrame } from './PageFrame';
import { Row } from './Row';
import { Stack } from './Stack';

describe('layout primitives', () => {
  it('Gutter wraps children in the gutter class', () => {
    expect(render(<Gutter>x</Gutter>)).toBe('<div class="gutter">x</div>');
  });

  it('Stack maps size to a class', () => {
    expect(render(<Stack>x</Stack>)).toContain('class="stack"');
    expect(render(<Stack size="sm">x</Stack>)).toContain('stack stackSm');
    expect(render(<Stack size="lg">x</Stack>)).toContain('stack stackLg');
    expect(render(<Stack size="xl">x</Stack>)).toContain('stack stackXl');
  });

  it('Row can space its children between', () => {
    expect(render(<Row>x</Row>)).toContain('class="row"');
    expect(render(<Row between>x</Row>)).toContain('row between');
  });

  it('Grid maps columns to a class', () => {
    expect(render(<Grid columns={2}>x</Grid>)).toContain('grid grid2');
    expect(render(<Grid columns={3}>x</Grid>)).toContain('grid grid3');
    expect(render(<Grid columns={4}>x</Grid>)).toContain('grid grid4');
  });

  it('Divider renders an hr', () => {
    expect(render(<Divider />)).toBe('<hr class="divider"/>');
  });

  it('Eyebrow has plain and chip variants', () => {
    expect(render(<Eyebrow>Welcome</Eyebrow>)).toBe('<span class="eyebrow">Welcome</span>');
    expect(render(<Eyebrow variant="chip">Shared parts</Eyebrow>)).toContain('eyebrow eyebrowChip');
  });

  it('Highlight wraps a phrase', () => {
    expect(render(<Highlight>key phrase</Highlight>)).toBe('<span class="highlight">key phrase</span>');
  });

  it('NightScope sets the data-night attribute and the night class', () => {
    const html = render(<NightScope className="extra">x</NightScope>);
    expect(html).toContain('data-night=""');
    expect(html).toContain('night extra');
  });

  it('PageFrame and Main render the frame and one main landmark', () => {
    expect(render(<PageFrame>x</PageFrame>)).toBe('<div class="frame">x</div>');
    expect(render(<Main>x</Main>)).toBe('<main class="main">x</main>');
  });
});
