import { landingMediaUrl } from '../constants/media';
import type { LandingFilm, LandingFilmSize } from '../models/landing-media.domain';
import { clamp, decodeWindow, frameToShare, loadingOrder, nearestFrame, shotOf } from '../utils/film.utils';
import { drawGrain } from './film-grain';
import type { FilmDownload } from './film-loader';

/** Decoded frames of a film on the screen: 9 of 1920×1080 are about 75 MB. The others hold only the files. */
const WINDOW = { ahead: 6, behind: 2 } as const;
const CONCURRENT_DECODES = 3;
const PASSES = [12, 4, 2, 1] as const;

export type FilmPlayerOptions = {
  canvas: HTMLCanvasElement;
  film: LandingFilm;
  size: LandingFilmSize;
  distance: () => number;
  /** Data saving: every fourth frame is enough. */
  sparse: boolean;
  /** A film with transparent parts, laid over another picture. */
  transparent?: boolean;
  /** Whether the canvas has a picture; without one the still stays on the screen. */
  onPicture?: (shown: boolean) => void;
  /** The moment that has just been drawn, 0..1 of the finished render. */
  onFrame?: (share: number) => void;
};

export const createFilmPlayer = ({
  canvas,
  film,
  size,
  distance,
  sparse,
  transparent = false,
  onPicture,
  onFrame,
}: FilmPlayerOptions) => {
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d', { alpha: transparent });
  const aborter = new AbortController();

  const files = new Map<number, Blob>();
  const bitmaps = new Map<number, ImageBitmap>();
  const decoding = new Set<number>();
  let target = 0;
  let direction: 1 | -1 = 1;
  let drawn = -1;
  let isLooping = false;
  let active = false;
  let broken = context === null;

  /* Both sides of every cut stay decoded, so the picture changes at once from any moment of a part that repeats. */
  const cutFrames = (film.cuts ?? []).flatMap((cut) => [cut, cut - 1]);
  const nearest = (isReady: (index: number) => boolean) =>
    nearestFrame(target, shotOf(target, film.frames, film.cuts), isReady);

  const flatColor = (index: number) => film.flat[index];
  const isLoaded = (index: number) => files.has(index);

  /* A codec the browser does not know, or a server without the files: the still takes over for good. */
  const giveUp = () => {
    broken = true;
    download.passes.length = 0;
    release();
    files.clear();
    onPicture?.(false);
  };

  const release = () => {
    bitmaps.forEach((bitmap) => bitmap.close());
    bitmaps.clear();
  };

  const draw = () => {
    if (!context || broken || !active) return;
    const color = flatColor(target);
    if (color) {
      if (drawn !== target) {
        context.fillStyle = color;
        context.fillRect(0, 0, canvas.width, canvas.height);
        drawn = target;
        onFrame?.(frameToShare(target, film.frames, film.span));
      }
      onPicture?.(true);
      return;
    }

    const best = nearest((index) => bitmaps.has(index));
    const bitmap = bitmaps.get(best);
    if (!bitmap) {
      // Nothing decoded yet: the last picture of this film stays, unless there has never been one.
      if (drawn < 0) onPicture?.(false);
      return;
    }
    if (best !== drawn) {
      if (transparent) context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      if (!transparent) drawGrain(context, best);
      drawn = best;
      onFrame?.(frameToShare(best, film.frames, film.span));
    }
    onPicture?.(true);
  };

  const decode = () => {
    if (!active || broken) return;
    const center = nearest(isLoaded);
    const around =
      center < 0 ? [] : decodeWindow(center, direction, film.frames, isLoaded, WINDOW, isLooping ? film.loop : null);
    const wanted = [...new Set([...around, ...cutFrames])];
    for (const [index, bitmap] of bitmaps) {
      if (wanted.includes(index)) continue;
      bitmap.close();
      bitmaps.delete(index);
    }
    for (const index of wanted) {
      if (decoding.size >= CONCURRENT_DECODES) return;
      const file = files.get(index);
      if (!file || bitmaps.has(index) || decoding.has(index)) continue;
      decoding.add(index);
      // The browser decodes a Blob away from the main thread
      createImageBitmap(file).then(
        (bitmap) => {
          decoding.delete(index);
          if (!active || broken) bitmap.close();
          else {
            bitmaps.set(index, bitmap);
            draw();
            decode();
          }
        },
        () => {
          decoding.delete(index);
          giveUp();
        },
      );
    }
  };

  const fetchFrame = async (index: number): Promise<void> => {
    try {
      const url = landingMediaUrl(`${size.folder}/${String(index + 1).padStart(4, '0')}.avif`);
      const response = await fetch(url, { signal: aborter.signal });
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      files.set(index, await response.blob());
      decode();
    } catch (error) {
      if (aborter.signal.aborted) return;
      console.warn('A frame of the front page did not load', error);
      // The first frames say whether the film is there at all; a single gap later is covered by its neighbours.
      if (files.size === 0) giveUp();
    }
  };

  const download: FilmDownload = {
    passes: loadingOrder(film.frames, PASSES)
      .slice(0, sparse ? 2 : undefined)
      .map((pass) => pass.filter((index) => !flatColor(index))),
    distance,
    fetch: fetchFrame,
  };

  return {
    download,
    /** `looping`: the film plays by itself, always forward. */
    seek: (frame: number, looping = false) => {
      const next = Math.round(clamp(frame, 0, film.frames - 1));
      isLooping = looping;
      if (next === target && drawn === target) return;
      if (next !== target) direction = looping || next > target ? 1 : -1;
      target = next;
      draw();
      decode();
    },
    /** Off the screen only the files stay in memory. */
    setActive: (value: boolean) => {
      if (active === value) return;
      active = value;
      if (active) {
        draw();
        decode();
      } else release();
    },
    dispose: () => {
      active = false;
      aborter.abort();
      release();
      files.clear();
    },
  };
};

export type FilmPlayer = ReturnType<typeof createFilmPlayer>;
