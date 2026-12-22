import type { LandingFilmId } from '../../models/landing-media.domain';

export interface LandingFilmProps {
  film: LandingFilmId;
  alt: string;
  /** The picture at the top of the page is part of the first view. */
  eager?: boolean;
}

export { default as LandingFilm } from './LandingFilm.vue';
