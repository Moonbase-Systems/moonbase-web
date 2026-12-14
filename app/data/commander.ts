/**
 * The one model of the Moonbase Commander. Every number on the site is read from here.
 *
 * Sources, in the moonbase-commander repository (main at 9e951c9, 14 Dec 2026):
 * - sizes, row gap, layouts: `cad/model/export/positions.json`
 * - contents of the modules: `docs/overview.md` section 1
 * - connectors and buses: `docs/connections.md`, `docs/overview.md` section 2.2
 * - display, LED counts: `docs/components.md`
 * - joint between modules in the row: `cad/model/build.py`
 */

/** Order in which the site presents the modules. */
export const MODULE_IDS = ['core', 'master', 'channel', 'bay', 'deck', 'encoder-deck'] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

/** Millimetres. */
export interface Size {
  width: number;
  depth: number;
  height: number;
}

export interface CommanderModule {
  /** `row`: stands in the row and has a lock and pogo on both edges. `insert`: goes into a bay. */
  kind: 'row' | 'insert';
  size: Size;
  /** Microcontrollers on our boards and on the bought modules inside. */
  controllers: readonly string[];
  faders: number;
  encoders: number;
  /** Diameter of the encoder knobs in millimetres. */
  knobDiameter?: number;
  /** Mechanical Kailh Choc keys. */
  chocKeys: number;
  /** Keys with their own display. */
  screenKeys: number;
  /** Addressable RGB LEDs. */
  leds: number;
}

export const ENCODER = { detents: 24, ringLeds: 16 } as const;
export const FADER = { travel: 100 } as const;
export const DISPLAY = { diagonalInches: 7, width: 1024, height: 600, touchPoints: 5 } as const;
export const SCREEN_KEY = { diagonalInches: 0.85, width: 128, height: 128 } as const;
export const DECK_CELL = { capacity: 2200 } as const;

/** Connector between modules that stand in the row, in millimetres. Source of the sizes: `cad/model/build.py` (`POGO_*`). */
export const ROW_CONNECTOR = {
  pitch: 2.54,
  /** Pin 1 is at the rear. */
  pins: ['GND', 'VBUS', 'VBUS', 'GND', 'SDA', 'CHAIN', 'SCL', 'GND', 'VBUS'],
  /** Middle of the row of pins, from the front of the module. */
  position: 205,
  body: { length: 31, depth: 4, height: 4.5 },
  /** The face stands this far in front of the wall, on both modules. */
  protrusion: 0.3,
  /** Spring pins on the right edge of a module stand this far in front of the face. */
  pinReach: 0.8,
} as const;

/**
 * Lock between modules that stand in the row, in millimetres and degrees. It is built into the right wall of a module
 * and pulls in the neighbour on the right. Source: `cad/model/build.py` (`DT_*`, `LOCK_*`, `BAR`).
 */
export const ROW_LOCK = {
  /** The neighbour is lowered this far from its final place. The lock pulls it in. */
  draw: 1.5,
  /** Travel of the tongues into the wall. */
  pull: 2.8,
  /** Travel of the slider at the front corner, from open to locked. */
  stroke: 9,
  /** The last part of the stroke: the tongues stand still and the lock holds without friction. */
  dwell: 1.2,
  /** Slope of the slot that turns the slider movement into tongue movement. */
  rampAngle: 21.3,
  /** From the front. The widths differ, so a module turned around does not fit. */
  tongues: [
    { position: 20, width: 8 },
    { position: 75, width: 6 },
    { position: 130, width: 8 },
    { position: 145, width: 7 },
  ],
  /** Height range of the tongues above the desk. */
  tongueZ: { bottom: 3.8, top: 15 },
  /** Part of the tongue inside the neighbour: it widens by `flare` on each side over `depth`. */
  head: { depth: 1.35, flare: 0.779, shoulder: 0.3 },
  /** The groove is deeper than the head by `slack`. */
  groove: { slack: 1.6, sideClearance: 0.45, backWall: 1.5 },
} as const;

/** Spring contact between a bay and its insert. */
export const BAY_CONNECTOR = {
  pitch: 2.54,
  pins: ['VBUS', 'VBUS', 'GND', 'GND', 'SDA', 'SCL', 'CHAIN', 'DET'],
} as const;

/** Core drives two separate I2C buses, one for each edge. */
export const BACKPLANE = { i2cBuses: 2, crc: 'CRC-16/CCITT-FALSE', maxVoltage: 12 } as const;

export const BAYS_PER_MODULE = 2;

const ROW_DEPTH = 236;
const ROW_HEIGHT = 35.5;
const INSERT_SIZE: Size = { width: 112.4, depth: 117.7, height: 31.2 };

export const MODULES: Readonly<Record<ModuleId, CommanderModule>> = {
  core: {
    kind: 'row',
    size: { width: 199.4, depth: ROW_DEPTH, height: ROW_HEIGHT },
    controllers: ['ESP32-P4', 'ESP32-C6'],
    faders: 0,
    encoders: 0,
    // 6 behind the screen, 2 beside the speaker
    chocKeys: 8,
    screenKeys: 0,
    // 8 under the keys, 2 × 6 in the light bar
    leds: 20,
  },
  master: {
    kind: 'row',
    size: { width: 59.4, depth: ROW_DEPTH, height: ROW_HEIGHT },
    controllers: ['RP2040', 'ATtiny1616'],
    faders: 1,
    encoders: 2,
    knobDiameter: 30,
    chocKeys: 0,
    screenKeys: 0,
    leds: 2 * ENCODER.ringLeds,
  },
  channel: {
    kind: 'row',
    size: { width: 39.4, depth: ROW_DEPTH, height: ROW_HEIGHT },
    controllers: ['RP2040', 'ATtiny1616'],
    faders: 1,
    encoders: 2,
    knobDiameter: 21.5,
    chocKeys: 0,
    screenKeys: 0,
    leds: 2 * ENCODER.ringLeds,
  },
  bay: {
    kind: 'row',
    size: { width: 134.4, depth: ROW_DEPTH, height: ROW_HEIGHT },
    controllers: ['RP2040'],
    faders: 0,
    encoders: 0,
    chocKeys: 0,
    screenKeys: 0,
    leds: 0,
  },
  deck: {
    kind: 'insert',
    size: INSERT_SIZE,
    controllers: ['ESP32-S3'],
    faders: 0,
    encoders: 0,
    chocKeys: 0,
    screenKeys: 9,
    leds: 0,
  },
  'encoder-deck': {
    kind: 'insert',
    size: INSERT_SIZE,
    controllers: ['RP2040'],
    faders: 0,
    encoders: 4,
    chocKeys: 3,
    screenKeys: 0,
    // 4 rings, 3 under the keys
    leds: 4 * ENCODER.ringLeds + 3,
  },
};

/** Closes the right edge of the last module. */
export const END_CAP_WIDTH = 8;
/** Gap between neighbours in a locked row. */
export const ROW_GAP = 0.6;

export type InsertId = 'deck' | 'encoder-deck' | 'blank';

/** A module standing in the row, or a bay given as its inserts: front first, then rear. */
export type RowItem = 'core' | 'master' | 'channel' | { bay: readonly [front: InsertId, rear: InsertId] };

export const LAYOUT_IDS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'] as const;

export type LayoutId = (typeof LAYOUT_IDS)[number];

/** Rows rendered for the configurator, left to right. Each ends with the end cap. */
export const LAYOUTS: Readonly<Record<LayoutId, readonly RowItem[]>> = {
  B1: ['channel', 'channel', 'master', 'core', { bay: ['deck', 'encoder-deck'] }],
  B2: ['channel', 'channel', 'master', { bay: ['deck', 'encoder-deck'] }, 'core'],
  B3: [{ bay: ['deck', 'encoder-deck'] }, 'channel', 'channel', 'master', 'core'],
  B4: ['channel', 'channel', 'master', 'core', { bay: ['encoder-deck', 'encoder-deck'] }],
  B5: ['channel', 'channel', 'master', 'core', { bay: ['deck', 'deck'] }],
  B6: ['channel', 'channel', 'master', 'core', { bay: ['encoder-deck', 'deck'] }],
  B7: ['channel', 'channel', 'master', 'core', { bay: ['deck', 'encoder-deck'] }, { bay: ['deck', 'encoder-deck'] }],
  B8: ['channel', 'channel', 'master', 'core', { bay: ['encoder-deck', 'blank'] }],
};

export function isModuleId(value: unknown): value is ModuleId {
  return MODULE_IDS.includes(value as ModuleId);
}

export function rowItemModule(item: RowItem): ModuleId {
  return typeof item === 'string' ? item : 'bay';
}

/** Width of a locked row with its end cap, in millimetres. */
export function rowWidth(items: readonly RowItem[]): number {
  const modules = items.reduce((sum, item) => sum + MODULES[rowItemModule(item)].size.width, 0);
  const total = modules + END_CAP_WIDTH + items.length * ROW_GAP;

  // Tenths of a millimetre, the precision of the CAD export
  return Math.round(total * 10) / 10;
}
