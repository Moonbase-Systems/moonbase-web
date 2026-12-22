import { LANDING_FILMS } from '../constants/media';
import { FILM_PACE, STILL_LENGTH } from '../constants/motion';
import type { LandingFilmId } from '../models/landing-media.domain';

/** Heights of the window that a film takes at its own pace. */
export const filmLength = (id: LandingFilmId): number => {
  const { frames } = LANDING_FILMS[id];
  return frames > 1 ? (frames - 1) / FILM_PACE[id] : STILL_LENGTH;
};
