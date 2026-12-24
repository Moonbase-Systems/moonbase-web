/**
 * Makes the media of the front page: the frames of its films, the 3D files, a picture of the Commander and the
 * layers of the Studio interface.
 *
 *   pnpm media:landing                       everything, from the best source there is (films.mjs)
 *   pnpm media:landing engine models         only the named films or parts: studio, virtualStudio, models, pictures
 *   pnpm media:landing engine=<source>       one film from this folder of PNG frames, video or picture; the choice is
 *                                            kept in media/landing.json for the next runs
 *   pnpm media:landing engine=auto           back to the best source of films.mjs
 *
 * Sources (outside the repository): $MOONBASE_LANDING_ASSETS, default ../landing-assets. Needs ffmpeg in the PATH.
 *
 * Output: media/landing/, served at /media/landing, and media/landing.json. Both are committed and travel with the site.
 * Names carry a content hash as in build.mjs.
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
const OUT = join(ROOT, 'media/landing');
const MANIFEST = join(ROOT, 'media/landing.json');
const WIDTHS = [1280, 1920];
/** Separate pictures are only for browsers that cannot decode the video by themselves, so one size is enough. */
const FRAME_WIDTHS = [1280];
const QUALITY = 55;
/** Every video starts anew this often: the scroll may ask for any frame, and it has to be decoded from there. */
const KEY_EVERY = 8;
const VIDEO_QUALITY = 21;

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
const completeGrid = (numbers, last, steps = [1, 2, 3, 4]) => {
  const there = new Set(numbers);
  for (const step of steps) {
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
  const end = last ? Math.ceil(last / step) : Math.max(0, ...byNumber.keys());
  const grid = completeGrid(byNumber.keys(), end, FILMS[name].whole ? [1] : undefined);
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

/** Writes a file under a name with its hash. */
const writeHashed = async (name, extension, data) => {
  const file = `${name}.${hashOf([data])}.${extension}`;
  await writeFile(join(OUT, file), data);
  return file;
};

const NAL = { sps: 7, delimiter: 9, key: 5 };

/** Where the units of an H.264 stream start, and what they are. */
const unitsOf = (stream) => {
  const units = [];
  for (let at = stream.indexOf('\0\0\x01', 0, 'latin1'); at >= 0; at = stream.indexOf('\0\0\x01', at + 3, 'latin1')) {
    // A start code may have one more zero in front
    units.push({ start: stream[at - 1] === 0 ? at - 1 : at, body: at + 3, type: stream[at + 3] & 31 });
  }
  return units;
};

/**
 * One film as a file that the page can cut into frames while it is still loading: the number of frames, the size of each
 * one with the highest bit set for a key frame (all in 32 bits, little endian), then the frames as H.264 (Annex B).
 */
const packVideo = (stream) => {
  const units = unitsOf(stream);
  const starts = units.filter(({ type }) => type === NAL.delimiter).map(({ start }) => start);
  const head = Buffer.alloc(4 + starts.length * 4);
  head.writeUInt32LE(starts.length, 0);
  starts.forEach((start, index) => {
    const end = starts[index + 1] ?? stream.length;
    const isKey = units.some((unit) => unit.type === NAL.key && unit.start >= start && unit.start < end);
    head.writeUInt32LE(((end - start) | (isKey ? 0x80000000 : 0)) >>> 0, 4 + index * 4);
  });
  const { body } = units.find(({ type }) => type === NAL.sps);
  return {
    data: Buffer.concat([head, stream]),
    frames: starts.length,
    codec: `avc1.${stream.subarray(body + 1, body + 4).toString('hex')}`,
  };
};

/** `keys` are frames that something jumps to: they start anew too. */
const encodeVideo = async (name, width, pictures, keys) => {
  const temporary = await mkdtemp(join(tmpdir(), 'moonbase-video-'));
  try {
    await inParallel(pictures, async (picture, index) => {
      await writeFile(join(temporary, frameName(index, 'png')), await picture(width));
    });
    const output = join(temporary, 'film.h264');
    const isKey = [`not(mod(n,${KEY_EVERY}))`, ...keys.map((key) => `eq(n,${key})`)].join('+');
    await ffmpeg(
      ...['-framerate', '24', '-i', join(temporary, '%04d.png')],
      ...['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'],
      ...['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'],
      // Without frames that wait for later ones, every frame comes out as soon as it goes in
      ...['-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(VIDEO_QUALITY), '-bf', '0', '-refs', '2'],
      ...['-g', '999', '-force_key_frames', `expr:${isKey}`, '-forced-idr', '1'],
      ...['-x264-params', 'aud=1:repeat-headers=1:scenecut=0:aq-mode=3', '-f', 'h264', output],
    );
    const { data, frames, codec } = packVideo(await readFile(output));
    if (frames !== pictures.length) throw new Error(`${name}: ${frames} frames of ${pictures.length} in the video.`);
    const { height } = await sharp(join(temporary, frameName(0, 'png'))).metadata();
    return { file: await writeHashed(`${name}-${width}`, 'bin', data), codec, width, height, bytes: data.length };
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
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

    // The page draws these frames by itself, so no codec can shift their color at a seam
    const flat = {};
    const last = frames.length - 1;
    if (film.seams?.[0]) flat[0] = film.seams[0];
    if (film.seams?.[1]) flat[last] = film.seams[1];

    // The part that repeats may have fewer frames than the render, but never one from outside of it
    const inLoop = film.loop
      ? frames.flatMap(({ number }, index) => (number >= film.loop[0] && number <= film.loop[1] ? [index] : []))
      : [];
    const cuts = film.cuts?.map((cut) => frames.findIndex(({ number }) => number >= cut));

    // This video has no transparency, so a film with a silhouette brings the picture that lies under it
    const under = film.over && (await pickSource(film.over, undefined, temporary)).frames;
    const videoFrames = frames.map(({ number }, index) => async (width) => {
      const picture = await pictureOf(index);
      if (!under) return picture.resize({ width }).png({ compressionLevel: 1 }).toBuffer();
      const { file } = under.find((frame) => frame.number === number);
      const whole = await sharp(file).toColourspace('srgb').removeAlpha().extract(box).png().toBuffer();
      const both = await sharp(whole)
        .composite([{ input: await picture.png().toBuffer() }])
        .png()
        .toBuffer();
      const height = Math.round((box.height * width) / box.width / 2) * 2;
      return sharp(both).removeAlpha().resize({ width, height, fit: 'fill' }).png({ compressionLevel: 1 }).toBuffer();
    });
    const videos = [];
    for (const width of widths) {
      // The codec takes only even sizes
      const cut = box ? Math.round((box.width * width) / sourceWidth / 2) * 2 : width;
      videos.push(await encodeVideo(name, cut, videoFrames, [...(cuts ?? []), ...inLoop.slice(0, 1)]));
    }

    const sizes = [];
    for (const width of widths.filter((width) => FRAME_WIDTHS.includes(width) || widths.length === 1)) {
      const cut = box ? Math.round((box.width * width) / sourceWidth) : width;
      const encoded = await inParallel(frames, async (_, index) =>
        flat[index]
          ? undefined
          : (await pictureOf(index))
              .resize({ width: cut })
              .avif({ quality: film.quality ?? QUALITY, effort: 4, chromaSubsampling: box ? '4:4:4' : '4:2:0' })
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

    const weights = [...videos, ...sizes]
      .map(({ width, bytes }) => `${width}px ${(bytes / 1e6).toFixed(2)} MB`)
      .join(', ');
    console.log(`${name}: ${frames.length} frames, ${weights}, from ${picked.source}`);
    return {
      ...(picked.chosen && { chosen: picked.chosen }),
      frames: frames.length,
      span: [share(frames[0].number), share(frames[last].number)],
      loop: inLoop.length > 1 ? [inLoop[0], inLoop.at(-1)] : null,
      ...(cuts && { cuts }),
      still: still ?? null,
      flat,
      ...(box && {
        box: [box.left / sourceWidth, box.top / sourceHeight, box.width / sourceWidth, box.height / sourceHeight].map(
          (value) => Number(value.toFixed(6)),
        ),
      }),
      videos,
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
