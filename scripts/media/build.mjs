/**
 * Turns the Commander renders into web media and writes media/manifest.json.
 *
 *   pnpm media:build
 *
 * Sources, all outside git:
 * - $MOONBASE_COMMANDER_REF, folders renders/rev1 and web: renders and the 3D model
 * - $MOONBASE_WEB_CAPTURES: videos (*.mp4), their posters (*.png) and pictures for shared links (share/*.png), all
 *   captured from the site itself
 * Output: .media/, served at /media and copied to the host by sync.sh. File names carry a content hash, so a file
 * never changes once it is published. The folder ends up holding exactly the files the manifest names.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import prettier from 'prettier';
import sharp from 'sharp';

import { optimiseModel } from './optimise-model.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REF = resolve(process.env.MOONBASE_COMMANDER_REF ?? join(ROOT, '../electronics/moonbase-commander-ref'));
const RENDERS = join(REF, 'renders/rev1');
const CAPTURES = resolve(process.env.MOONBASE_WEB_CAPTURES ?? join(ROOT, '../moonbase-web-agents/media-sources'));
const OUT = join(ROOT, '.media');
const CACHE = join(ROOT, 'node_modules/.cache/media');
const MANIFEST = join(ROOT, 'media/manifest.json');

/** Bump when a change below should encode everything again. */
const ENCODER_VERSION = 1;
const ENCODERS = {
  avif: { quality: 65 },
  webp: { quality: 80, effort: 5 },
};

/** Long edge of the encoded stills. */
const STILL_SIZES = [960, 1600, 2560];
const BOARD_SIZES = [640, 1280, 1920];

/** Not every messenger shows WebP or AVIF, so the pictures for shared links are JPEG. */
const SHARE_JPEG = { quality: 88, mozjpeg: true };

const TURNTABLE = { name: 'turntable', folder: 'presentation/full/film-dark', widths: [960, 1600], format: 'webp' };

/** Built by `cad/web/export_web.py` in the Commander repository. */
const MODELS = [{ name: 'row-b1', file: 'web/row-b1.glb' }];

// Work is spread over files, so each encode stays on one thread.
sharp.concurrency(1);

const hashOf = (...parts) => {
  const hash = createHash('sha256');
  parts.forEach((part) => hash.update(part));
  return hash.digest('hex').slice(0, 10);
};

async function mapLimit(items, task) {
  const results = new Array(items.length);
  let next = 0;

  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index], index);
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, worker));

  return results;
}

/** Encodes one size of an image, or takes it from the cache when neither the source nor the settings changed. */
async function encode(source, size, format) {
  const options = ENCODERS[format];
  const key = hashOf(source, JSON.stringify({ ENCODER_VERSION, sharp: sharp.versions, size, format, options }));
  const cached = join(CACHE, `${key}.${format}`);

  if (existsSync(cached)) {
    return readFile(cached);
  }

  const data = await sharp(source)
    .resize({ ...size, withoutEnlargement: true })
    [format](options)
    .toBuffer();
  await writeFile(`${cached}.tmp`, data);
  await rename(`${cached}.tmp`, cached);

  return data;
}

async function buildImage({ name, file, sizes }) {
  const source = await readFile(file);
  const { width, height } = await sharp(source).metadata();
  const edge = width >= height ? 'width' : 'height';
  const entry = { width, height, avif: [], webp: [] };
  const outputs = [];

  for (const size of sizes) {
    for (const format of Object.keys(ENCODERS)) {
      const data = await encode(source, { [edge]: size }, format);
      const { width: encodedWidth } = await sharp(data).metadata();
      const path = `${name}-${encodedWidth}.${hashOf(data)}.${format}`;

      entry[format].push({ file: path, width: encodedWidth });
      outputs.push({ path, data });
    }
  }

  return { name, entry, outputs };
}

/** All frames of one size share a folder, and the folder carries the hash of the whole set. */
async function buildSequence({ name, folder, widths, format }) {
  const directory = join(RENDERS, folder);
  const frames = (await readdir(directory)).filter((file) => file.endsWith('.png')).sort();
  const entry = { frames: frames.length, sizes: [] };
  const outputs = [];

  for (const width of widths) {
    const encoded = await mapLimit(frames, async (frame) =>
      encode(await readFile(join(directory, frame)), { width }, format),
    );
    const { height } = await sharp(encoded[0]).metadata();
    const path = `${name}-${width}.${hashOf(...encoded)}`;

    entry.sizes.push({
      folder: path,
      format,
      width,
      height,
      bytes: encoded.reduce((sum, data) => sum + data.length, 0),
    });
    encoded.forEach((data, index) =>
      outputs.push({ path: `${path}/${String(index).padStart(4, '0')}.${format}`, data }),
    );
  }

  return { name, entry, outputs };
}

async function buildModel({ name, file }) {
  const data = await optimiseModel(await readFile(join(REF, file)));
  const path = `${name}.${hashOf(data)}.glb`;

  return { name, entry: { file: path, bytes: data.length }, outputs: [{ path, data }] };
}

/** Videos arrive encoded for the web, so they are only copied. */
async function buildVideo(file) {
  const name = basename(file, '.mp4');
  const data = await readFile(file);
  const { stdout } = await promisify(execFile)('ffprobe', [
    ...['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json'],
    file,
  ]);
  const { width, height } = JSON.parse(stdout).streams[0];
  const path = `${name}.${hashOf(data)}.mp4`;

  return { name, entry: { file: path, width, height, bytes: data.length }, outputs: [{ path, data }] };
}

async function buildShare(file) {
  const name = basename(file, '.png');
  const data = await sharp(file).jpeg(SHARE_JPEG).toBuffer();
  const { width, height } = await sharp(data).metadata();
  const path = `share-${name}.${hashOf(data)}.jpg`;

  return { name, entry: { file: path, width, height }, outputs: [{ path, data }] };
}

const list = async (folder, pattern) =>
  (await readdir(folder))
    .filter((file) => pattern.test(file))
    .sort()
    .map((file) => join(folder, file));

const listCaptures = (pattern, folder = CAPTURES) => (existsSync(folder) ? list(folder, pattern) : []);

async function findImages() {
  const presentation = join(RENDERS, 'presentation/full');
  // Not renders/rev1/boards: those pictures show part models with third-party marks
  const boards = join(REF, 'web/boards');

  return [
    // The sheet with all variants is for print; the site shows the variants one by one.
    ...(await list(presentation, /^(?!variants-).+-dark\.png$/)).map((file) => ({
      name: basename(file, '-dark.png'),
      file,
      sizes: STILL_SIZES,
    })),
    ...(await list(boards, /-(top|bottom|3d)\.png$/)).map((file) => ({
      name: `board-${basename(file, '.png')}`,
      file,
      sizes: BOARD_SIZES,
    })),
    ...(await listCaptures(/\.png$/)).map((file) => ({ name: basename(file, '.png'), file, sizes: STILL_SIZES })),
  ];
}

const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;
const sum = (items, value) => items.reduce((total, item) => total + value(item), 0);

if (!existsSync(RENDERS)) {
  throw new Error(`No renders at ${RENDERS}. Set MOONBASE_COMMANDER_REF to the moonbase-commander-ref folder.`);
}

const videoFiles = await listCaptures(/\.mp4$/);
const shareFiles = await listCaptures(/\.png$/, join(CAPTURES, 'share'));
const known = JSON.parse(await readFile(MANIFEST, 'utf8').catch(() => '{}'));
const captured = [...videoFiles, ...shareFiles].map((file) => relative(CAPTURES, file));
const missing = [
  ...Object.keys(known.videos ?? {}).map((name) => `${name}.mp4`),
  ...Object.keys(known.share ?? {}).map((name) => join('share', `${name}.png`)),
].filter((file) => !captured.includes(file));

// Without this check the build would quietly drop a file that a page uses
if (missing.length > 0) {
  throw new Error(`No ${missing.join(', ')} in ${CAPTURES}. Set MOONBASE_WEB_CAPTURES.`);
}

await mkdir(CACHE, { recursive: true });

const images = await mapLimit(await findImages(), buildImage);
const sequences = [await buildSequence(TURNTABLE)];
const models = await mapLimit(MODELS, buildModel);
const videos = await mapLimit(videoFiles, buildVideo);
const share = await mapLimit(shareFiles, buildShare);

await rm(OUT, { recursive: true, force: true });
for (const { path, data } of [...images, ...sequences, ...models, ...videos, ...share].flatMap(
  ({ outputs }) => outputs,
)) {
  await mkdir(dirname(join(OUT, path)), { recursive: true });
  await writeFile(join(OUT, path), data);
}

const entries = (items) => Object.fromEntries(items.map(({ name, entry }) => [name, entry]));
const manifest = {
  images: entries(images),
  models: entries(models),
  sequences: entries(sequences),
  share: entries(share),
  videos: entries(videos),
};
await mkdir(dirname(MANIFEST), { recursive: true });
await writeFile(
  MANIFEST,
  await prettier.format(JSON.stringify(manifest), {
    ...(await prettier.resolveConfig(MANIFEST)),
    filepath: MANIFEST,
  }),
);

const isBoard = ({ name }) => name.startsWith('board-');
const imageBytes = (group) => sum(group, ({ outputs }) => sum(outputs, ({ data }) => data.length));
const stills = images.filter((image) => !isBoard(image));
const boards = images.filter(isBoard);

console.log(`stills  ${stills.length} images, ${megabytes(imageBytes(stills))}`);
console.log(`boards  ${boards.length} images, ${megabytes(imageBytes(boards))}`);
for (const { name, entry } of sequences) {
  for (const size of entry.sizes) {
    console.log(`${name} ${size.width} px  ${entry.frames} frames, ${megabytes(size.bytes)}`);
  }
}
for (const { name, entry } of models) {
  console.log(`${name}.glb  ${megabytes(entry.bytes)}`);
}
for (const { name, entry } of videos) {
  console.log(`${name}.mp4  ${megabytes(entry.bytes)}`);
}
console.log(`share  ${share.length} pictures, ${megabytes(imageBytes(share))}`);
