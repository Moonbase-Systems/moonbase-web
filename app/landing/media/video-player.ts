import { landingMediaUrl } from '../constants/media';
import type { LandingFilm, LandingFilmVideo } from '../models/landing-media.domain';
import { clamp, frameToShare, nearestFrame, shotOf } from '../utils/film.utils';
import { drawGrain } from './film-grain';
import type { FilmDownload } from './film-loader';
import type { FilmPlayer, FilmPlayerOptions } from './film-player';
import { readVideoFile, type VideoFile } from './video-file';
import { planFrames, runTo } from './video-plan';

const REACH = { ahead: 5, behind: 2 } as const;
/** Frames inside the decoder at one time: more would only be late when the scroll turns. */
const MOST_PENDING = 10;
/** Some decoders keep the last frames until they are told that nothing follows. */
const STALL = 120;
/** A file as a whole takes the place of so many small ones in the queue. */
const COST = 4;
const MOST_ERRORS = 2;

export const canPlayVideo = (): boolean => 'VideoDecoder' in window && 'EncodedVideoChunk' in window;

type VideoPlayerOptions = Omit<FilmPlayerOptions, 'size' | 'sparse'> & {
  film: LandingFilm;
  video: LandingFilmVideo;
  /** The browser cannot play it after all. */
  onFail: () => void;
};

export type VideoPlayer = FilmPlayer & {
  /** Goes on with another size of the same film once it is here. The canvas follows with the first new frame. */
  change: (video: LandingFilmVideo) => Promise<void>;
};

/** Plays a film from one video file. The browser decodes it, on the graphics card where there is one. */
export const createVideoPlayer = ({
  canvas,
  film,
  video: first,
  distance,
  transparent = false,
  onPicture,
  onFrame,
  onFail,
}: VideoPlayerOptions): VideoPlayer => {
  let video = first;
  canvas.width = video.width;
  canvas.height = video.height;
  const context = canvas.getContext('2d', { alpha: transparent });
  const aborter = new AbortController();

  let file: VideoFile | null = null;
  let decoder: VideoDecoder | null = null;
  const pictures = new Map<number, ImageBitmap>();
  /** Frames that have gone in and not come out yet. */
  const pending = new Set<number>();
  let fed = -1;
  let errors = 0;
  let stall = 0;

  let target = 0;
  let direction: 1 | -1 = 1;
  let isLooping = false;
  let drawn = -1;
  let active = false;
  let broken = false;

  const plan = () => planFrames(target, direction, film.frames, file?.isKey ?? [], REACH, isLooping ? film.loop : null);

  const closeDecoder = () => {
    window.clearTimeout(stall);
    if (decoder && decoder.state !== 'closed') decoder.close();
    decoder = null;
    pending.clear();
    fed = -1;
  };
  const release = () => {
    closeDecoder();
    pictures.forEach((picture) => picture.close());
    pictures.clear();
  };
  const giveUp = (error: unknown) => {
    if (broken) return;
    broken = true;
    aborter.abort();
    release();
    file = null;
    console.warn('A film of the front page is shown as pictures', error);
    onFail();
  };

  const draw = () => {
    if (!context || broken || !active) return;
    const color = film.flat[target];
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
    const best = nearestFrame(target, shotOf(target, film.frames, film.cuts), (index) => pictures.has(index));
    const picture = pictures.get(best);
    if (!picture) {
      // Nothing decoded yet: the last picture of this film stays, unless there has never been one
      if (drawn < 0) onPicture?.(false);
      return;
    }
    if (best !== drawn) {
      if (canvas.width !== picture.width) {
        canvas.width = picture.width;
        canvas.height = picture.height;
      }
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
      drawGrain(context, best);
      drawn = best;
      onFrame?.(frameToShare(best, film.frames, film.span));
    }
    onPicture?.(true);
  };

  /* A decoder has only a few frames of its own to give away, so each one is copied and given back at once. */
  const take = async (frame: VideoFrame, from: VideoDecoder) => {
    const index = Math.round(frame.timestamp);
    if (from !== decoder) return frame.close();
    pending.delete(index);
    errors = 0;
    if (!plan().keeps(index) || pictures.has(index)) {
      frame.close();
      return feed();
    }
    try {
      const picture = await createImageBitmap(frame);
      if (!active || broken || pictures.has(index) || !plan().keeps(index)) picture.close();
      else {
        pictures.set(index, picture);
        draw();
      }
    } finally {
      frame.close();
    }
    feed();
  };

  const openDecoder = (): VideoDecoder => {
    const opened: VideoDecoder = new VideoDecoder({
      output: (frame) => void take(frame, opened).catch(giveUp),
      error: (error) => {
        if (opened !== decoder) return;
        closeDecoder();
        errors += 1;
        if (errors > MOST_ERRORS) giveUp(error);
        else feed();
      },
    });
    opened.configure({
      codec: video.codec,
      codedWidth: video.width,
      codedHeight: video.height,
      optimizeForLatency: true,
      // The graphics card first; whatever it refuses, the processor can do
      hardwareAcceleration: errors > 0 ? 'prefer-software' : 'no-preference',
    });
    return opened;
  };

  const flush = () => {
    const stalled = decoder;
    if (!stalled || pending.size === 0) return;
    fed = -1;
    stalled.flush().then(
      () => {
        if (stalled !== decoder) return;
        pending.clear();
        feed();
      },
      () => undefined, // The decoder was closed, or its error has already been reported
    );
  };

  const feed = () => {
    if (!active || broken || !file) return;
    const { wanted, keeps } = plan();
    for (const [index, picture] of pictures) {
      if (keeps(index)) continue;
      picture.close();
      pictures.delete(index);
    }
    try {
      for (const index of wanted) {
        if (pending.size >= MOST_PENDING) break;
        if (pictures.has(index) || pending.has(index) || film.flat[index]) continue;
        const run = runTo(index, fed, file.isKey);
        const chunks = run.map((each) => file?.frame(each) ?? null);
        // The rest of the file is still on its way
        if (chunks.includes(null)) continue;
        decoder ??= openDecoder();
        run.forEach((each, order) => {
          pending.add(each);
          decoder?.decode(
            new EncodedVideoChunk({
              type: file?.isKey[each] ? 'key' : 'delta',
              timestamp: each,
              data: chunks[order] as Uint8Array<ArrayBuffer>,
            }),
          );
        });
        fed = index;
      }
    } catch (error) {
      giveUp(error);
      return;
    }
    window.clearTimeout(stall);
    if (pending.size > 0) stall = window.setTimeout(flush, STALL);
  };

  const read = async ({ codec, file: name, bytes: size }: LandingFilmVideo, onPart?: (part: VideoFile) => void) => {
    const { supported } = await VideoDecoder.isConfigSupported({ codec });
    if (!supported) throw new Error(`${codec} is not supported`);
    const response = await fetch(landingMediaUrl(name), { signal: aborter.signal });
    if (!response.ok || !response.body) throw new Error(`${response.status} ${name}`);
    const bytes = new Uint8Array(size);
    let part: VideoFile | null = null;
    let length = 0;
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes.set(value, length);
      length += value.length;
      part ??= readVideoFile(bytes, () => length);
      if (part) onPart?.(part);
    }
    if (length !== size || !part) throw new Error(`${name} is not complete`);
    return part;
  };
  const load = () =>
    read(first, (part) => {
      // Another size may have come in the meantime
      if (video !== first) return;
      file = part;
      feed();
    });

  const download: FilmDownload = {
    passes: [[0]],
    distance,
    cost: COST,
    fetch: () =>
      load().then(
        () => undefined,
        (error: unknown) => {
          if (!aborter.signal.aborted) giveUp(error);
        },
      ),
  };

  return {
    download,
    seek: (frame, looping = false) => {
      const next = Math.round(clamp(frame, 0, film.frames - 1));
      isLooping = looping;
      if (next === target && drawn === target) return;
      if (next !== target) direction = looping || next > target ? 1 : -1;
      target = next;
      draw();
      feed();
    },
    change: async (next) => {
      try {
        const smaller = await read(next);
        if (broken) return;
        closeDecoder();
        video = next;
        file = smaller;
        feed();
      } catch (error) {
        // The film goes on as it was
        if (!aborter.signal.aborted) console.warn('A smaller film of the front page did not load', error);
      }
    },
    /** Off the screen only the file stays in memory. */
    setActive: (value) => {
      if (active === value) return;
      active = value;
      if (active) {
        draw();
        feed();
      } else release();
    },
    dispose: () => {
      active = false;
      aborter.abort();
      release();
      file = null;
    },
  };
};
