import { describe, expect, it } from 'vitest';

import {
  BAY_CONNECTOR,
  BAYS_PER_MODULE,
  isModuleId,
  LAYOUT_IDS,
  LAYOUTS,
  MODULE_IDS,
  MODULES,
  ROW_CONNECTOR,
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
});
