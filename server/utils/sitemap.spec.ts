import { describe, expect, it } from 'vitest';

import { CONTENT_ROUTES } from '../../config/routes';
import { buildSitemap } from './sitemap';

const BASE_URL = 'https://example.org';
const addresses = (xml: string) => [...xml.matchAll(/<loc>(.+?)<\/loc>/g)].map((match) => match[1]);

describe('buildSitemap', () => {
  it('lists every page once in each language', () => {
    const found = addresses(buildSitemap(BASE_URL, CONTENT_ROUTES));

    expect(found).toHaveLength(CONTENT_ROUTES.length * 2);
    expect(new Set(found).size).toBe(found.length);
  });

  it('writes the front page without a slash at the end, like its canonical link', () => {
    expect(addresses(buildSitemap(BASE_URL, ['/']))).toEqual([BASE_URL, `${BASE_URL}/en`]);
  });

  it('links both languages and the default one from each entry', () => {
    const xml = buildSitemap(BASE_URL, ['/commander']);

    expect(xml.match(/hreflang="pl" href="https:\/\/example\.org\/commander"/g)).toHaveLength(2);
    expect(xml.match(/hreflang="en" href="https:\/\/example\.org\/en\/commander"/g)).toHaveLength(2);
    expect(xml.match(/hreflang="x-default" href="https:\/\/example\.org\/commander"/g)).toHaveLength(2);
  });
});
