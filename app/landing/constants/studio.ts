import type { StudioLayerId } from '../models/landing-media.domain';

type Vector = readonly [number, number, number];

/** Depth of the view and all moves below are in pixels of the interface, 1920×1080. */
export const STUDIO_PERSPECTIVE = 2600;

/** Where each layer stands once the interface is apart, and how far it then flies away. */
export const STUDIO_MOVES: Record<StudioLayerId, { apart: Vector; away: Vector }> = {
  podstawa: { apart: [0, 0, -420], away: [0, 0, -1500] },
  kadr: { apart: [0, 0, 0], away: [200, -1500, 300] },
  napis: { apart: [0, 0, 120], away: [-900, -1300, 500] },
  zaznaczenie: { apart: [0, 0, 240], away: [-1300, -1200, 600] },
  opis: { apart: [0, -12, 0], away: [0, -1700, 300] },
  zrodla: { apart: [-150, 0, 260], away: [-1900, 200, 500] },
  mikser: { apart: [200, 70, 420], away: [-500, 1500, 500] },
  wlasciwosci: { apart: [170, 0, 140], away: [1900, 300, 300] },
  pasek: { apart: [-40, -80, 140], away: [-900, -1500, 300] },
  nadawanie: { apart: [130, -30, 380], away: [1300, -1500, 500] },
};

/** Order in which the layers leave. */
export const STUDIO_EXITS: readonly StudioLayerId[] = [
  'nadawanie',
  'mikser',
  'zrodla',
  'pasek',
  'wlasciwosci',
  'zaznaczenie',
  'napis',
  'opis',
  'kadr',
  'podstawa',
];

/** A black plate behind a layer hides what is further back. `plain`: the layer has frames of its own. */
export const STUDIO_PLATES: Partial<Record<StudioLayerId, 'framed' | 'plain'>> = {
  podstawa: 'framed',
  zrodla: 'framed',
  mikser: 'framed',
  wlasciwosci: 'plain',
  pasek: 'framed',
  nadawanie: 'framed',
};

export const STUDIO_NOTES = ['preview', 'sources', 'mixer', 'broadcast'] as const;

export type StudioNoteId = (typeof STUDIO_NOTES)[number];

/** `point` is a share of the layer, `place` a share of the window; `side` is the side of the text the line ends at. */
export const STUDIO_NOTE_PLACES: Record<
  StudioNoteId,
  {
    layer: StudioLayerId;
    point: readonly [number, number];
    place: readonly [number, number];
    side: 'left' | 'right' | 'top';
  }
> = {
  preview: { layer: 'kadr', point: [1, 0.86], place: [0.765, 0.56], side: 'left' },
  sources: { layer: 'zrodla', point: [0.5, 1], place: [0.04, 0.885], side: 'top' },
  mixer: { layer: 'mikser', point: [1, 0.72], place: [0.5, 0.875], side: 'left' },
  broadcast: { layer: 'nadawanie', point: [0, 0.5], place: [0.385, 0.05], side: 'right' },
};
