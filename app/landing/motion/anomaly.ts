/**
 * The anomaly: a hole in space made of squares and triangles on a grid. What passes its cut is gone, and just before the
 * cut it already is a hologram. The same rules as in the film with the astronaut.
 */
import type { Random } from './glitch';

/** Empty, with a small grid inside, or full of light. */
export type AnomalyFill = 'empty' | 'grid' | 'bright grid' | 'full';

export type AnomalyCell = {
  /** Counted from the middle of the hole. */
  column: number;
  /** 0 begins at the cut, more is deeper in the hole, less is outside. */
  row: number;
  /** A triangle is a square without this corner: 0 and 1 are at the outer side, 2 and 3 deeper in; -1 is a square. */
  missing: number;
  fill: AnomalyFill;
  /** 0 to 1. */
  light: number;
  /** What is seen in this cell is a hologram. */
  isHologram: boolean;
};

export type Anomaly = {
  cells: AnomalyCell[];
  /** The row in which every column is cut, from the column `-half`: the edge of the hole has steps. */
  cut: number[];
  half: number;
};

const ROWS = [-3, 6] as const;

/** `half` is half of the width in cells, `size` from 0 to 1 how far the hole has opened. */
export const makeAnomaly = (random: Random, half: number, size: number): Anomaly => {
  const isOpen = size >= 0.9;
  const edge = half + 1;
  const cut: number[] = [];
  let step = 0;
  for (let column = -edge; column <= edge; column += 1) {
    if (random() < 0.42) step = Math.min(Math.max(step + (random() < 0.5 ? -1 : 1), -1), 1);
    cut.push(step);
  }
  const cutOf = (column: number) => cut[column + edge] ?? 0;

  const weights = new Map<string, readonly [number, number]>();
  const key = (column: number, row: number) => `${column} ${row}`;
  const reach = isOpen ? [half * 1.05, 2.8] : [half * (0.25 + 0.9 * size), 0.8 + 2.8 * size];
  for (let column = -half - 3; column <= half + 3; column += 1) {
    for (let row = ROWS[0]; row < ROWS[1]; row += 1) {
      const depth = row - cutOf(column);
      const noise = (random() + random() - 1) * 0.5;
      const away = Math.hypot(column / (reach[0] ?? 1), (depth - 0.8) / (reach[1] ?? 1));
      const isEdge = isOpen && Math.abs(column) <= half && (depth === 0 || depth === 1);
      if (isEdge || 1.12 - away + noise + (depth < 0 ? -0.42 + 0.16 * depth : 0) > 0.36)
        weights.set(key(column, row), [column, row]);
    }
  }

  const cells = [...weights.values()].map(([column, row]): AnomalyCell => {
    const isAtCut = isOpen && row === cutOf(column) && Math.abs(column) <= half;
    const neighbours = [key(column + 1, row), key(column - 1, row), key(column, row + 1), key(column, row - 1)];
    const isBorder = !neighbours.every((near) => weights.has(near));
    let missing = -1;
    // At the cut only an outer corner may be missing, or the inside would be seen
    if (isAtCut) missing = random() < 0.4 ? Math.floor(random() * 2) : -1;
    else if (isBorder && random() < 0.58) missing = Math.floor(random() * 4);
    const kind = random();
    const fill = kind < 0.6 ? 'empty' : kind < 0.85 ? 'grid' : kind < 0.93 ? 'bright grid' : 'full';
    return { column, row, missing, fill, light: random() ** 1.5, isHologram: false };
  });
  if (!isOpen) return { cells, cut, half };

  const holograms = new Map<string, AnomalyCell>();
  for (let column = 1 - half; column < half; column += 1) {
    if (random() > 0.5) continue;
    const depth = random() < 0.28 ? 2 : 1;
    for (let offset = 1; offset <= depth; offset += 1) {
      const row = cutOf(column) - offset;
      const missing = random() < 0.4 ? 2 + Math.floor(random() * 2) : -1;
      holograms.set(key(column, row), { column, row, missing, fill: 'empty', light: 1, isHologram: true });
    }
  }
  return {
    cells: [...cells.filter(({ column, row }) => !holograms.has(key(column, row))), ...holograms.values()],
    cut,
    half,
  };
};
