import { describe, expect, it } from 'vitest';

import { EDITOR_STAGE, type StudioStage, VIRTUAL_STUDIO_STAGE } from './studio';

const STAGES: [string, StudioStage][] = [
  ['editor', EDITOR_STAGE],
  ['virtual studio', VIRTUAL_STUDIO_STAGE],
];

describe.each(STAGES)('stage of the %s', (_, { media, moves, plates, parts, hero }) => {
  const ids = media.layers.pl.map(({ id }) => id);

  it('has the same layers in both languages, in the same order', () => {
    expect(ids.length).toBeGreaterThan(0);
    expect(media.layers.en.map(({ id }) => id)).toEqual(ids);
  });

  it('knows where every layer stands, and nothing else', () => {
    expect(Object.keys(moves).sort()).toEqual([...ids].sort());
  });

  it('names only layers that are there', () => {
    expect(ids).toEqual(expect.arrayContaining([...parts.flat(), ...Object.keys(plates), ...(hero ? [hero] : [])]));
  });

  it('has something to show for each of the four descriptions', () => {
    expect(parts).toHaveLength(4);
    expect(parts.every((part) => part.length > 0)).toBe(true);
  });

  it('keeps every layer inside the interface', () => {
    const outside = [...media.layers.pl, ...media.layers.en].filter(
      ({ x, y, width, height }) => x < 0 || y < 0 || x + width > media.width || y + height > media.height,
    );
    expect(outside).toEqual([]);
  });

  it('has a monitor for its film', () => {
    if (!media.film) return;
    for (const list of Object.values(media.layers)) {
      const [left = -1, top = -1, width = 0, height = 0] = list.find(({ id }) => id === hero)?.picture ?? [];
      expect(Math.min(left, top)).toBeGreaterThanOrEqual(0);
      expect(Math.max(left + width, top + height)).toBeLessThanOrEqual(1);
    }
  });
});
