import films from '../../../media/landing.json';
import type { LandingMediaId, LandingMediaSource } from '../models/landing-media.domain';

/* The films are not in git: scripts/media/landing.mjs puts them in .media and writes their names, with hashes. */
const filmUrl = (name: keyof typeof films) => `/media/landing/${films[name]}`;

/* A poster of a film is its first frame, so the swap to the video cannot be seen. */
const FINALE_POSTER = { src: '/landing/posters/landing.jpg', width: 1600, height: 1066 } as const;

export const LANDING_MEDIA = {
  separation: {
    poster: {
      desktop: { src: '/landing/posters/separation-1440.jpg', width: 960, height: 540 },
      mobile: { src: '/landing/posters/separation-768.jpg', width: 768, height: 432 },
    },
    film: {
      mode: 'scrub',
      desktop: filmUrl('separation-1440'),
      mobile: filmUrl('separation-768'),
      frames: 180,
      fps: 30000 / 1001,
    },
  },
  engine: {
    poster: {
      desktop: { src: '/landing/posters/engine-1440.jpg', width: 1536, height: 864 },
      mobile: { src: '/landing/posters/engine-768.jpg', width: 768, height: 432 },
    },
    film: {
      mode: 'loop',
      desktop: filmUrl('engine-1440'),
      mobile: filmUrl('engine-768'),
    },
  },
  translunar: {
    poster: {
      desktop: { src: '/landing/posters/translunar-1440.jpg', width: 1280, height: 720 },
      mobile: { src: '/landing/posters/translunar-768.jpg', width: 768, height: 432 },
    },
    film: {
      mode: 'scrub',
      desktop: filmUrl('translunar-1440'),
      mobile: filmUrl('translunar-768'),
      frames: 168,
      fps: 24,
    },
  },
  landing: { poster: { desktop: FINALE_POSTER, mobile: FINALE_POSTER } },
} as const satisfies Record<LandingMediaId, LandingMediaSource>;
