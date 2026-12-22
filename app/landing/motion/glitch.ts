/**
 * The one source of the glitches: when they come and which squares and triangles they are made of. The hologram of the
 * rocket, the engine, the astronaut and the cactus all use it.
 */
export type Random = () => number;
export type GlitchPoint = readonly [number, number];
/** Three or four corners, in shares of the box. */
export type GlitchShape = readonly GlitchPoint[];

export type GlitchLook = {
  /** Part of the box in which the shapes may appear: left, top, right, bottom. */
  area: readonly [number, number, number, number];
  /** Width of the box divided by its height. */
  aspect: number;
  /** Side of a square, as a share of the width of the box. */
  cell: number;
  clusters: number;
};

/** All times in milliseconds. */
export const GLITCH_TIMES = {
  /** The quiet between two glitches. */
  quiet: [3600, 7800],
  /** How long one set of shapes stays. */
  look: [150, 260],
  /** Sets of shapes in one glitch. Three changes within a second are the limit for flashing content. */
  looks: [1, 2],
} as const;

const TRIES = 13;
const SQUARES = 0.55;

const between = (random: Random, [from, to]: readonly [number, number]) => from + random() * (to - from);

/** Clusters of squares and triangles on a grid, each cell at most once. */
export const makeGlitchShapes = (random: Random, { area, aspect, cell, clusters }: GlitchLook): GlitchShape[] => {
  const [left, top, right, bottom] = area;
  const height = cell * aspect;
  const cells = new Map<string, GlitchShape>();

  for (let cluster = 0; cluster < clusters; cluster += 1) {
    const x = between(random, [left, right]);
    const y = between(random, [top, bottom]);
    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      const column = Math.round((x + (random() - 0.5) * cell * 6) / cell);
      const row = Math.round((y + (random() - 0.5) * height * 5) / height);
      const [x0, y0] = [column * cell, row * height];
      const [x1, y1] = [x0 + cell, y0 + height];
      if (x0 < left - cell || x1 > right + cell || y0 < top - height || y1 > bottom + height) continue;
      const corners: GlitchPoint[] = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ];
      // A triangle is a square without one of its corners
      if (random() > SQUARES) corners.splice(Math.floor(random() * 4), 1);
      cells.set(`${column} ${row}`, corners);
    }
  }
  return [...cells.values()];
};

export type GlitchPlan = { wait: number; looks: { duration: number; shapes: GlitchShape[] }[] };

export const planGlitch = (random: Random, look: GlitchLook): GlitchPlan => ({
  wait: between(random, GLITCH_TIMES.quiet),
  looks: Array.from(
    { length: GLITCH_TIMES.looks[0] + Math.floor(random() * (GLITCH_TIMES.looks[1] - GLITCH_TIMES.looks[0] + 1)) },
    () => ({ duration: between(random, GLITCH_TIMES.look), shapes: makeGlitchShapes(random, look) }),
  ),
});

/** For `clip-path`: one path through all shapes, joined at a corner of the box by lines without a surface. */
export const glitchClipPath = (shapes: readonly GlitchShape[]): string => {
  const point = ([x, y]: GlitchPoint) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`;
  const paths = shapes.map((shape) => [...shape, shape[0] as GlitchPoint, [0, 0] as const].map(point).join(', '));
  return `polygon(0% 0%, ${paths.join(', ')})`;
};

/** Shows glitches one after another until it is stopped; `null` ends one. Timers only, so nothing runs in the quiet. */
export const createGlitches = (
  look: () => GlitchLook,
  show: (shapes: GlitchShape[] | null) => void,
  random: Random = Math.random,
) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  const after = (delay: number, next: () => void) => {
    timer = setTimeout(next, delay);
  };

  const play = ({ looks }: GlitchPlan, index = 0) => {
    const step = looks[index];
    show(step?.shapes ?? null);
    if (step) after(step.duration, () => play({ wait: 0, looks }, index + 1));
    else wait();
  };
  const wait = () => {
    const plan = planGlitch(random, look());
    after(plan.wait, () => play(plan));
  };

  return {
    start: () => {
      if (running) return;
      running = true;
      wait();
    },
    stop: () => {
      if (!running) return;
      running = false;
      clearTimeout(timer);
      show(null);
    },
  };
};

export type Glitches = ReturnType<typeof createGlitches>;
