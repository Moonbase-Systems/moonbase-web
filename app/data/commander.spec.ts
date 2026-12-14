import { describe, expect, it } from 'vitest';

import {
  BAY_CONNECTOR,
  BAYS_PER_MODULE,
  BOARD_IDS,
  BOARDS,
  isModuleId,
  LAYOUT_IDS,
  LAYOUTS,
  MODULE_IDS,
  MODULES,
  ROW_CONNECTOR,
  rowControls,
  rowModules,
  rowWidth,
} from './commander';

/** `layouts_preview[].width` in the CAD export, positions.json. */
const CAD_ROW_WIDTHS = { B1: 483, B2: 483, B3: 483, B4: 483, B5: 483, B6: 483, B7: 618, B8: 483 };

describe('commander model', () => {
  it('describes every module', () => {
    expect(Object.keys(MODULES).sort()).toEqual([...MODULE_IDS].sort());
  });

  it.each(LAYOUT_IDS)('gives layout %s the width of the CAD export', (id) => {
    expect(rowWidth(LAYOUTS[id])).toBe(CAD_ROW_WIDTHS[id]);
  });

  it('keeps the modules of the row equally deep and high', () => {
    const row = MODULE_IDS.map((id) => MODULES[id]).filter(({ kind }) => kind === 'row');

    expect(new Set(row.map(({ size }) => `${size.depth} × ${size.height}`)).size).toBe(1);
  });

  it('fits the inserts into a bay', () => {
    const { bay } = MODULES;

    for (const { size } of MODULE_IDS.map((id) => MODULES[id]).filter(({ kind }) => kind === 'insert')) {
      expect(size.width).toBeLessThan(bay.size.width);
      expect(size.depth * BAYS_PER_MODULE).toBeLessThanOrEqual(bay.size.depth);
      expect(size.height).toBeLessThan(bay.size.height);
    }
  });

  it('has the documented pin counts', () => {
    expect(ROW_CONNECTOR.pins).toHaveLength(9);
    expect(BAY_CONNECTOR.pins).toHaveLength(8);
  });

  it('recognises module ids', () => {
    expect(isModuleId('encoder-deck')).toBe(true);
    expect(isModuleId('toString')).toBe(false);
    expect(isModuleId(undefined)).toBe(false);
  });

  it('lists the inserts of a bay after it and skips the blank', () => {
    expect(rowModules(LAYOUTS.B1)).toEqual(['channel', 'channel', 'master', 'core', 'bay', 'deck', 'encoder-deck']);
    expect(rowModules(LAYOUTS.B8)).toEqual(['channel', 'channel', 'master', 'core', 'bay', 'encoder-deck']);
  });

  it('counts the controls of the rendered row', () => {
    expect(rowControls(LAYOUTS.B1)).toEqual({ faders: 3, encoders: 10, chocKeys: 11, screenKeys: 9 });
  });

  it('puts every board into a module and no board larger than its module', () => {
    const used = MODULE_IDS.flatMap((id) => MODULES[id].boards.map((board) => board.id));

    expect([...new Set(used)].sort()).toEqual([...BOARD_IDS].sort());

    for (const { size, boards } of MODULE_IDS.map((id) => MODULES[id])) {
      for (const { id } of boards) {
        expect(BOARDS[id].width).toBeLessThan(size.width);
        expect(BOARDS[id].depth).toBeLessThan(size.depth);
      }
    }
  });
});
