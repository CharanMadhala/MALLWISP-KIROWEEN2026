// S10 map frame-rate probe (roadmap I-15). Run explicitly:
//   S10_PERF=before npx playwright test s10-perf --project=desktop
//   S10_PERF=after  npx playwright test s10-perf --project=desktop
//   S10_PERF=before-dpr2 / after-dpr2: same, with deviceScaleFactor 2 (a phone-like pixel count; still software GL)
// PROXY, not a phone: headless Chromium, software GL (SwiftShader), CPU throttled 4x. Stacked-floors case,
// three runs, median reported. Results merge into docs/testing/s10-perf.json under "before" or "after".
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { test } from '@playwright/test';

const PHASE = process.env['S10_PERF'];
test.skip(!['before', 'after', 'before-dpr2', 'after-dpr2'].includes(PHASE ?? ''), 'explicit run only (S10_PERF=before|after|before-dpr2|after-dpr2)');
test.use({ deviceScaleFactor: PHASE?.endsWith('dpr2') === true ? 2 : 1 });

interface Api {
  firstFrameMs: number | null;
  calls: number;
  triangles: number;
  startPanTest: (ms: number) => Promise<{ fps: number; frames: number; seconds: number }>;
}
type PerfWindow = { __mapPerf?: Api };

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};

test('stacked-floors pan fps at 4x CPU throttle, median of 3 (proxy)', async ({ page, browserName }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop project only');
  test.setTimeout(240_000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const runs: { fps: number; firstFrameMs: number | null; calls: number; triangles: number }[] = [];
  let renderer: string | null = null;
  for (let i = 0; i < 3; i += 1) {
    await page.goto('/map.html?floor=FF&mode=stacked');
    await page.waitForSelector('[data-status="ready"], [data-renderer="fallback"]', { timeout: 60_000 });
    renderer = await page.getAttribute('[data-renderer]', 'data-renderer');
    await page.waitForTimeout(1000);
    const row = await page.evaluate(async () => {
      const api = (window as unknown as PerfWindow).__mapPerf;
      if (api === undefined) throw new Error('no __mapPerf');
      const result = await api.startPanTest(3000);
      return { fps: result.fps, firstFrameMs: api.firstFrameMs, calls: api.calls, triangles: api.triangles };
    });
    runs.push(row);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const summary = {
    label: 'PROXY: headless Chromium, software GL, CPU throttle 4x, stacked floors. Not a real phone.',
    renderer,
    browser: browserName,
    version: page.context().browser()?.version(),
    viewport: page.viewportSize(),
    runs,
    medianFps: median(runs.map((r) => r.fps)),
    medianFirstFrameMs: median(runs.map((r) => r.firstFrameMs ?? 0)),
    drawCalls: runs[runs.length - 1]?.calls,
    triangles: runs[runs.length - 1]?.triangles,
  };
  const file = 'docs/testing/s10-perf.json';
  mkdirSync('docs/testing', { recursive: true });
  const prior = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : {};
  writeFileSync(file, `${JSON.stringify({ ...prior, [PHASE as string]: summary }, null, 2)}\n`);
  console.log(JSON.stringify(summary, null, 2));
});
