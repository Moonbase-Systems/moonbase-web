/**
 * Saves a full-page still of every route in both languages and at both reference sizes.
 *
 *   node scripts/qa/stills.mjs --out <folder> [--base http://localhost:3010] [--route /commander ...]
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];
const MODULES = ['core', 'master', 'channel', 'bay', 'deck', 'encoder-deck'];
const ALL_ROUTES = ['/', '/credits', '/security', '/commander', ...MODULES.map((id) => `/commander/${id}`)];

const { values } = parseArgs({
  options: {
    base: { type: 'string', default: 'http://localhost:3010' },
    out: { type: 'string' },
    route: { type: 'string', multiple: true, default: ALL_ROUTES },
  },
});

if (!values.out) {
  throw new Error('Pass --out <folder>.');
}

await mkdir(values.out, { recursive: true });

const browser = await chromium.launch();
const problems = [];

for (const viewport of VIEWPORTS) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });

  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(`${page.url()} console: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`${page.url()} page error: ${error.message}`));

  for (const route of values.route) {
    for (const locale of ['pl', 'en']) {
      const path = locale === 'pl' ? route : `/en${route === '/' ? '' : route}`;
      const name = `${route === '/' ? 'home' : route.slice(1).replaceAll('/', '-')}-${locale}-${viewport.width}.png`;

      const response = await page.goto(new URL(path, values.base).href, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);

      // Pictures further down load only when they come near the viewport
      await page.evaluate(async () => {
        for (const image of document.images) {
          image.loading = 'eager';
          await image.decode().catch(() => undefined);
        }
      });

      if (!response?.ok()) {
        problems.push(`${path} answered ${response?.status()}`);
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (overflow > 0) {
        problems.push(`${path} at ${viewport.width} px overflows sideways by ${overflow} px`);
      }

      await page.screenshot({ path: join(values.out, name), fullPage: true });
    }
  }

  await page.close();
}

await browser.close();

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
