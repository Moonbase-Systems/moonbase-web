/**
 * Makes the media of the front page: the frames of its films and the layers of the Studio interface.
 *
 *   pnpm media:landing                       everything, from the best source there is (films.mjs)
 *   pnpm media:landing launch                only the named films
 *   pnpm media:landing launch=<source>       one film from this folder of PNG frames, video or picture; the choice is
 *                                            kept in media/landing.json for the next runs
 *   pnpm media:landing launch=auto           back to the best source of films.mjs
 *
 * Sources (outside the repository): $MOONBASE_LANDING_ASSETS, default ../landing-assets. Needs ffmpeg in the PATH.
 *
 * Output: .media/landing/, served at /media/landing, and media/landing.json, committed. Names carry a content hash as in
 * build.mjs. build.mjs empties .media, so run this after it.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import prettier from 'prettier';
import sharp from 'sharp';

import { DOCKING, FILMS, STUDIO } from './films.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ASSETS = resolve(process.env.MOONBASE_LANDING_ASSETS ?? join(ROOT, '../landing-assets'));
const OUT = join(ROOT, '.media/landing');
const MANIFEST = join(ROOT, 'media/landing.json');
const WIDTHS = [1280, 1920];
const QUALITY = 60;

/** Colors in which one film hands over to the next. A flat frame close to one of them becomes exactly that color. */
const SEAM_COLORS = [
  [255, 255, 255],
  [5, 0, 4],
  [0, 0, 0],
];

const run = promisify(execFile);
const ffmpeg = (...args) => run('ffmpeg', ['-v', 'error', '-y', ...args]);
const statOf = (path) => stat(path).catch(() => undefined);
const frameName = (index, extension) => `${String(index + 1).padStart(4, '0')}.${extension}`;
const hashOf = (parts) => {
  const hash = createHash('sha256');
  parts.forEach((part) => hash.update(part));
  return hash.digest('hex').slice(0, 10);
};

const inParallel = async (items, work) => {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await work(items[index], index);
    }
  };
  await Promise.all(Array.from({ length: Math.max(2, Math.floor(cpus().length / 2)) }, worker));
  return results;
};

const pngsOf = async (folder) => (await readdir(folder)).filter((file) => file.endsWith('.png')).sort();

/** Says what keeps a source from being used, or nothing. A render in progress has a gap or too few frames. */
const problemOf = async (source, last) => {
  const info = await statOf(source);
  if (!info) return 'is missing';
  if (!info.isDirectory()) return undefined;

  const numbers = (await pngsOf(source)).map((file) => Number(/(\d+)\.png$/.exec(file)?.[1]));
  if (numbers.length === 0) return 'has no PNG frames';
  const step = numbers.length > 1 ? numbers[1] - numbers[0] : 1;
  if (numbers.some((number, index) => number !== numbers[0] + index * step)) return 'has a gap in its frames';
  if (last && numbers.at(-1) + step <= last) return `ends at frame ${numbers.at(-1)} of ${last}`;
  return undefined;
};

const pickSource = async (name, given) => {
  if (given) {
    const problem = await problemOf(resolve(given));
    if (problem) throw new Error(`${name}: ${given} ${problem}. ${name}=auto takes the best source of films.mjs.`);
    return { source: resolve(given), chosen: relative(ASSETS, resolve(given)) };
  }
  for (const { path, last, still } of FILMS[name].sources) {
    if (await problemOf(join(ASSETS, path), last)) continue;
    return { source: join(ASSETS, path), picture: still && join(ASSETS, still) };
  }
  throw new Error(`${name}: no complete source in ${ASSETS}.`);
};

/** 8-bit PNG frames of any source, dithered on the way down from 16 bits. */
const extract = async (source, folder) => {
  if ((await stat(source)).isDirectory()) {
    await inParallel(await pngsOf(source), (file, index) =>
      ffmpeg(
        '-i',
        join(source, file),
        '-vf',
        'scale=sws_dither=ed,format=rgb24',
        join(folder, frameName(index, 'png')),
      ),
    );
  } else {
    await ffmpeg('-i', source, '-vf', 'format=rgb24', '-fps_mode', 'passthrough', join(folder, '%04d.png'));
  }
  return (await pngsOf(folder)).map((file) => join(folder, file));
};

/** The color of a flat frame as `#rrggbb`: the page draws it by itself, so no codec can shift it at a seam. */
const flatColorOf = async (frame) => {
  const channels = (await sharp(frame).stats()).channels.slice(0, 3);
  // Grain spreads single pixels, not the whole frame
  if (channels.some(({ stdev }) => stdev > 1.4)) return undefined;
  const color = SEAM_COLORS.find((seam) => seam.every((value, index) => Math.abs(value - channels[index].mean) <= 1.5));
  return color && `#${color.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
};

const removeBuilt = async (name) => {
  for (const file of await readdir(OUT)) {
    if (file.startsWith(`${name}-`)) await rm(join(OUT, file), { recursive: true, force: true });
  }
};

const buildFilm = async (name, given) => {
  const { source, picture, chosen } = await pickSource(name, given);
  const temporary = await mkdtemp(join(tmpdir(), 'moonbase-film-'));
  try {
    const frames = await extract(source, temporary);
    const { width: sourceWidth, height: sourceHeight } = await sharp(frames[0]).metadata();
    // Never enlarged: a small preview keeps its own size
    const widths = WIDTHS.filter((width) => width <= sourceWidth);
    if (sourceWidth < WIDTHS.at(-1) && !widths.includes(sourceWidth)) widths.push(sourceWidth);

    const colors = await inParallel(frames, flatColorOf);
    const flat = Object.fromEntries(colors.flatMap((color, index) => (color ? [[index, color]] : [])));

    const { loop, seams, still: stillShare } = FILMS[name];
    const last = frames.length - 1;
    if (last > 0) {
      // Every second frame may leave out the one that is all white or all black
      if (seams?.[0]) flat[0] = seams[0];
      if (seams?.[1]) flat[last] = seams[1];
    }

    await removeBuilt(name);
    const sizes = [];
    for (const width of widths) {
      const encoded = await inParallel(frames, (frame, index) =>
        flat[index]
          ? undefined
          : sharp(frame).resize({ width }).avif({ quality: QUALITY, effort: 4, chromaSubsampling: '4:2:0' }).toBuffer(),
      );
      const files = encoded.flatMap((data, index) => (data ? [{ data, index }] : []));
      const folder = `${name}-${width}.${hashOf(files.map(({ data }) => data))}`;
      await mkdir(join(OUT, folder), { recursive: true });
      await Promise.all(files.map(({ data, index }) => writeFile(join(OUT, folder, frameName(index, 'avif')), data)));
      sizes.push({
        folder,
        width,
        height: Math.round((sourceHeight * width) / sourceWidth),
        bytes: files.reduce((sum, { data }) => sum + data.length, 0),
      });
    }

    const still = await sharp(picture ?? frames[Math.round(stillShare * last)])
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const stillFile = `${name}-still.${hashOf([still])}.webp`;
    await writeFile(join(OUT, stillFile), still);

    const weights = sizes.map(({ width, bytes }) => `${width}px ${(bytes / 1e6).toFixed(2)} MB`).join(', ');
    console.log(`${name}: ${frames.length} frames, ${weights}, from ${source}`);
    return {
      ...(chosen && { chosen }),
      frames: frames.length,
      loop: loop && last > 0 ? loop.map((share) => Math.round(share * last)) : null,
      still: stillFile,
      flat,
      sizes,
    };
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
};

const buildStudio = async () => {
  const root = join(ASSETS, STUDIO.folder);
  const layout = JSON.parse(await readFile(join(root, 'uklad.json'), 'utf8'));
  const layers = {};

  await removeBuilt('studio');
  for (const [locale, list] of Object.entries(layout.jezyki)) {
    layers[locale] = [];
    for (const { id, plik, x, y, szerokosc: width, wysokosc: height } of list) {
      if (STUDIO.skip.includes(id)) continue;
      const source = join(root, plik.replace('.png', '.webp'));
      const file = `studio-${locale}-${basename(source, '.webp')}.${hashOf([await readFile(source)])}.webp`;
      await cp(source, join(OUT, file));
      layers[locale].push({ id, file, x, y, width, height });
    }
  }
  console.log(`studio: ${Object.values(layers).flat().length} layers`);
  return { width: layout.szerokosc, height: layout.wysokosc, layers };
};

/** Where the labels of the Commander point, and the part of its film in which the camera stands. */
const buildDocking = async () => {
  const { widok_stoi: hold, kadr, punkty } = JSON.parse(await readFile(join(ASSETS, DOCKING.notes), 'utf8'));
  const share = (value, size) => Number((value / size).toFixed(4));
  return {
    hold: hold.map((frame) => share(frame - 1, DOCKING.frames - 1)),
    points: Object.fromEntries(
      Object.entries(punkty).map(([id, { tyl }]) => [id, tyl.map((value, axis) => share(value, kadr[axis]))]),
    ),
  };
};

const wanted = process.argv.slice(2).map((argument) => {
  const [name, ...path] = argument.split('=');
  if (name !== 'studio' && !Object.hasOwn(FILMS, name)) {
    throw new Error(`Unknown film ${name}. Known: ${[...Object.keys(FILMS), 'studio'].join(', ')}.`);
  }
  return [name, path.join('=')];
});
const jobs = wanted.length > 0 ? wanted : [...Object.keys(FILMS), 'studio'].map((name) => [name, '']);

await mkdir(OUT, { recursive: true });
const previous = JSON.parse(await readFile(MANIFEST, 'utf8').catch(() => '{}'));
const manifest = { docking: await buildDocking(), films: { ...previous.films }, studio: previous.studio };

for (const [name, given] of jobs) {
  if (name === 'studio') manifest.studio = await buildStudio();
  else {
    const { chosen } = previous.films?.[name] ?? {};
    const source = given || (chosen && join(ASSETS, chosen));
    manifest.films[name] = await buildFilm(name, source === 'auto' ? undefined : source);
  }
}

await mkdir(dirname(MANIFEST), { recursive: true });
await writeFile(
  MANIFEST,
  await prettier.format(JSON.stringify(manifest), {
    ...(await prettier.resolveConfig(MANIFEST)),
    filepath: MANIFEST,
  }),
);
