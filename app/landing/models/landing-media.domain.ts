export type LandingFilmId = 'commander' | 'launch' | 'docking' | 'separation' | 'engine' | 'course' | 'finale';

export type LandingFilmSize = { folder: string; width: number; height: number; bytes: number };

export type LandingFilm = {
  frames: number;
  /** The first and the last frame that repeat by themselves while the scroll stands between them. */
  loop: readonly [number, number] | null;
  still: string;
  /** Frames of one color, by index: the page draws them itself, so the seams between films are exact. */
  flat: Readonly<Record<string, string>>;
  sizes: readonly LandingFilmSize[];
};

/** Places on the film that the labels point at, as shares of its size, and the part in which the camera stands. */
export type LandingFilmNotes = { hold: readonly [number, number]; points: Readonly<Record<string, readonly number[]>> };

export type StudioLayerId =
  'podstawa' | 'kadr' | 'napis' | 'zaznaczenie' | 'opis' | 'zrodla' | 'mikser' | 'wlasciwosci' | 'pasek' | 'nadawanie';

export type StudioLayer = { id: StudioLayerId; file: string; x: number; y: number; width: number; height: number };
