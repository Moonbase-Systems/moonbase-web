/**
 * Turns the Commander renders into web media and writes media/manifest.json.
 *
 *   pnpm media:build
 *
 * Source: $MOONBASE_COMMANDER_REF, folders renders/rev1 and web (outside git).
 * Output: .media/, served at /media and copied to the host by sync.sh. File names carry a content hash, so a file
 * never changes once it is published. The folder ends up holding exactly the files the manifest names.
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import prettier from 'prettier';
import sharp from 'sharp';

import { optimiseModel } from './optimise-model.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REF = resolve(process.env.MOONBASE_COMMANDER_REF ?? join(ROOT, '../electronics/moonbase-commander-ref'));
const RENDERS = join(REF, 'renders/rev1');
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

async function findImages() {
  const presentation = join(RENDERS, 'presentation/full');
  const boards = join(RENDERS, 'boards');
  const list = async (folder, pattern) =>
    (await readdir(folder))
      .filter((file) => pattern.test(file))
      .sort()
      .map((file) => join(folder, file));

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
  ];
}

const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;
const sum = (items, value) => items.reduce((total, item) => total + value(item), 0);

if (!existsSync(RENDERS)) {
  throw new Error(`No renders at ${RENDERS}. Set MOONBASE_COMMANDER_REF to the moonbase-commander-ref folder.`);
}

await mkdir(CACHE, { recursive: true });

const images = await mapLimit(await findImages(), buildImage);
const sequences = [await buildSequence(TURNTABLE)];
const models = await mapLimit(MODELS, buildModel);

await rm(OUT, { recursive: true, force: true });
for (const { path, data } of [...images, ...sequences, ...models].flatMap(({ outputs }) => outputs)) {
  await mkdir(dirname(join(OUT, path)), { recursive: true });
  await writeFile(join(OUT, path), data);
}

const entries = (items) => Object.fromEntries(items.map(({ name, entry }) => [name, entry]));
const manifest = { images: entries(images), models: entries(models), sequences: entries(sequences) };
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
