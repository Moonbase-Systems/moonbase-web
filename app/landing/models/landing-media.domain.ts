export type LandingFilmId = 'anomaly' | 'engine' | 'astronaut' | 'astronautHologram';

export type LandingFilmSize = { folder: string; width: number; height: number; bytes: number };

/** One film in one file, see scripts/media/landing.mjs. */
export type LandingFilmVideo = { file: string; codec: string; width: number; height: number; bytes: number };

export type LandingFilm = {
  frames: number;
  /**
   * The time of the first and the last frame, as shares of the finished render. A preview that has every third frame and
   * a render that has them all show the same moment for the same share.
   */
  span: readonly [number, number];
  /** The first and the last frame of the part that repeats by itself. */
  loop: readonly [number, number] | null;
  /** The first frames of the shots after the first one. A cut never borrows a picture from the other side. */
  cuts?: readonly number[];
  still: string | null;
  /** Frames of one color, by index: the page draws them itself, so the seams between films are exact. */
  flat: Readonly<Record<string, string>>;
  /** For a film cut to a part of the picture: left, top, width and height as shares of the whole. */
  box?: readonly [number, number, number, number];
  videos: readonly LandingFilmVideo[];
  /** Separate pictures, for browsers that cannot take a video apart. */
  sizes: readonly LandingFilmSize[];
};

/** Pairs of points in 16 bits: a point is the number × `scale` + `offset`. */
export type LandingLines = {
  file: string;
  scale: number;
  offset: readonly [number, number, number];
  segments: number;
};

/** The triangles that hide the lines behind them, in the same units. */
export type LandingSolid = { file: string; vertices: number; triangles: number; indexOffset: number };

export type LandingRocketMedia = {
  lines: LandingLines;
  textured: string;
  still: string;
  /** Angles in degrees, `distance` in heights of the rocket. */
  view: { turn: number; pitch: number; roll: number; distance: number; fov: number };
};

export type LandingEngineMedia = {
  lines: LandingLines;
  solid: LandingSolid;
  /** The camera of the film in the part that repeats. */
  camera: {
    position: readonly [number, number, number];
    quaternion: readonly [number, number, number, number];
    fov: number;
    aspect: number;
    near: number;
    far: number;
  };
  /** A 4×4 matrix by columns. */
  object: readonly number[];
};

/** In meters, the front towards -Z. */
export type LandingCarMedia = { lines: LandingLines; textured: string };

export type LandingPicture = { file: string; width: number; height: number };

export type StudioLayerId =
  'podstawa' | 'kadr' | 'napis' | 'zaznaczenie' | 'opis' | 'zrodla' | 'mikser' | 'wlasciwosci' | 'pasek' | 'nadawanie';

export type VirtualStudioLayerId =
  | 'podstawa'
  | 'rysunek'
  | 'plan'
  | 'nastepna'
  | 'program'
  | 'realizator'
  | 'wyscig'
  | 'sygnaly'
  | 'transmisja'
  | 'lista'
  | 'panel'
  | 'naglowek';

export type StudioLayer<Id extends string = string> = {
  id: Id;
  file: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The place of the picture in a monitor, as shares of the layer: left, top, width and height. */
  picture?: readonly [number, number, number, number];
};

/** The interface of Studio cut into layers, from the bottom to the top, in pixels of the interface. */
export type StudioMedia<Id extends string = string> = {
  width: number;
  height: number;
  layers: Readonly<Record<'pl' | 'en', readonly StudioLayer<Id>[]>>;
  /** Plays on the picture of a monitor. */
  film?: string;
};
