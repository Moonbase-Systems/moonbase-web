import media from '../../../media/landing.json';
import type {
  LandingEngineMedia,
  LandingFilm,
  LandingFilmId,
  LandingPicture,
  LandingRocketMedia,
  StudioLayer,
} from '../models/landing-media.domain';

/* None of these files is in git: scripts/media/landing.mjs puts them in .media and writes their names, with hashes. */
export const landingMediaUrl = (file: string): string => `/media/landing/${file}`;

/* JSON has arrays where the types have pairs, hence the steps through unknown. */
export const LANDING_FILMS = media.films as unknown as Record<LandingFilmId, LandingFilm>;
export const LANDING_MODELS = media.models as unknown as { rocket: LandingRocketMedia; engine: LandingEngineMedia };
export const LANDING_PICTURES = media.pictures as Record<'commander', LandingPicture>;

export const STUDIO_SIZE = { width: media.studio.width, height: media.studio.height };
export const STUDIO_LAYERS = media.studio.layers as unknown as Record<'pl' | 'en', readonly StudioLayer[]>;
