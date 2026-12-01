// Performance probe for the map (roadmap I-05). Run explicitly: S3_PERF=1 npx playwright test map-perf --project=desktop
// Headless Chromium uses software GL (SwiftShader), so absolute fps is pessimistic. CPU throttling is a stated proxy only.
import { mkdirSync, writeFileSync } from 'node:fs';

import { test } from '@playwright/test';

test.skip(process.env['S3_PERF'] !== '1', 'explicit run only (S3_PERF=1)');

interface Api {
  firstFrameMs: number | null;
  probeMs: number | null;
  calls: number;
  triangles: number;
  startPanTest: (ms: number) => Promise<{ fps: number; frames: number; seconds: number }>;
}
type PerfWindow = { __mapPerf?: Api };

test('map fps while panning at 1x, 4x and 6x CPU throttle', async ({ page, browserName }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop project only');
  test.setTimeout(180_000);
  const results: Record<string, unknown>[] = [];
  const cdp = await page.context().newCDPSession(page);
  for (const rate of [1, 4, 6]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    for (const floorMode of ['stacked', 'active-only']) {
      await page.goto(`/map.html?floor=FF&mode=${floorMode}`);
      await page.waitForSelector('[data-status="ready"], [data-renderer="fallback"]', { timeout: 60_000 });
      const renderer = await page.getAttribute('[data-renderer]', 'data-renderer');
      await page.waitForTimeout(1000);
      const row = await page.evaluate(async () => {
        const api = (window as unknown as PerfWindow).__mapPerf;
        if (api === undefined) throw new Error('no __mapPerf');
        const result = await api.startPanTest(3000);
        return { firstFrameMs: api.firstFrameMs, probeMs: api.probeMs, calls: api.calls, triangles: api.triangles, ...result };
      });
      results.push({ throttle: `${rate}x`, floorMode, renderer, viewport: page.viewportSize(), ...row });
    }
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  mkdirSync('docs/testing', { recursive: true });
  writeFileSync('docs/testing/s3-perf.json', `${JSON.stringify({ browser: browserName, version: page.context().browser()?.version(), results }, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
});
