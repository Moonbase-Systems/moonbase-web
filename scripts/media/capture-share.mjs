/**
 * Makes the pictures that appear with a shared link, 1200 × 630, one for each kind of page.
 *
 *   node scripts/media/capture-share.mjs --out <folder> [--base http://localhost:3010]
 *
 * The running site supplies the fonts, the colours, the wordmark and the renders. Text on a picture is only the
 * wordmark and a module name. The name comes from the Polish page, and both languages share the picture.
 * `pnpm media:build` picks the pictures up from the `share` folder of $MOONBASE_WEB_CAPTURES.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';

const SIZE = { width: 1200, height: 630 };
const MODULES = ['core', 'master', 'channel', 'bay', 'deck', 'encoder-deck'];

const { values } = parseArgs({
  options: {
    base: { type: 'string', default: 'http://localhost:3010' },
    out: { type: 'string' },
  },
});

if (!values.out) {
  throw new Error('Pass --out <folder>.');
}

await mkdir(values.out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SIZE, reducedMotion: 'reduce' });

/** Replaces the page with the card, built from the first picture, the wordmark and the heading of that page. */
async function capture(name, route, { product, panel } = {}) {
  await page.goto(new URL(route, values.base).href, { waitUntil: 'networkidle' });
  await page.evaluate(
    async ({ product: productName, panel: hasPanel }) => {
      const logo = document.querySelector('header a > span').cloneNode(true);
      const title = document.querySelector('h1').textContent.trim();
      const largest = [...document.querySelector('main picture').querySelectorAll('source')]
        .find((source) => source.type === 'image/webp')
        .srcset.split(', ')
        .at(-1)
        .split(' ')[0];

      const card = document.createElement('div');
      card.style.cssText = 'position:relative;display:flex;width:1200px;height:630px;overflow:hidden';

      const image = new Image();
      image.src = largest;
      await image.decode();
      image.style.cssText = 'flex:1;min-width:0;height:100%;max-width:none;object-fit:cover';

      logo.style.fontSize = hasPanel ? '42px' : '52px';
      if (productName) {
        logo.insertAdjacentHTML(
          'beforeend',
          '<span style="width:1px;height:0.857em;background:currentColor"></span><span class="font-mono uppercase tracking-label" style="font-size:0.43em"></span>',
        );
        logo.lastElementChild.textContent = productName;
      }

      if (hasPanel) {
        const text = document.createElement('div');
        text.style.cssText =
          'display:flex;flex-direction:column;justify-content:space-between;width:336px;padding:44px 36px;border-right:1px solid rgb(var(--color-line))';
        const heading = document.createElement('p');
        heading.className = 'font-light';
        heading.style.cssText = 'font-size:54px;line-height:1.05;letter-spacing:-0.02em';
        heading.textContent = title;
        text.append(logo, heading);
        card.append(text, image);
      } else {
        logo.style.cssText += ';position:absolute;left:48px;top:48px';
        card.append(image, logo);
      }

      document.body.replaceChildren(card);
      await document.fonts.ready;
    },
    { product, panel },
  );
  await page.screenshot({ path: join(values.out, `${name}.png`) });
}

await capture('home', '/');
await capture('commander', '/', { product: 'Commander' });
for (const id of MODULES) {
  await capture(id, `/commander/${id}`, { panel: true });
}

await browser.close();
