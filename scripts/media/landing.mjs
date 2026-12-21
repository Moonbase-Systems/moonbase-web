/**
 * Adds the media of the front page to the built media.
 *
 * Source (outside the repository): $MOONBASE_LANDING_FILMS, default ../landing-assets/wideo/strona.
 *
 * Output: .media/landing/, served at /media/landing, and media/landing.json, committed. File names carry a content hash
 * as in build.mjs. build.mjs empties .media, so run this after it.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import prettier from 'prettier';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCES = resolve(process.env.MOONBASE_LANDING_FILMS ?? join(ROOT, '../landing-assets/wideo/strona'));
const OUT = join(ROOT, '.media/landing');
const MANIFEST = join(ROOT, 'media/landing.json');

/** Every file the front page takes from here. They arrive encoded for the web, so they are only copied. */
const FILES = [
  'engine-768.mp4',
  'engine-1440.mp4',
  'separation-768.mp4',
  'separation-1440.mp4',
  'translunar-768.mp4',
  'translunar-1440.mp4',
];

const hashOf = (data) => createHash('sha256').update(data).digest('hex').slice(0, 10);

// Everything is read before anything is removed, so a missing source leaves the last build in place
const built = await Promise.all(
  FILES.map(async (file) => {
    const data = await readFile(join(SOURCES, file)).catch(() => {
      throw new Error(`No ${file} in ${SOURCES}. Set MOONBASE_LANDING_FILMS.`);
    });
    const extension = extname(file);
    const name = file.slice(0, -extension.length);

    return { name, path: `${name}.${hashOf(data)}${extension}`, data };
  }),
);

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await Promise.all(built.map(({ path, data }) => writeFile(join(OUT, path), data)));

const manifest = Object.fromEntries(built.map(({ name, path }) => [name, path]));
await mkdir(dirname(MANIFEST), { recursive: true });
await writeFile(
  MANIFEST,
  await prettier.format(JSON.stringify(manifest), {
    ...(await prettier.resolveConfig(MANIFEST)),
    filepath: MANIFEST,
  }),
);

console.log(`${built.length} files in .media/landing`);
