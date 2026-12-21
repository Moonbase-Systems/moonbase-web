export type LandingMediaId = 'separation' | 'engine' | 'translunar' | 'landing';

export type LandingImage = { src: string; width: number; height: number };

type LandingFilmFiles = { desktop: string; mobile: string };

/** Follows the scroll on a desktop and plays once on a phone, so it needs the length of the film. */
export type LandingScrubFilm = LandingFilmFiles & { mode: 'scrub'; frames: number; fps: number };

/** Repeats everywhere. */
export type LandingLoopFilm = LandingFilmFiles & { mode: 'loop' };

export type LandingFilm = LandingScrubFilm | LandingLoopFilm;

export type LandingMediaSource = {
  poster: { desktop: LandingImage; mobile: LandingImage };
  film?: LandingFilm;
};
