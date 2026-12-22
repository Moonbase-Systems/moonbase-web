export type Star = { x: number; y: number; radius: number; /** Start of its twinkle, in seconds. */ delay: number };

export type StarField = {
  seed: number;
  count: number;
  width: number;
  height: number;
  /** Where no star may stand: the texts. */
  avoid: (x: number, y: number) => boolean;
};

const RADII = [0.8, 1, 1, 1.6];

/* mulberry32: whole numbers only, so the server and the browser draw the same sky. */
const randomOf = (seed: number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

export const makeStars = ({ seed, count, width, height, avoid }: StarField): Star[] => {
  const random = randomOf(seed);
  const between = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));
  const stars: Star[] = [];
  while (stars.length < count) {
    const x = between(10, width - 10);
    const y = between(10, height - 10);
    if (avoid(x, y)) continue;
    stars.push({
      x,
      y,
      radius: RADII[between(0, RADII.length - 1)]!,
      delay: Math.round(random() * 70) / 10,
    });
  }
  return stars;
};

/** Beside the content column of a 1440 px window. */
export const besideColumn = (x: number): boolean => x > 125 && x < 1315;

/** Clear of the title and of the cards of the first view. */
export const clearOfHero = (x: number, y: number): boolean =>
  (x > 120 && x < 820 && y > 200 && y < 680) || (y > 700 && x > 120 && x < 1310);
