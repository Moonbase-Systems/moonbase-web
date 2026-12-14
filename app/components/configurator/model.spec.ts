import { describe, expect, it } from 'vitest';

import { CONTENTS, pickVariant, PLACES, STANDS, VARIANTS } from './model';

const find = (image: string) => VARIANTS.find((variant) => variant.image === image) ?? VARIANTS[0];

describe('pickVariant', () => {
  it('reaches every option from every variant', () => {
    for (const current of VARIANTS) {
      PLACES.forEach((place) => expect(pickVariant(current, { place }).place).toBe(place));
      CONTENTS.forEach((contents) => expect(pickVariant(current, { contents }).contents).toBe(contents));
      STANDS.forEach((stand) => expect(pickVariant(current, { stand }).stand).toBe(stand));
    }
  });

  it('stays on the variant when its own option is picked again', () => {
    for (const variant of VARIANTS) {
      expect(pickVariant(variant, { place: variant.place })).toBe(variant);
      expect(pickVariant(variant, { contents: variant.contents })).toBe(variant);
      expect(pickVariant(variant, { stand: variant.stand })).toBe(variant);
    }
  });

  it('moves the other choices back when the combination has no render', () => {
    expect(pickVariant(find('variant-B3'), { contents: 'deck-deck' }).image).toBe('variant-B5');
    expect(pickVariant(find('variant-B5'), { place: 'left' }).image).toBe('variant-B3');
    expect(pickVariant(find('variant-B7'), { stand: 'tilted' }).image).toBe('row-tilt34');
  });

  it('has a render of its own for every variant', () => {
    expect(new Set(VARIANTS.map(({ image }) => image)).size).toBe(VARIANTS.length);
  });

  it('describes the row it shows', () => {
    const bays = VARIANTS.map(({ row }) => row.filter((item) => typeof item !== 'string').length);
    expect(bays).toEqual(VARIANTS.map(({ place }) => (place === 'double' ? 2 : 1)));
    for (const { place, row } of VARIANTS) {
      const bay = row.findIndex((item) => typeof item !== 'string');
      const core = row.indexOf('core');
      expect(bay === 0 ? 'left' : bay < core ? 'middle' : 'right').toBe(place === 'double' ? 'right' : place);
    }
  });
});
