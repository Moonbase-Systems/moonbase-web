import type { StudioLayerId } from '../models/landing-media.domain';

type Vector = readonly [number, number, number];

/** Depth of the view and all moves below are in pixels of the interface, 1920×1080. */
export const STUDIO_PERSPECTIVE = 2600;

/** Where each layer stands once the interface is apart. */
export const STUDIO_MOVES: Record<StudioLayerId, Vector> = {
  podstawa: [0, 0, -420],
  kadr: [0, 0, 0],
  napis: [0, 0, 120],
  zaznaczenie: [0, 0, 240],
  opis: [0, -12, 0],
  zrodla: [-70, 20, 260],
  mikser: [150, 20, 420],
  wlasciwosci: [30, 80, 140],
  pasek: [0, -20, 140],
  nadawanie: [-60, 95, 300],
};

/** A black plate behind a layer hides what is further back. `plain`: the layer has frames of its own. */
export const STUDIO_PLATES: Partial<Record<StudioLayerId, 'framed' | 'plain'>> = {
  podstawa: 'framed',
  zrodla: 'framed',
  mikser: 'framed',
  wlasciwosci: 'plain',
  pasek: 'framed',
  nadawanie: 'framed',
};

/** What each of the four descriptions of the section is about: sources, preview, mixer, broadcast. */
export const STUDIO_PARTS: readonly (readonly StudioLayerId[])[] = [
  ['zrodla'],
  ['kadr', 'napis', 'zaznaczenie', 'opis'],
  ['mikser'],
  ['nadawanie'],
];
