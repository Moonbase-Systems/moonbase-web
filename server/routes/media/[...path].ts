import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';

import { mediaContentType, mediaDirectory, parseRange, resolveMediaPath } from '../../utils/media';

/** File names carry a content hash, so a file never changes under its address. */
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

export default defineEventHandler(async (event) => {
  assertMethod(event, ['GET', 'HEAD']);

  const requested = getRouterParam(event, 'path', { decode: true }) ?? '';
  const file = resolveMediaPath(mediaDirectory(requested, process.env), requested);
  const type = mediaContentType(requested);
  const info = file && type ? await stat(file).catch(() => undefined) : undefined;

  if (!file || !type || !info?.isFile()) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  }

  const range = parseRange(getRequestHeader(event, 'range'), info.size);

  if (range === null) {
    setResponseHeader(event, 'Content-Range', `bytes */${info.size}`);
    throw createError({ statusCode: 416, statusMessage: 'Range Not Satisfiable' });
  }

  setResponseHeaders(event, {
    'Accept-Ranges': 'bytes',
    'Cache-Control': CACHE_CONTROL,
    'Content-Length': range ? range.end - range.start + 1 : info.size,
    'Content-Type': type,
  });

  if (range) {
    setResponseStatus(event, 206);
    setResponseHeader(event, 'Content-Range', `bytes ${range.start}-${range.end}/${info.size}`);
  }

  if (event.method === 'HEAD') {
    // An empty string, not null: h3 turns null into 204.
    return '';
  }

  return sendStream(event, createReadStream(file, range));
});
