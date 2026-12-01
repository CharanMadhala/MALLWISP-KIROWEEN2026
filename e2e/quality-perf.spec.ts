/// <reference lib="dom" />
// S9a (I-15): throttled-Chromium proxy for LCP and map frame rate. Run explicitly:
//   S9_PERF=1 npx playwright test quality-perf --project=mobile
// This is a PROXY, not a phone measurement: headless Chromium, CPU throttled 4x, network "Slow 4G" (1.6 Mbit/s down,
// 150 ms latency), software GL. Real mid-range phone numbers are an owner check. Writes docs/testing/s9a-perf.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from './trip-support';
import { openRoute, reachPlanning } from './trip-support';

test.skip(process.env['S9_PERF'] !== '1', 'explicit run only (S9_PERF=1)');

interface Row {
  screen: string;
  lcpMs: number | null;
}

test('LCP and map frame rate under 4x CPU and Slow 4G (proxy)', async ({ page, browserName }, info) => {
  test.skip(info.project.name !== 'mobile', 'mobile project only');
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const w = window as unknown as { __lcp: number | null };
    w.__lcp = null;
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last !== undefined) w.__lcp = last.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  const rows: Row[] = [];
  const lcp = () => page.evaluate(() => (window as unknown as { __lcp: number | null }).__lcp);
  await page.goto('/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  rows.push({ screen: 'welcome (cold, no cache)', lcpMs: await lcp() });
  await page.goto('/assistant');
  await page.waitForTimeout(1500);
  rows.push({ screen: 'assistant (redirects to welcome without a session)', lcpMs: await lcp() });

  // The route screen and the map, reached through the real journey with the throttle on.
  await reachPlanning(page);
  await openRoute(page);
  await page.reload();
  await expect(page.locator('[data-store-id]').first()).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(1500);
  rows.push({ screen: 'route summary (reload)', lcpMs: await lcp() });
  await page.getByRole('button', { name: /^Start( navigation)?$/ }).click();
  await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 60_000 });
  await page.reload();
  await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(2000);
  rows.push({ screen: 'navigation (reload, map loads lazily)', lcpMs: await lcp() });

  // Frames per second while the map is dragged for 3 s, at 1x and 4x CPU, on the same reloaded navigation screen.
  const fpsRuns: { throttle: string; renderer: string | null; frames: number; seconds: number; fps: number }[] = [];
  for (const rate of [1, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await page.reload();
    await expect(page.getByTestId('instruction')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(3000);
    const renderer = await page.locator('[data-renderer]').first().getAttribute('data-renderer').catch(() => null);
    const target = page.locator('canvas, svg[role="img"]').first();
    const box = await target.boundingBox();
    if (box === null) continue;
    await page.evaluate(() => {
      const w = window as unknown as { __frames: number; __stop: boolean };
      w.__frames = 0;
      w.__stop = false;
      const tick = () => {
        w.__frames += 1;
        if (!w.__stop) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const t0 = Date.now();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    while (Date.now() - t0 < 3000) {
      const t = (Date.now() - t0) / 3000;
      await page.mouse.move(cx + Math.sin(t * 12) * 80, cy + Math.cos(t * 12) * 40);
    }
    await page.mouse.up();
    const frames = await page.evaluate(() => {
      const w = window as unknown as { __frames: number; __stop: boolean };
      w.__stop = true;
      return w.__frames;
    });
    const seconds = (Date.now() - t0) / 1000;
    fpsRuns.push({ throttle: `${rate}x`, renderer, frames, seconds: Math.round(seconds * 10) / 10, fps: Math.round((frames / seconds) * 10) / 10 });
  }
  mkdirSync('docs/testing', { recursive: true });
  const out = {
    label: 'PROXY: headless Chromium, CPU throttle 4x, Slow 4G, software GL. Not a real phone.',
    browser: browserName,
    version: page.context().browser()?.version(),
    viewport: page.viewportSize(),
    lcp: rows,
    mapPanFps: fpsRuns,
  };
  writeFileSync('docs/testing/s9a-perf.json', `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify(out, null, 2));
});

