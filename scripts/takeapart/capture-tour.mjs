/**
 * Films the tour of the take-apart panel from the page itself, for browsers that cannot run the panel.
 *
 *   node scripts/takeapart/capture-tour.mjs --out <folder> [--url http://localhost:3010/commander] [--width 1600]
 *
 * The page runs with `?render`: its clock stands still and this script asks for one moment after another, so the film
 * does not depend on the speed of the computer. Needs ffmpeg. Output: takeapart-tour.mp4 and takeapart-tour-poster.png.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';

const { values } = parseArgs({
  options: {
    out: { type: 'string' },
    url: { type: 'string', default: 'http://localhost:3010/commander' },
    width: { type: 'string', default: '1600' },
    fps: { type: 'string', default: '30' },
    crf: { type: 'string', default: '25' },
  },
});

if (!values.out) {
  throw new Error('Pass --out <folder>.');
}

const fps = Number(values.fps);
const video = join(values.out, 'takeapart-tour.mp4');
const poster = join(values.out, 'takeapart-tour-poster.png');
const url = new URL(values.url);

url.searchParams.set('render', '');
await mkdir(values.out, { recursive: true });

const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

await page.goto(url.href);
await page.waitForFunction(() => window.__takeApart, null, { timeout: 120_000 });

const frameAt = async (time, type) => {
  const data = await page.evaluate(
    async ([moment, format]) => {
      await window.__takeApart.show(moment);
      return document.querySelector('[data-step-tour="takeapart"] canvas').toDataURL(format, 0.96);
    },
    [time, type],
  );

  return Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
};

const length = await page.evaluate(() => window.__stepTours.takeapart.timeline.length);
const frames = Math.round(length * fps);

await writeFile(poster, await frameAt(0, 'image/png'));

const ffmpeg = spawn(
  'ffmpeg',
  [
    ...['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-'],
    ...['-vf', `scale=${values.width}:-2:flags=lanczos:out_range=tv,format=yuv420p`, '-an'],
    ...['-c:v', 'libx264', '-preset', 'slower', '-crf', values.crf, '-movflags', '+faststart', video],
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);
const finished = once(ffmpeg, 'close');

for (let frame = 0; frame < frames; frame += 1) {
  if (!ffmpeg.stdin.write(await frameAt(frame / fps, 'image/jpeg'))) {
    await once(ffmpeg.stdin, 'drain');
  }
}
ffmpeg.stdin.end();

const [code] = await finished;

await browser.close();
if (code !== 0) {
  throw new Error(`ffmpeg ended with ${code}.`);
}
console.log(`${video}  ${frames} frames, ${((await stat(video)).size / 1e6).toFixed(1)} MB`);
