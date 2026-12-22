/**
 * Makes the still pictures and the small moving shots of the front page sections.
 *
 *   pnpm media:pictures
 *
 * Sources (outside the repository): $MOONBASE_LANDING_ASSETS/layout2/img, default ../landing-assets.
 * Output: public/landing/, committed. Needs ffmpeg in the PATH.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = join(resolve(process.env.MOONBASE_LANDING_ASSETS ?? join(ROOT, '../landing-assets')), 'layout2/img');
const OUT = join(ROOT, 'public/landing');

/* Name, source and width; `quality` where the default is not enough or too much. */
const PICTURES = [
  { name: 'satellite', source: 'satelita.png', width: 600 },
  { name: 'asteroid', source: 'skala.png', width: 460 },
  { name: 'plant', source: 'k-kaktus.webp', width: 600 },
  { name: 'plant-hologram', source: 'k-kaktus-holo.webp', width: 600 },
  { name: 'program', source: 'start.jpg', width: 1600 },
  { name: 'guest', source: 'astronauta.jpg', width: 960 },
];
const SHOTS = 5;
/* The glass of the hologram (`landing-holo`): a shot without transparency weighs far less. */
const GLASS = '#07100c';

const write = async (name, image, options) => {
  const { size } = await image.webp(options).toFile(join(OUT, `${name}.webp`));
  console.log(`${name}.webp ${(size / 1024).toFixed(0)} KB`);
};

await mkdir(OUT, { recursive: true });
for (const { name, source, width } of PICTURES) {
  await write(name, sharp(join(SOURCES, source)).resize({ width, withoutEnlargement: true }), { quality: 82 });
}
/* A shot of the director as a silent film that repeats, and its first frame for when nothing should move. */
const writeShot = async (name, source) => {
  const { data, info } = await sharp(source, { animated: true })
    .flatten({ background: GLASS })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const file = join(OUT, `${name}.mp4`);
  const ffmpeg = spawn(
    'ffmpeg',
    [
      ...['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24'],
      ...['-s', `${info.width}x${info.pageHeight}`, '-r', '24', '-i', '-'],
      // H.264 wants even sides
      ...['-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28'],
      ...['-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', file],
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  ffmpeg.stdin.end(data);
  const [code] = await once(ffmpeg, 'close');
  if (code !== 0) throw new Error(`ffmpeg failed for ${name}.`);
  console.log(`${name}.mp4 ${((await stat(file)).size / 1024).toFixed(0)} KB`);
  await write(`${name}-still`, sharp(source).flatten({ background: GLASS }), { quality: 80 });
};

for (let index = 0; index < SHOTS; index += 1) {
  await writeShot(`shot-${index + 1}`, join(SOURCES, `k-film${index}.webp`));
}
