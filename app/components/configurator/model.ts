import type { MediaImageName } from '~/composables/useMedia';
import { LAYOUTS, type RowItem } from '~/data/commander';

/** Where the bay stands: after the core, between the strips and the core, first in the row, or two bays. */
export const PLACES = ['right', 'middle', 'left', 'double'] as const;
/** What sits in the bay, front first. */
export const CONTENTS = ['deck-encoders', 'encoders-deck', 'deck-deck', 'encoders-encoders', 'encoders-blank'] as const;
export const STANDS = ['flat', 'tilted'] as const;

export interface Configuration {
  place: (typeof PLACES)[number];
  contents: (typeof CONTENTS)[number];
  stand: (typeof STANDS)[number];
}

export interface Variant extends Configuration {
  image: MediaImageName;
  row: readonly RowItem[];
}

const DEFAULTS: Configuration = { place: 'right', contents: 'deck-encoders', stand: 'flat' };

/** Layouts that have a render. The first one is shown before the visitor picks anything. */
export const VARIANTS: readonly [Variant, ...Variant[]] = [
  { ...DEFAULTS, image: 'row-front34', row: LAYOUTS.B1 },
  { ...DEFAULTS, place: 'middle', image: 'variant-B2', row: LAYOUTS.B2 },
  { ...DEFAULTS, place: 'left', image: 'variant-B3', row: LAYOUTS.B3 },
  { ...DEFAULTS, contents: 'encoders-encoders', image: 'variant-B4', row: LAYOUTS.B4 },
  { ...DEFAULTS, contents: 'deck-deck', image: 'variant-B5', row: LAYOUTS.B5 },
  { ...DEFAULTS, contents: 'encoders-deck', image: 'variant-B6', row: LAYOUTS.B6 },
  { ...DEFAULTS, place: 'double', image: 'variant-B7', row: LAYOUTS.B7 },
  { ...DEFAULTS, contents: 'encoders-blank', image: 'variant-B8', row: LAYOUTS.B8 },
  // B11 in the CAD model: the modules of B1 on wedges
  { ...DEFAULTS, stand: 'tilted', image: 'row-tilt34', row: LAYOUTS.B1 },
];

const AXES = ['place', 'contents', 'stand'] as const;

/**
 * The variant with the new choice that keeps as many of the other choices as possible. Not every combination has a
 * render, so a choice can move another one back.
 */
export function pickVariant(current: Configuration, choice: Partial<Configuration>): Variant {
  const wanted = { ...current, ...choice };
  const kept = (variant: Variant) => AXES.filter((axis) => variant[axis] === wanted[axis]).length;
  const matching = VARIANTS.filter((variant) =>
    AXES.every((axis) => choice[axis] === undefined || variant[axis] === choice[axis]),
  );

  return matching.reduce((best, variant) => (kept(variant) > kept(best) ? variant : best), matching[0] ?? VARIANTS[0]);
}
