import type { LandingFilmId } from '../../models/landing-media.domain';

export interface LandingFilmProps {
  film: LandingFilmId;
  /** Empty for a film that only decorates. */
  alt: string;
  /** A later film of the same section waits for this one: added to the distance, in heights of the window. */
  wait?: number;
  /** How long the part that repeats by itself takes. */
  loopSeconds?: number;
}

export interface LandingFilmEmits {
  /** The moment on the screen, 0..1 of the finished render. */
  frame: [share: number];
  /** The part that repeats by itself has started or ended. */
  loop: [isOn: boolean];
}

export { default as LandingFilm } from './LandingFilm.vue';
