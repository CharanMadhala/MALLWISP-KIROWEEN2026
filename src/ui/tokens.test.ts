/// <reference types="node" />
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const fontsCss = readFileSync(new URL('./fonts.css', import.meta.url), 'utf8');
const tokensCss = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

const approved: Record<string, string> = {
  canvas: '#FFFFFF',
  paper: '#FAF7F2',
  ink: '#111111',
  mute: '#5A5A5A',
  hairline: '#EBE6DD',
  primary: '#B7A4F5',
  'primary-soft': '#E6DEFF',
  'bix-violet': '#5F4679',
  accent: '#FF9F4A',
  route: '#2FD6E6',
  cream: '#F3DDB0',
  error: '#C0392B',
  success: '#2E7D5B',
  night: '#1B1533',
  'night-raised': '#2B1F47',
  'night-base': '#0B0816',
  'night-line': '#8C7AAA',
  'night-text': '#F4F0FF',
  'night-text-muted': '#C9BEEA',
  'cat-fashion': '#E8A0BF',
  'cat-footwear': '#7FB3E6',
  'cat-beauty': '#F4B183',
  'cat-electronics': '#8E9BEF',
  'cat-home': '#E6C86E',
  'cat-food': '#F08A6C',
  'cat-entertainment': '#B99AF0',
  'cat-services': '#9ED2C6',
  'map-bg': '#1B1533',
  'map-corridor': '#E7C3A5',
  'map-shop-floor': '#F6EBD3',
  'map-atrium': '#9CC58A',
  'map-wall': '#FFFFFF',
  'map-wall-line': '#CFC6B8',
  'map-void': '#2B1F47',
  'map-selected': '#FF9F4A',
  'map-route': '#2FD6E6',
  'border-soft': '#CFC6B8',
  'night-hairline': '#3A2E5C',
  'tint-error': '#FBE3E0',
  'tint-warning-badge': '#FFE9D4',
  'tint-ok-badge': '#DDF2E7',
  'tint-warning': '#FFF1E3',
  'tint-success': '#E3F4EA',
};

function declared(name: string): string | undefined {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(tokensCss);
  return match?.[1]?.trim();
}

describe('tokens.css colours', () => {
  it.each(Object.entries(approved))('--%s equals %s', (name, value) => {
    expect(declared(name)?.toUpperCase()).toBe(value);
  });

  it('contains no hex colour outside the approved table', () => {
    const allowed = new Set(Object.values(approved));
    const found = tokensCss.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    for (const hex of found) {
      expect(allowed.has(hex.toUpperCase())).toBe(true);
    }
  });

  it('contains no rgb, hsl or named colour functions', () => {
    expect(tokensCss).not.toMatch(/\b(rgba?|hsla?)\(/);
  });

  it('defines the map opacity values', () => {
    expect(declared('map-void-opacity')).toBe('0.6');
    expect(declared('map-faded-opacity')).toBe('0.18');
    expect(declared('map-desaturate')).toBe('0.7');
  });

  it('starts with the Plinth attribution comment and no link', () => {
    expect(tokensCss.startsWith('/* Structural pattern: Plinth by Uiverse')).toBe(true);
    expect(tokensCss).toContain('design/previews/assets/mallwisp.css');
    expect(tokensCss).not.toMatch(/@import|url\(/);
  });
});

describe('tokens.css semantic aliases and scale', () => {
  it('defines the aliases', () => {
    expect(declared('surface-page')).toBe('var(--canvas)');
    expect(declared('text-on-primary')).toBe('var(--ink)');
    expect(declared('focus-ring')).toBe('var(--bix-violet)');
    expect(declared('press-base')).toBe('var(--ink)');
  });

  it('defines the spacing, shape and motion scale', () => {
    expect(declared('s-lg')).toBe('1.5rem');
    expect(declared('s-3xl')).toBe('4.5rem');
    expect(declared('r-md')).toBe('12px');
    expect(declared('press-rest')).toBe('4px');
    expect(declared('press-hover')).toBe('6px');
    expect(declared('ease')).toBe('cubic-bezier(0.2, 0.7, 0.2, 1)');
    expect(declared('dur-press')).toBe('120ms');
    expect(declared('layout-max')).toBe('1180px');
  });

  it('has the six night overrides', () => {
    const block = /\[data-night\]\s*\{([^}]*)\}/.exec(tokensCss)?.[1] ?? '';
    for (const name of [
      'surface-page',
      'text-primary',
      'text-secondary',
      'border-quiet',
      'focus-ring',
      'press-base',
    ]) {
      expect(block).toContain(`--${name}:`);
    }
    expect(block).toContain('--surface-page: var(--night)');
    expect(block).toContain('--border-quiet: var(--night-hairline)');
    expect(block).toContain('--press-base: var(--night-base)');
  });

  it('reduces motion to 1ms', () => {
    expect(tokensCss).toMatch(/prefers-reduced-motion: reduce/);
    expect(tokensCss).toMatch(/animation-iteration-count: 1 !important/);
  });
});

describe('fonts.css', () => {
  it('has 12 woff2 font-face rules with swap and no data URI', () => {
    expect(fontsCss.match(/@font-face/g)).toHaveLength(12);
    expect(fontsCss.match(/font-display: swap/g)).toHaveLength(12);
    expect(fontsCss).not.toMatch(/data:/);
    expect(fontsCss).not.toMatch(/\.woff['")]/);
  });

  it('covers the rupee sign in the latin-ext subset', () => {
    expect(fontsCss).toContain('U+20AD-20C0');
  });
});
