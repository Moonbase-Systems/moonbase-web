import type { StudioLayerId, StudioMedia, VirtualStudioLayerId } from '../models/landing-media.domain';
import { EDITOR_MEDIA, VIRTUAL_STUDIO_MEDIA } from './media';

/** Right, down and towards the viewer, in pixels of the interface; the last number enlarges the layer. */
type Move = readonly [x: number, y: number, z: number, scale?: number];

/** How the whole interface stands once it is apart. */
type Pose = { move: Move; turn: { x: number; y: number; z: number } };

/** What a wide screen shows for one description: the camera is close, and the described layers come to the front. */
export type StudioView<Id extends string = string> = Pose & { front: Readonly<Partial<Record<Id, Move>>> };

/** An interface of Studio that comes apart: everything LandingStudioStage needs to know about it. */
export interface StudioStage<Id extends string = string> {
  media: StudioMedia<Id>;
  /** Depth of the view, in pixels of the interface. */
  perspective: number;
  /** Below the width of a desktop: one view for all descriptions, the whole interface in the frame. */
  pose: Pose;
  /** How far a described layer comes forward. */
  lift: number;
  /** Where each layer stands once the interface is apart. */
  moves: Readonly<Record<Id, Move>>;
  /** A black plate behind a layer hides what is further back. `plain`: the layer has frames of its own. */
  plates: Readonly<Partial<Record<Id, 'framed' | 'plain'>>>;
  /** On a wide screen: one view for each description. */
  views: readonly StudioView<Id>[];
  /** What each of the four descriptions of the section is about. */
  parts: readonly (readonly Id[])[];
  /** The layer that stays bright whatever is described. */
  hero?: Id;
}

/** The scene editor, 1920×1080. Descriptions: sources, preview, mixer, broadcast. */
export const EDITOR_STAGE: StudioStage<StudioLayerId> = {
  media: EDITOR_MEDIA,
  perspective: 2600,
  pose: { move: [10, 10, -480], turn: { x: 14, y: -28, z: 2.5 } },
  lift: 110,
  moves: {
    podstawa: [0, 0, -420],
    kadr: [0, 0, 0],
    napis: [0, 0, 120],
    // Close to its caption: from a side a gap in depth would push the frame over the last letters
    zaznaczenie: [0, 0, 128],
    opis: [0, -12, 0],
    zrodla: [-70, 20, 260],
    mikser: [150, 20, 420],
    wlasciwosci: [30, 80, 140],
    pasek: [0, -20, 140],
    nadawanie: [-60, 95, 300],
  },
  plates: {
    podstawa: 'framed',
    zrodla: 'framed',
    mikser: 'framed',
    wlasciwosci: 'plain',
    pasek: 'framed',
    nadawanie: 'framed',
  },
  views: [
    {
      move: [260, 0, -260],
      turn: { x: 8, y: -18, z: 1.5 },
      front: { zrodla: [60, 440, 540, 1.85] },
    },
    {
      move: [40, 20, -60],
      turn: { x: 9, y: -16, z: 1.5 },
      front: {
        kadr: [40, 20, 120, 1.25],
        napis: [-40, 60, 260, 1.25],
        zaznaczenie: [-37.5, 60, 268, 1.25],
        opis: [40, -40, 160, 1.15],
      },
    },
    {
      move: [140, -30, -160],
      turn: { x: 9, y: -18, z: 1.5 },
      front: { mikser: [230, -140, 560, 1.9] },
    },
    {
      move: [-60, 110, -160],
      turn: { x: 9, y: -16, z: 1.5 },
      front: { nadawanie: [-410, 110, 520, 1.8] },
    },
  ],
  parts: [['zrodla'], ['kadr', 'napis', 'zaznaczenie', 'opis'], ['mikser'], ['nadawanie']],
};

/** The virtual studio, 1920×1184. Descriptions: plan, monitors, race of the scenes, signals with the log. */
export const VIRTUAL_STUDIO_STAGE: StudioStage<VirtualStudioLayerId> = {
  media: VIRTUAL_STUDIO_MEDIA,
  perspective: 2600,
  pose: { move: [-10, 6, -330], turn: { x: 12, y: 22, z: -2 } },
  lift: 190,
  moves: {
    podstawa: [0, 0, -460],
    rysunek: [-20, 0, 60, 1.3],
    plan: [-20, 0, 120, 1.3],
    nastepna: [-75, 120, 220, 1.3],
    program: [120, 80, 420, 2],
    realizator: [0, 10, -200],
    wyscig: [-30, 30, 100],
    sygnaly: [-80, 15, 230],
    transmisja: [0, -60, -100],
    lista: [-20, 20, -100],
    panel: [60, 20, -260],
    naglowek: [0, -70, -220],
  },
  plates: {
    podstawa: 'framed',
    nastepna: 'plain',
    program: 'plain',
    realizator: 'framed',
    wyscig: 'framed',
    sygnaly: 'framed',
    transmisja: 'framed',
    lista: 'framed',
    panel: 'framed',
    naglowek: 'framed',
  },
  views: [
    {
      move: [80, 60, -120],
      turn: { x: 8, y: 14, z: -1.5 },
      front: { rysunek: [60, 130, 420, 2.1], plan: [60, 130, 480, 2.1] },
    },
    {
      move: [-60, 60, -120],
      turn: { x: 8, y: 14, z: -1.5 },
      front: { nastepna: [-250, 170, 420, 1.9], program: [100, 170, 480, 2.1] },
    },
    {
      move: [0, 60, -120],
      turn: { x: 8, y: 12, z: -1.5 },
      front: { wyscig: [5, 0, 440, 1.36] },
    },
    {
      move: [0, 50, -120],
      turn: { x: 8, y: 12, z: -1.5 },
      front: { sygnaly: [5, -165, 440, 1.36] },
    },
  ],
  parts: [['rysunek', 'plan'], ['nastepna', 'program'], ['wyscig'], ['sygnaly']],
  hero: 'program',
};
