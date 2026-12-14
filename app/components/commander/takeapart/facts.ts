/**
 * Numbers for the labels and the readouts. All of them come from the data model or the CAD export.
 *
 * Words in `takeapart.json` that state a fact without a number come from moonbase-commander: the print material from
 * `cad/enclosures/README.md`, the two USB-C sockets, the buses, the lock and the deck's work outside the bay from
 * `docs/overview.md` sections 1.1, 1.2 and 1.6.
 */
import {
  BAY_CONNECTOR,
  DECK_CELL,
  DISPLAY,
  ENCODER,
  FADER,
  LAYOUTS,
  type ModuleId,
  MODULES,
  ROW_CONNECTOR,
  rowItemModule,
  rowWidth,
  SCREEN_KEY,
} from '../../../data/commander';
import { boardCount, UNIT_OF_MODULE, unitById, UNITS } from './model';

type Params = Readonly<Record<string, number | string>>;

/** Values for `takeapart.parts.<key>.note`. */
export const CALLOUT_PARAMS: Readonly<Record<string, Params>> = {
  channel: { width: MODULES.channel.size.width },
  master: { width: MODULES.master.size.width },
  core: { width: MODULES.core.size.width },
  bay: { width: MODULES.bay.size.width },
  screen: { inches: DISPLAY.diagonalInches, width: DISPLAY.width, height: DISPLAY.height },
  chocKeys: { count: MODULES.core.chocKeys },
  chocKeysDeck: { count: MODULES['encoder-deck'].chocKeys },
  knobsMaster: { diameter: MODULES.master.knobDiameter! },
  knobsChannel: { diameter: MODULES.channel.knobDiameter! },
  fader: { travel: FADER.travel },
  ring: { count: ENCODER.ringLeds },
  carrier: { controller: MODULES.channel.controllers[0]! },
  bayContacts: { count: BAY_CONNECTOR.pins.length },
  screenKeys: { count: MODULES.deck.screenKeys, width: SCREEN_KEY.width, height: SCREEN_KEY.height },
  deckBoard: { controller: MODULES.deck.controllers[0]! },
  battery: { capacity: DECK_CELL.capacity },
  panelBoard: { controller: MODULES['encoder-deck'].controllers[0]! },
  pogo: { count: ROW_CONNECTOR.pins.length, pitch: ROW_CONNECTOR.pitch },
};

/** Labels without a second line. */
export const PLAIN_CALLOUTS: ReadonlySet<string> = new Set([
  'speaker',
  'encoderBoard',
  'lock',
  'latch',
  'keyPlate',
  'tongues',
]);

/** Labels that share a name, so the list on phones needs their second line too. */
export const NOTED_IN_LEGEND: ReadonlySet<string> = new Set(['usbPower', 'usbData']);

export interface Fact {
  key: 'width' | 'depth' | 'height' | 'leds' | 'boards' | 'modules';
  value: number;
  unit?: 'mm';
}

export function factsOf(module: ModuleId | null): readonly Fact[] {
  if (module) {
    const { size, leds } = MODULES[module];

    return [
      { key: 'width', value: size.width, unit: 'mm' },
      { key: 'depth', value: size.depth, unit: 'mm' },
      { key: 'height', value: size.height, unit: 'mm' },
      { key: 'boards', value: boardCount(unitById(UNIT_OF_MODULE[module])) },
      ...(leds ? [{ key: 'leds', value: leds } as const] : []),
    ];
  }
  const items = LAYOUTS.B1.flatMap((item) =>
    typeof item === 'string' ? [item] : [rowItemModule(item), ...item.bay.filter((insert) => insert !== 'blank')],
  );

  return [
    { key: 'width', value: rowWidth(LAYOUTS.B1), unit: 'mm' },
    { key: 'modules', value: items.length },
    { key: 'boards', value: UNITS.reduce((sum, unit) => sum + boardCount(unit), 0) },
    { key: 'leds', value: items.reduce((sum, id) => sum + MODULES[id].leds, 0) },
  ];
}
