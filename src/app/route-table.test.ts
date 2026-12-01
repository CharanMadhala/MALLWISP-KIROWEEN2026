import { describe, expect, it } from 'vitest';

import { JOURNEY_STEPS } from './journey';
import {
  findRouteEntry,
  isNavigationGroup,
  isValidStoreId,
  ROUTE_TABLE,
  routeForStep,
  stepHref,
} from './route-table';

describe('Route_Table', () => {
  it('has the ten routes of the screen inventory in journey order', () => {
    expect(ROUTE_TABLE.map((entry) => entry.path)).toEqual([
      '/',
      '/assistant',
      '/list',
      '/discover',
      '/start',
      '/planning',
      '/route',
      '/navigate',
      '/store/:storeId',
      '/done',
    ]);
  });

  it('covers every journey step and never goes backwards', () => {
    const indexes = ROUTE_TABLE.map((entry) => JOURNEY_STEPS.indexOf(entry.step));
    expect(new Set(indexes).size).toBe(JOURNEY_STEPS.length);
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
  });

  it('uses the header step and variant of the screen inventory', () => {
    const summary = ROUTE_TABLE.map((entry) => `${entry.path}:${entry.headerStep}:${entry.variant}`);
    expect(summary).toEqual([
      '/:0:light',
      '/assistant:1:night',
      '/list:2:night',
      '/discover:3:night',
      '/start:4:night',
      '/planning:5:light',
      '/route:5:night',
      '/navigate:6:light',
      '/store/:storeId:6:night',
      '/done:7:light',
    ]);
  });

  it('gives every route a distinct title', () => {
    const titles = ROUTE_TABLE.map((entry) => entry.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('maps a step to a concrete URL', () => {
    expect(routeForStep('welcome')).toBe('/');
    expect(routeForStep('navigate')).toBe('/navigate');
    expect(routeForStep('done')).toBe('/done');
  });

  it('finds entries by pathname, including a store id', () => {
    expect(findRouteEntry('/list')?.step).toBe('list');
    expect(findRouteEntry('/store/placeholder-store')?.path).toBe('/store/:storeId');
    expect(findRouteEntry('/nope')).toBeUndefined();
    expect(findRouteEntry('/store/bad id')).toBeUndefined();
  });

  it('validates store ids', () => {
    expect(isValidStoreId('abc_DEF-123')).toBe(true);
    expect(isValidStoreId('')).toBe(false);
    expect(isValidStoreId('a'.repeat(64))).toBe(true);
    expect(isValidStoreId('a'.repeat(65))).toBe(false);
    expect(isValidStoreId('a/b')).toBe(false);
    expect(isValidStoreId('<script>')).toBe(false);
  });

  it('knows the navigation group', () => {
    expect(isNavigationGroup('/navigate')).toBe(true);
    expect(isNavigationGroup('/store/x')).toBe(true);
    expect(isNavigationGroup('/route')).toBe(false);
    expect(isNavigationGroup('/done')).toBe(false);
  });

  it('links a header number only when its step is complete', () => {
    expect(stepHref([], 1)).toBeUndefined();
    expect(stepHref(['welcome', 'assistant'], 1)).toBe('/assistant');
    expect(stepHref(['welcome', 'assistant'], 2)).toBeUndefined();
    expect(stepHref(JOURNEY_STEPS.slice(0, 7), 5)).toBe('/route');
    expect(stepHref(JOURNEY_STEPS.slice(0, 7), 6)).toBeUndefined();
    expect(stepHref(JOURNEY_STEPS.slice(0, 8), 6)).toBe('/navigate');
  });
});
