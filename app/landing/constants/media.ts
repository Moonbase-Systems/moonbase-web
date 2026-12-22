import media from '../../../media/landing.json';
import type {
  LandingCarMedia,
  LandingEngineMedia,
  LandingFilm,
  LandingFilmId,
  LandingPicture,
  LandingRocketMedia,
  StudioLayerId,
  StudioMedia,
  VirtualStudioLayerId,
} from '../models/landing-media.domain';

/* None of these files is in git: scripts/media/landing.mjs puts them in .media and writes their names, with hashes. */
export const landingMediaUrl = (file: string): string => `/media/landing/${file}`;

/* JSON has arrays where the types have pairs, hence the steps through unknown. */
export const LANDING_FILMS = media.films as unknown as Record<LandingFilmId, LandingFilm>;
export const LANDING_MODELS = media.models as unknown as {
  rocket: LandingRocketMedia;
  engine: LandingEngineMedia;
  car: LandingCarMedia;
};
export const LANDING_PICTURES = media.pictures as Record<'commander', LandingPicture>;

export const EDITOR_MEDIA = media.studio as unknown as StudioMedia<StudioLayerId>;
export const VIRTUAL_STUDIO_MEDIA = media.virtualStudio as unknown as StudioMedia<VirtualStudioLayerId>;
