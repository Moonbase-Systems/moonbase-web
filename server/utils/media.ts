import { extname, resolve, sep } from 'node:path';

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.avif': 'image/avif',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
};

export interface ByteRange {
  start: number;
  end: number;
}

export function mediaContentType(path: string): string | undefined {
  return CONTENT_TYPES[extname(path)];
}

/** Absolute path of a requested file, or undefined when the request leaves the media directory. */
export function resolveMediaPath(directory: string, requested: string): string | undefined {
  const root = resolve(directory);
  const file = resolve(root, requested);

  return file.startsWith(root + sep) && !requested.includes('\0') ? file : undefined;
}

/**
 * Reads a `Range` header with one range. Safari plays a video only when the server answers ranges.
 * `undefined`: send the whole file. `null`: the range cannot be satisfied.
 */
export function parseRange(header: string | undefined, size: number): ByteRange | null | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? '');

  if (!match || (!match[1] && !match[2])) {
    return undefined;
  }

  const [, first, last] = match;
  const start = first ? Number(first) : Math.max(size - Number(last), 0);
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;

  return start <= end && start < size ? { start, end } : null;
}
