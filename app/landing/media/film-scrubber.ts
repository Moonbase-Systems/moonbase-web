import type { LandingScrubFilm } from '../models/landing-media.domain';
import { frameToTime, progressToFrame } from '../utils/film.utils';

/* What the scroll drives: a video today, the same shape if a browser ever needs a frame sequence. */
export type FilmDriver = { seek(progress: number): void; dispose(): void };

export const createVideoScrubber = (video: HTMLVideoElement, film: LandingScrubFilm): FilmDriver => {
  let target = 0;
  let requested = -1;
  let ready = false;
  let disposed = false;

  /* One seek at a time: the newest target waits for `seeked`, the ones in between are dropped. */
  const apply = () => {
    if (!ready || video.seeking || target === requested) return;
    requested = target;
    video.currentTime = frameToTime(target, film.fps);
  };

  /*
   * Safari may not draw any frame of a film that has never played. The pause waits for the
   * playback to start, because an earlier one would reject the promise. A refusal (power saving)
   * leaves the poster in place.
   */
  const prime = () => {
    video.play().then(
      () => {
        if (disposed) return;
        video.pause();
        ready = true;
        apply();
      },
      () => undefined,
    );
  };

  video.addEventListener('seeked', apply);
  if (video.readyState >= HTMLMediaElement.HAVE_METADATA) prime();
  else video.addEventListener('loadedmetadata', prime, { once: true });

  return {
    seek: (progress) => {
      target = progressToFrame(progress, film.frames);
      apply();
    },
    dispose: () => {
      disposed = true;
      video.removeEventListener('seeked', apply);
      video.removeEventListener('loadedmetadata', prime);
    },
  };
};
