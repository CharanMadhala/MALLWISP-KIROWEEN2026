/// <reference lib="dom" />
// S9a (I-15): reduced motion, tap targets and focus rings on every screen, and a keyboard-only walk to /done.
import type { Page } from '@playwright/test';
import { visitPaused, visitScreens } from './quality-support';
import { expect, startButton, test } from './trip-support';

test.describe('reduced motion', () => {
  test('transitions collapse and nothing loops on any screen', async ({ page }) => {
    test.setTimeout(300_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const problems: string[] = [];
    const check = async (where: string) => {
      const found = await page.evaluate(() => {
        const out: string[] = [];
        for (const animation of document.getAnimations()) {
          const timing = animation.effect?.getComputedTiming();
          if (timing !== undefined && timing.iterations === Infinity && animation.playState === 'running') out.push(`looping animation on ${(animation.effect as KeyframeEffect).target?.className ?? '?'}`);
        }
        for (const el of document.querySelectorAll('*')) {
          const style = getComputedStyle(el);
          const longest = Math.max(...style.transitionDuration.split(',').map((d) => parseFloat(d) * (d.trim().endsWith('ms') ? 1 : 1000)));
          if (longest > 1) out.push(`transition ${style.transitionDuration} on ${el.tagName.toLowerCase()}.${String(el.getAttribute('class'))}`);
        }
        return out;
      });
      for (const item of found.slice(0, 5)) problems.push(`${where}: ${item}`);
    };
    await visitScreens(page, check);
    await visitPaused(page, check);
    expect(problems).toEqual([]);
  });
});

test.describe('tap targets', () => {
  test('visible controls are at least 44 x 44 px on a phone (inline links in text excepted)', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'Tap targets are checked at 390 px wide.');
    test.setTimeout(300_000);
    const small: string[] = [];
    const check = async (where: string) => {
      const found = await page.evaluate(() => {
        const out: string[] = [];
        const selector = 'a[href], button, input, select, textarea, summary, [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], [role="button"], [role="link"]';
        for (const el of document.querySelectorAll<HTMLElement>(selector)) {
          // A visually hidden input is operated through its label or visible box: measure that instead.
          const target = el instanceof HTMLInputElement && el.type !== 'text' && el.type !== 'search' ? (el.closest('label') ?? el.parentElement ?? el) : el;
          el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
          const rect = target.getBoundingClientRect();
          const style = getComputedStyle(target);
          if (rect.width === 0 || rect.height === 0 || style.visibility === 'hidden' || style.display === 'none') continue;
          if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]') !== null) continue;
          if (el instanceof HTMLAnchorElement && el.closest('p, li, span.body-sm') !== null && el.parentElement !== null && (el.parentElement.textContent ?? '').trim() !== (el.textContent ?? '').trim()) continue;
          // The hit area counts, not the painted box: several controls extend theirs with an invisible ::after. Probe outward
          // from each edge (1 px steps, up to 12 px) and add the distance that still lands on the control.
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const lands = (x: number, y: number) => {
            const hit = document.elementFromPoint(x, y);
            return hit !== null && target.contains(hit);
          };
          // Covered by another layer (a modal sheet, the paused veil): not operable, so not a target.
          if (!lands(cx, cy)) continue;
          const reach = (dx: number, dy: number, x: number, y: number) => {
            let d = 0;
            while (d < 12 && lands(x + dx * (d + 0.5), y + dy * (d + 0.5))) d += 1;
            return d;
          };
          const height = rect.height + reach(0, -1, cx, rect.top) + reach(0, 1, cx, rect.bottom);
          const width = rect.width + reach(-1, 0, rect.left, cy) + reach(1, 0, rect.right, cy);
          const tall = height >= 43.5;
          const wide = width >= 43.5;
          if (!tall || !wide) {
            const name = el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30) ?? el.tagName;
            out.push(`${el.tagName.toLowerCase()} "${name}" ${Math.round(rect.width)}x${Math.round(rect.height)} tall=${String(tall)} wide=${String(wide)}`);
          }
        }
        return out;
      });
      for (const item of found) small.push(`${where}: ${item}`);
    };
    await visitScreens(page, check);
    await visitPaused(page, check);
    expect(small).toEqual([]);
  });
});

/** The focus ring of the active element: width in px and its contrast against the nearest solid background. */
const focusRing = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    if (active === null || active === document.body) return null;
    const channel = (value: number) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const parse = (colour: string) => {
      const m = /rgba?\(([^)]+)\)/.exec(colour);
      if (m === null) return null;
      const [r = 0, g = 0, b = 0, a = 1] = (m[1] ?? '').split(/[ ,/]+/).filter(Boolean).map(Number);
      return { r, g, b, a };
    };
    const luminance = (c: { r: number; g: number; b: number }) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
    const background = (el: Element) => {
      for (let node: Element | null = el; node !== null; node = node.parentElement) {
        const c = parse(getComputedStyle(node).backgroundColor);
        if (c !== null && c.a >= 0.99) return c;
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    };
    // The ring may sit on the control, on a part inside it, or on the visible box beside a hidden input.
    // A field shell shows the ring around its inner input (focus-within), so the nearest ancestors count too.
    const ancestors: Element[] = [];
    for (let up = active.parentElement, n = 0; up !== null && n < 3; up = up.parentElement, n += 1) ancestors.push(up);
    const label = active.closest('label');
    const candidates = [active, ...active.querySelectorAll('*'), ...(label === null ? [] : [label, ...label.querySelectorAll('*')]), ...(active.parentElement === null ? [] : [...active.parentElement.children]), ...ancestors];
    let best: { width: number; ratio: number } | null = null;
    for (const el of candidates) {
      const style = getComputedStyle(el);
      let width = 0;
      let colour: string | null = null;
      if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) {
        width = parseFloat(style.outlineWidth);
        colour = style.outlineColor;
      } else {
        const ring = /(rgba?\([^)]+\))\s+0px\s+0px\s+0px\s+(\d+(?:\.\d+)?)px/.exec(style.boxShadow);
        if (ring !== null) {
          width = parseFloat(ring[2] ?? '0');
          colour = ring[1] ?? null;
        }
      }
      if (colour === null || width === 0) continue;
      const fg = parse(colour);
      if (fg === null) continue;
      const l1 = luminance(fg);
      const l2 = luminance(background(el.parentElement ?? el));
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (best === null || width * ratio > best.width * best.ratio) best = { width, ratio };
    }
    return best;
  });

test.describe('focus rings', () => {
  test('every control the keyboard reaches shows a ring of at least 3 px and 3:1 contrast', async ({ page }) => {
    test.setTimeout(300_000);
    const weak: string[] = [];
    const check = async (where: string) => {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.keyboard.press('Tab');
      for (let n = 0; n < 40; n += 1) {
        const label = await page.evaluate(() => {
          const el = document.activeElement;
          return el === null || el === document.body ? null : `${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)} <${el.tagName.toLowerCase()} class="${String(el.getAttribute('class'))}">`;
        });
        if (label === null) break;
        let ring = await focusRing(page);
        // Rings fade in over 180 ms; read again once the transition is over before calling it weak.
        if (ring === null || ring.width < 2.99) {
          await page.waitForTimeout(260);
          ring = await focusRing(page);
        }
        if (ring === null || ring.width < 2.99 || ring.ratio < 3) weak.push(`${where}: "${label}" ${ring === null ? 'no ring' : `${ring.width}px ${ring.ratio.toFixed(1)}:1`}`);
        await page.keyboard.press('Tab');
      }
    };
    await visitScreens(page, check);
    expect([...new Set(weak)]).toEqual([]);
  });
});

/** Tabs forward until the focused control's name matches, then presses the key. Never uses the pointer. */
async function activate(page: Page, name: RegExp, key = 'Enter') {
  const nameOf = () =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLInputElement | null;
      if (el === null || el === document.body) return '';
      const labelled = el.labels?.[0]?.textContent;
      return (el.getAttribute('aria-label') ?? labelled ?? el.textContent ?? '').trim();
    });
  for (let n = 0; n < 250; n += 1) {
    await page.keyboard.press('Tab');
    if (name.test(await nameOf())) {
      await page.keyboard.press(key);
      return;
    }
  }
  throw new Error(`The keyboard never reached a control named ${String(name)}`);
}

test.describe('keyboard only', () => {
  test('Welcome to /done completes without a pointer', async ({ page }) => {
    test.setTimeout(300_000);
    await page.goto('/');
    await activate(page, /^Start shopping$/);
    await expect(page).toHaveURL(/\/assistant$/);
    await activate(page, /^Use demo list$/);
    await expect(page).toHaveURL(/\/list$/);
    await activate(page, /^Confirm and continue$/);
    await expect(page).toHaveURL(/\/discover$/);
    await expect(page.locator('article[data-product-id]').first()).toBeVisible();
    for (let n = 0; n < 3; n += 1) {
      // Tabs use a roving tab stop: the arrow key moves to the next item.
      if (n > 0) await activate(page, /^(Running shoes|Formal shirt|Birthday gift)/, 'ArrowRight');
      await activate(page, /^Choose /);
      await expect(page.locator('article[data-product-id]').first().getByRole('button', { name: /^Chosen/ })).toBeVisible();
    }
    await activate(page, /^Continue/);
    await expect(page).toHaveURL(/\/start$/);
    await activate(page, /^Describe where you are/);
    await page.keyboard.type("I'm in the basement near pillar B12");
    await activate(page, /^Find me$/);
    await activate(page, /^Yes, this is me$/);
    await expect(page).toHaveURL(/\/planning$/);
    await activate(page, /^Skip animation$/);
    await activate(page, /^See my route$/);
    await expect(page).toHaveURL(/\/route$/);
    // The button stays blocked while the route is being recalculated; a key press then does nothing.
    await expect(startButton(page)).not.toHaveAttribute('aria-disabled', 'true');
    await activate(page, /^Start( navigation)?$/);
    await expect(page).toHaveURL(/\/navigate$/);
    await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 20_000 });
    for (let guard = 0; guard < 600 && !/\/done$/.test(page.url()); guard += 1) {
      if (/\/store\//.test(page.url())) {
        // The store screen loads on demand (S12): wait for it before tabbing.
        await expect(page.getByRole('button', { name: /^(Next destination|Finish journey)$/ })).toBeVisible();
        // S12: leaving with unticked items asks first; this flow means to go on.
        if (await page.getByRole('dialog', { name: /not ticked/ }).isVisible()) {
          await activate(page, /^(Continue|Finish)$/);
          continue;
        }
        if (await page.getByRole('button', { name: 'Store visit complete' }).isVisible()) await activate(page, /^Store visit complete$/);
        await activate(page, /^(Next destination|Finish journey)$/);
        continue;
      }
      const floor = page.getByRole('dialog', { name: /Are you on/ });
      if (await floor.isVisible().catch(() => false)) {
        await activate(page, /^Yes, I'm here$/);
        continue;
      }
      await activate(page, /^(I've reached the checkpoint|Next stop|Finish)$/);
    }
    await expect(page).toHaveURL(/\/done$/);
  });
});
