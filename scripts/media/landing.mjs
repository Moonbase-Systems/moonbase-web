/**
 * Makes the media of the front page: the frames of its films, the 3D files, a picture of the Commander and the
 * layers of the Studio interface.
 *
 *   pnpm media:landing                       everything, from the best source there is (films.mjs)
 *   pnpm media:landing launch models         only the named films or parts: studio, virtualStudio, models, pictures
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
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import prettier from 'prettier';
import sharp from 'sharp';

import { FILMS, MODELS, PICTURES, STUDIOS } from './films.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ASSETS = resolve(process.env.MOONBASE_LANDING_ASSETS ?? join(ROOT, '../landing-assets'));
const OUT = join(ROOT, '.media/landing');
const MANIFEST = join(ROOT, 'media/landing.json');
const WIDTHS = [1280, 1920];
const QUALITY = 55;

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

/**
 * The frames of a folder that make a film, or nothing while the render is not ready. A render that has every second frame
 * and is now filling the gaps counts as the film of every second frame.
 */
const completeGrid = (numbers, last) => {
  const there = new Set(numbers);
  for (const step of [1, 2, 3, 4]) {
    const grid = Array.from({ length: Math.ceil(last / step) }, (_, index) => 1 + index * step);
    if (grid.every((number) => there.has(number))) return grid;
  }
  return undefined;
};

const numberOf = (file) => Number(/(\d+)\.png$/.exec(file)?.[1]);

/** The PNG frames of a source as `{ file, number }`, a video by its order. */
const framesOf = async (name, source, { last, step = 1 }, temporary) => {
  const info = await statOf(source);
  if (!info) return undefined;
  if (!info.isDirectory()) {
    await ffmpeg('-i', source, '-vf', 'format=rgb24', '-fps_mode', 'passthrough', join(temporary, '%04d.png'));
    return (await pngsOf(temporary)).map((file, index) => ({ file: join(temporary, file), number: 1 + index * step }));
  }
  const files = await pngsOf(source);
  const byNumber = new Map(files.map((file) => [numberOf(file), join(source, file)]));
  const grid = completeGrid(byNumber.keys(), last ? Math.ceil(last / step) : Math.max(0, ...byNumber.keys()));
  if (!grid || grid.length === 0) return undefined;
  return grid.map((number) => ({ file: byNumber.get(number), number: 1 + (number - 1) * step }));
};

const pickSource = async (name, given, temporary) => {
  if (given) {
    const source = resolve(given);
    const frames = await framesOf(name, source, {}, temporary);
    if (!frames) throw new Error(`${name}: ${given} is missing or has gaps. ${name}=auto takes the best of films.mjs.`);
    return { source, frames, last: frames.at(-1).number, chosen: relative(ASSETS, source) };
  }
  for (const entry of FILMS[name].sources) {
    const source = join(ASSETS, entry.path);
    const frames = await framesOf(name, source, entry, temporary);
    if (frames) return { source, frames, last: entry.last, picture: entry.still && join(ASSETS, entry.still) };
  }
  throw new Error(`${name}: no complete source in ${ASSETS}.`);
};

/** The smallest box that holds the silhouettes of all frames, as pixels of the film, a little larger and even. */
const boxOfAlpha = async (masks, width, height) => {
  const SCALE = 8;
  const w = Math.round(width / SCALE);
  const h = Math.round(height / SCALE);
  const boxes = await inParallel(masks, async (mask) => {
    const data = await sharp(mask).resize({ width: w, height: h, fit: 'fill' }).greyscale().raw().toBuffer();
    const box = [w, h, 0, 0];
    data.forEach((value, index) => {
      if (value < 8) return;
      const x = index % w;
      const y = Math.floor(index / w);
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x + 1);
      box[3] = Math.max(box[3], y + 1);
    });
    return box;
  });
  const edge = (index, pick) => pick(...boxes.map((box) => box[index])) * SCALE;
  const left = Math.max(0, edge(0, Math.min) - SCALE);
  const top = Math.max(0, edge(1, Math.min) - SCALE);
  return {
    left,
    top,
    width: Math.min(width, edge(2, Math.max) + SCALE) - left,
    height: Math.min(height, edge(3, Math.max) + SCALE) - top,
  };
};

/** The color of a flat frame as `#rrggbb`: the page draws it by itself, so no codec can shift it at a seam. */
const flatColorOf = async (frame) => {
  const channels = (await sharp(frame).stats()).channels.slice(0, 3);
  // Grain spreads single pixels, not the whole frame
  if (channels.some(({ stdev }) => stdev > 1.4)) return undefined;
  const color = SEAM_COLORS.find((seam) => seam.every((value, index) => Math.abs(value - channels[index].mean) <= 1.5));
  return color && `#${color.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
};

/** Writes a file under a name with its hash. */
const writeHashed = async (name, extension, data) => {
  const file = `${name}.${hashOf([data])}.${extension}`;
  await writeFile(join(OUT, file), data);
  return file;
};

const buildFilm = async (name, given) => {
  const temporary = await mkdtemp(join(tmpdir(), 'moonbase-film-'));
  try {
    const film = FILMS[name];
    const picked = await pickSource(name, given, temporary);
    const total = Math.min(picked.last, film.to ?? picked.last);
    const frames = picked.frames.filter(({ number }) => number <= total);
    const length = film.to ?? film.sources[0].last ?? picked.last;
    const share = (number) => (length > 1 ? Number(((number - 1) / (length - 1)).toFixed(5)) : 0);
    const { width: sourceWidth, height: sourceHeight } = await sharp(frames[0].file).metadata();

    const masks = film.alpha && frames.map(({ number }) => join(ASSETS, film.alpha, frameName(number - 1, 'png')));
    const box = masks && (await boxOfAlpha(masks, sourceWidth, sourceHeight));
    const pictureOf = async (index) => {
      const picture = sharp(frames[index].file).toColourspace('srgb').removeAlpha();
      if (!box) return picture;
      const mask = await sharp(masks[index])
        .resize({ width: sourceWidth, height: sourceHeight, fit: 'fill' })
        .extract(box)
        .greyscale()
        .raw()
        .toBuffer();
      const raw = { width: box.width, height: box.height, channels: 1 };
      // In two steps: within one, sharp takes the alpha away after it has joined the mask
      const opaque = await picture.extract(box).png().toBuffer();
      return sharp(await sharp(opaque).joinChannel(mask, { raw }).png().toBuffer());
    };

    // Never enlarged: a small preview keeps its own size
    const widths = WIDTHS.filter((width) => width <= sourceWidth);
    if (sourceWidth < WIDTHS.at(-1) && !widths.includes(sourceWidth)) widths.push(sourceWidth);

    const colors = box ? [] : await inParallel(frames, ({ file }) => flatColorOf(file));
    const flat = Object.fromEntries(colors.flatMap((color, index) => (color ? [[index, color]] : [])));
    const last = frames.length - 1;
    // Every second frame may leave out the one that is all white
    if (film.seams?.[0]) flat[0] = film.seams[0];
    if (film.seams?.[1]) flat[last] = film.seams[1];

    const sizes = [];
    for (const width of widths) {
      const cut = box ? Math.round((box.width * width) / sourceWidth) : width;
      const encoded = await inParallel(frames, async (_, index) =>
        flat[index]
          ? undefined
          : (await pictureOf(index))
              .resize({ width: cut })
              .avif({ quality: QUALITY, effort: 4, chromaSubsampling: box ? '4:4:4' : '4:2:0' })
              .toBuffer(),
      );
      const files = encoded.flatMap((data, index) => (data ? [{ data, index }] : []));
      const folder = `${name}-${width}.${hashOf(files.map(({ data }) => data))}`;
      await mkdir(join(OUT, folder), { recursive: true });
      await Promise.all(files.map(({ data, index }) => writeFile(join(OUT, folder, frameName(index, 'avif')), data)));
      const { width: exactWidth, height } = await sharp(files[0].data).metadata();
      sizes.push({ folder, width: exactWidth, height, bytes: files.reduce((sum, { data }) => sum + data.length, 0) });
    }

    let still;
    if (film.still) {
      const nearest = frames.reduce((best, frame) =>
        Math.abs(frame.number - film.still) < Math.abs(best.number - film.still) ? frame : best,
      );
      still = await writeHashed(
        `${name}-still`,
        'webp',
        await sharp(picked.picture ?? nearest.file)
          .resize({ width: 1920, withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer(),
      );
    }

    // The part that repeats may have fewer frames than the render, but never one from outside of it
    const inLoop = film.loop
      ? frames.flatMap(({ number }, index) => (number >= film.loop[0] && number <= film.loop[1] ? [index] : []))
      : [];
    const weights = sizes.map(({ width, bytes }) => `${width}px ${(bytes / 1e6).toFixed(2)} MB`).join(', ');
    console.log(`${name}: ${frames.length} frames, ${weights}, from ${picked.source}`);
    return {
      ...(picked.chosen && { chosen: picked.chosen }),
      frames: frames.length,
      span: [share(frames[0].number), share(frames[last].number)],
      loop: inLoop.length > 1 ? [inLoop[0], inLoop.at(-1)] : null,
      still: still ?? null,
      flat,
      ...(box && {
        box: [box.left / sourceWidth, box.top / sourceHeight, box.width / sourceWidth, box.height / sourceHeight].map(
          (value) => Number(value.toFixed(6)),
        ),
      }),
      sizes,
    };
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
};

const round = (value) => Number(value.toFixed(6));

const buildStudio = async (name) => {
  const { folder, skip, film } = STUDIOS[name];
  const root = join(ASSETS, folder);
  const layout = JSON.parse(await readFile(join(root, 'uklad.json'), 'utf8'));
  const prefix = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  const layers = {};

  for (const [locale, list] of Object.entries(layout.jezyki)) {
    layers[locale] = [];
    for (const { id, plik, ostry, x, y, szerokosc: width, wysokosc: height, obraz } of list) {
      if (skip.includes(id)) continue;
      const data = await readFile(join(root, (ostry ?? plik).replace('.png', '.webp')));
      const file = await writeHashed(`${prefix}-${locale}-${id}`, 'webp', data);
      // The place of the picture in a monitor, as shares of its layer: left, top, width and height
      const picture = obraz && [
        round((obraz.x - x) / width),
        round((obraz.y - y) / height),
        round(obraz.szerokosc / width),
        round(obraz.wysokosc / height),
      ];
      layers[locale].push({ id, file, x, y, width, height, ...(picture && { picture }) });
    }
  }
  console.log(`${name}: ${Object.values(layers).flat().length} layers`);
  return {
    width: layout.szerokosc,
    height: layout.wysokosc,
    layers,
    ...(film && { film: await writeHashed(`${prefix}-film`, 'mp4', await readFile(join(root, film))) }),
  };
};

const readLines = async (path) => {
  const source = join(ASSETS, path);
  const notes = JSON.parse(await readFile(source, 'utf8'));
  const { file, scale, offset, segments, groups, occluder } = notes;
  return {
    data: await readFile(join(dirname(source), file)),
    solid: occluder && {
      data: await readFile(join(dirname(source), occluder.file)),
      vertices: occluder.vertices,
      triangles: occluder.triangles,
      indexOffset: occluder.indexOffset,
    },
    notes: { scale, offset, segments, groups: groups.map(({ id, start, count }) => ({ id, start, count })) },
  };
};

/** The hologram as a still picture, seen as the 3D model is before its first frame. */
const drawRocket = async (lines, view) => {
  const SIZE = 1440;
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const [turn, pitch, roll] = [view.turn, view.pitch, view.roll].map(radians);
  const focal = SIZE / 2 / Math.tan(radians(view.fov) / 2);
  const numbers = new Int16Array(lines.data.buffer, lines.data.byteOffset, lines.notes.segments * 6);
  const project = (start) => {
    const [x, y, z] = [0, 1, 2].map((axis) => numbers[start + axis] * lines.notes.scale + lines.notes.offset[axis]);
    const side = x * Math.cos(turn) + z * Math.sin(turn);
    const depth = z * Math.cos(turn) - x * Math.sin(turn);
    const height = (y - 0.5) * Math.cos(pitch) - depth * Math.sin(pitch);
    const near = (y - 0.5) * Math.sin(pitch) + depth * Math.cos(pitch);
    const size = focal / (view.distance - near);
    const [a, b] = [side * size, height * size];
    const right = a * Math.cos(roll) + b * Math.sin(roll);
    const down = a * Math.sin(roll) - b * Math.cos(roll);
    return `${(SIZE / 2 + right).toFixed(1)} ${(SIZE / 2 + down).toFixed(1)}`;
  };
  const path = Array.from({ length: lines.notes.segments }, (_, i) => `M${project(i * 6)}L${project(i * 6 + 3)}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><path d="${path.join('')}" fill="none" stroke="#22ff86" stroke-opacity=".85" stroke-width="2" stroke-linecap="round"/></svg>`;
  return sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
};

const buildModels = async () => {
  const { rocket, engine, car } = MODELS;
  const rocketLines = await readLines(rocket.lines);
  const engineLines = await readLines(engine.lines);
  const carLines = await readLines(car.lines);
  const { frames, aspect, near, far } = JSON.parse(await readFile(join(ASSETS, engine.camera), 'utf8'));
  const { position, quaternion, fov, object } = frames[engine.frame - 1];

  const manifest = {
    rocket: {
      lines: { file: await writeHashed('rocket-lines', 'bin', rocketLines.data), ...rocketLines.notes },
      textured: await writeHashed('rocket', 'glb', await readFile(join(ASSETS, rocket.textured))),
      still: await writeHashed('rocket-hologram', 'webp', await drawRocket(rocketLines, rocket.view)),
      view: rocket.view,
    },
    engine: {
      lines: { file: await writeHashed('engine-lines', 'bin', engineLines.data), ...engineLines.notes },
      solid: {
        file: await writeHashed('engine-solid', 'bin', engineLines.solid.data),
        vertices: engineLines.solid.vertices,
        triangles: engineLines.solid.triangles,
        indexOffset: engineLines.solid.indexOffset,
      },
      camera: { position, quaternion, fov, aspect, near, far },
      object,
    },
    car: {
      lines: { file: await writeHashed('car-lines', 'bin', carLines.data), ...carLines.notes },
      textured: await writeHashed('car', 'glb', await readFile(join(ASSETS, car.textured))),
    },
  };
  console.log('models: rocket, engine, car');
  return manifest;
};

const buildPicture = async (name, { layers, width }) => {
  const [base, ...over] = await Promise.all(
    layers.map(async (layer) => {
      const { path, at = [0, 0] } = typeof layer === 'string' ? { path: layer } : layer;
      const picture = sharp(join(ASSETS, path)).ensureAlpha();
      const size = await picture.metadata();
      const [x, y] = at;
      const moved = await picture
        .extend({
          left: Math.max(x, 0),
          right: Math.max(-x, 0),
          top: Math.max(y, 0),
          bottom: Math.max(-y, 0),
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer();
      return sharp(moved)
        .extract({ left: Math.max(-x, 0), top: Math.max(-y, 0), width: size.width, height: size.height })
        .png()
        .toBuffer();
    }),
  );
  const flat = await sharp(base)
    .composite(over.map((input) => ({ input })))
    .png()
    .toBuffer();
  const data = await sharp(flat).resize({ width, withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  const size = await sharp(data).metadata();
  return { file: await writeHashed(`picture-${name}`, 'webp', data), width: size.width, height: size.height };
};

const buildPictures = async () => {
  const names = Object.keys(PICTURES);
  const pictures = await inParallel(names, (name) => buildPicture(name, PICTURES[name]));
  console.log(`pictures: ${names.join(', ')}`);
  return Object.fromEntries(names.map((name, index) => [name, pictures[index]]));
};

/** Everything that is not a film. */
const PARTS = {
  ...Object.fromEntries(Object.keys(STUDIOS).map((name) => [name, () => buildStudio(name)])),
  models: buildModels,
  pictures: buildPictures,
};

const wanted = process.argv.slice(2).map((argument) => {
  const [name, ...path] = argument.split('=');
  if (!Object.hasOwn(PARTS, name) && !Object.hasOwn(FILMS, name)) {
    throw new Error(`Unknown film ${name}. Known: ${[...Object.keys(FILMS), ...Object.keys(PARTS)].join(', ')}.`);
  }
  return [name, path.join('=')];
});
const everything = [...Object.keys(FILMS), ...Object.keys(PARTS)];
const jobs = wanted.length > 0 ? wanted : everything.map((name) => [name, '']);

await mkdir(OUT, { recursive: true });
const previous = JSON.parse(await readFile(MANIFEST, 'utf8').catch(() => '{}'));
const manifest = {
  films: Object.fromEntries(Object.entries(previous.films ?? {}).filter(([name]) => Object.hasOwn(FILMS, name))),
  ...Object.fromEntries(Object.keys(PARTS).flatMap((name) => (previous[name] ? [[name, previous[name]]] : []))),
};

for (const [name, given] of jobs) {
  if (Object.hasOwn(PARTS, name)) manifest[name] = await PARTS[name]();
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

// What this version of the page does not name is from an older run
const named = JSON.stringify(manifest);
for (const file of await readdir(OUT)) {
  if (!named.includes(`"${file}"`)) await rm(join(OUT, file), { recursive: true, force: true });
}
