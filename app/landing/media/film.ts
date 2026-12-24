import type { LandingFilmVideo } from '../models/landing-media.domain';
import { pickSize } from '../utils/film.utils';
import { hasGraphicsCard } from '../utils/graphics.utils';
import { createPace } from '../utils/pace.utils';
import { filmLoader } from './film-loader';
import { createFilmPlayer, type FilmPlayer, type FilmPlayerOptions } from './film-player';
import { canPlayVideo, createVideoPlayer } from './video-player';

type FilmOptions = Omit<FilmPlayerOptions, 'size'> & {
  /** Device pixels that the film covers. */
  width: number;
};

export type Film = Pick<FilmPlayer, 'seek' | 'setActive' | 'dispose'>;

/** Processors this small get the smaller film: it looks nearly the same and takes less than half of the work. */
const FEW_CORES = 4;
const SMALL = 1280;

/** Once the computer has not kept up with one film, all of them go on with the smaller size. */
let isSlow = false;
const slowDown = new Set<() => void>();

const watchPace = (
  isActive: () => boolean,
  small: LandingFilmVideo,
  change: (video: LandingFilmVideo) => Promise<void>,
): (() => void) => {
  const pace = createPace();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    slowDown.delete(shrink);
  };
  const shrink = () => {
    stop();
    void change(small);
  };
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (!isActive()) pace.rest();
    else if (pace.step(now)) {
      isSlow = true;
      [...slowDown].forEach((shrinkOne) => shrinkOne());
    }
  };
  slowDown.add(shrink);
  frame = requestAnimationFrame(tick);
  return stop;
};

/** A film in the queue of the page: a video, or separate pictures where the browser cannot take a video apart. */
export const openFilm = ({ width, ...options }: FilmOptions): Film => {
  const { film } = options;
  let player: FilmPlayer;
  let moment: Parameters<FilmPlayer['seek']> = [0];
  let isActive = false;
  let stopWatching: () => void = () => undefined;

  const use = (next: FilmPlayer) => {
    player = next;
    player.seek(...moment);
    player.setActive(isActive);
    filmLoader.add(player.download);
  };
  const usePictures = () => use(createFilmPlayer({ ...options, size: pickSize(film.sizes, width) }));

  if (canPlayVideo()) {
    const small = pickSize(film.videos, Math.min(width, Math.floor(SMALL * (film.box?.[2] ?? 1))));
    const isWeak = isSlow || navigator.hardwareConcurrency <= FEW_CORES || !hasGraphicsCard() || options.sparse;
    const video = isWeak ? small : pickSize(film.videos, width);
    const videoPlayer = createVideoPlayer({
      ...options,
      video,
      onFail: () => {
        stopWatching();
        filmLoader.remove(player.download);
        usePictures();
      },
    });
    use(videoPlayer);
    if (video !== small) stopWatching = watchPace(() => isActive, small, videoPlayer.change);
  } else usePictures();

  return {
    seek: (...next) => {
      moment = next;
      player.seek(...next);
    },
    setActive: (value) => {
      isActive = value;
      player.setActive(value);
    },
    dispose: () => {
      stopWatching();
      filmLoader.remove(player.download);
      player.dispose();
    },
  };
};
