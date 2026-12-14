import { afterEach, describe, expect, it, vi } from 'vitest';

import { isRenderMode } from './render-mode';

function open(opened: string | undefined, search = '') {
  vi.stubGlobal('window', { location: { search } });
  vi.stubGlobal('performance', { getEntriesByType: () => (opened ? [{ name: opened }] : []) });
}

describe('isRenderMode', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('finds the query that the page was opened with, also while Nuxt hides it', () => {
    open('https://example.com/commander?render');
    expect(isRenderMode()).toBe(true);
  });

  it('finds the query in the current address', () => {
    open(undefined, '?render=1');
    expect(isRenderMode()).toBe(true);
  });

  it('is off without the query', () => {
    open('https://example.com/commander?theme=render');
    expect(isRenderMode()).toBe(false);
  });
});
