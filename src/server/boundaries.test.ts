import { describe, expect, it } from 'vitest';

import envExample from '../../.env.example?raw';

const domainFiles = import.meta.glob<string>('/src/domain/**/*.ts', { query: '?raw', import: 'default', eager: true });
const serverFiles = import.meta.glob<string>('/src/server/**/*.ts', { query: '?raw', import: 'default', eager: true });
const appFiles = import.meta.glob<string>(['/src/app/**/*.{ts,tsx}', '/src/ui/**/*.{ts,tsx}', '/src/gallery/**/*.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

// Built from pieces so this file does not match its own check.
const REAL_FETCH = new RegExp(`(?<![\\w.])${'fe' + 'tch'}\\s*\\(|globalThis\\.${'fe' + 'tch'}\\b|window\\.${'fe' + 'tch'}\\b`);
const NET_MODULES = /from\s+['"](?:node:)?(?:http|https|net|dns|tls|http2)['"]/;
const SELF = '/src/server/boundaries.test.ts';

describe('boundaries', () => {
  it('src/domain never imports src/server', () => {
    const offenders = Object.entries(domainFiles)
      .filter(([, text]) => /from\s+['"][^'"]*\/server\//.test(text) || /from\s+['"]\.\.?\/(?:\.\.\/)*server['"]/.test(text))
      .map(([file]) => file);
    expect(Object.keys(domainFiles).length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });

  it('the app, UI and domain never import src/server either', () => {
    const offenders = Object.entries({ ...appFiles, ...domainFiles })
      .filter(([, text]) => /from\s+['"]\.[^'"]*\/server(?:\/[^'"]*)?['"]/.test(text))
      .map(([file]) => file);
    expect(offenders).toEqual([]);
  });

  it('src/server imports no React, DOM-only or Netlify packages', () => {
    const offenders = Object.entries(serverFiles)
      .filter(([, text]) => /from\s+['"](?:react|react-dom|react-router|zustand|@netlify\/[^'"]+|@google\/[^'"]+)/.test(text))
      .map(([file]) => file);
    expect(offenders).toEqual([]);
  });

  it('no server test uses the real network', () => {
    const tests = Object.entries(serverFiles).filter(([file]) => file.endsWith('.test.ts') && file !== SELF);
    expect(tests.length).toBeGreaterThan(5);
    const offenders = tests.filter(([, text]) => REAL_FETCH.test(text) || NET_MODULES.test(text)).map(([file]) => file);
    expect(offenders).toEqual([]);
  });

  it('production server code calls fetch only inside the runtime default', () => {
    const offenders = Object.entries(serverFiles)
      .filter(([file]) => !file.endsWith('.test.ts') && file !== '/src/server/ai/runtime.ts')
      .filter(([, text]) => REAL_FETCH.test(text))
      .map(([file]) => file);
    expect(offenders).toEqual([]);
  });

  it('.env.example lists the AI variables with blank values only', () => {
    const lines = envExample.split('\n').filter((l) => /^[A-Z_]+=/.test(l));
    const names = lines.map((l) => l.split('=')[0]);
    for (const name of ['AI_PROVIDER', 'AI_MODEL', 'MALLWISP_GEMINI_API_KEY', 'LOCAL_AI_BASE_URL', 'AI_RATE_LIMIT_MAX_REQUESTS', 'AI_RATE_LIMIT_WINDOW_SECONDS']) {
      expect(names).toContain(name);
    }
    expect(lines.filter((l) => l.split('=')[1] !== '')).toEqual([]);
    expect(names.some((n) => n?.startsWith('VITE_'))).toBe(false);
  });
});
