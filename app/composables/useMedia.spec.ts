import { describe, expect, it } from 'vitest';

import manifest from '../../media/manifest.json';
import { getMediaImage, getMediaModelUrl, getMediaSequence, getMediaShare, type MediaShareName } from './useMedia';

const HASH = '[0-9a-f]{10}';

describe('media manifest', () => {
  it('names every file with a content hash', () => {
    const images = Object.values(manifest.images).flatMap(({ avif, webp }) => [...avif, ...webp]);

    expect(images.length).toBeGreaterThan(0);
    for (const { file } of images) {
      expect(file).toMatch(new RegExp(`^[a-z0-9-]+-\\d+\\.${HASH}\\.(avif|webp)$`, 'i'));
    }
  });

  it('keeps the model within its 5 MB budget', () => {
    expect(manifest.models['row-b1'].bytes).toBeLessThanOrEqual(5e6);
  });
});

describe('getMediaImage', () => {
  it('lists every width in both formats', () => {
    const image = getMediaImage('module-core');

    expect(image.avifSrcset.split(', ')).toHaveLength(3);
    expect(image.avifSrcset).toMatch(new RegExp(`^/media/module-core-960\\.${HASH}\\.avif 960w, `));
    expect(image.src).toMatch(new RegExp(`^/media/module-core-1600\\.${HASH}\\.webp$`));
    expect(image.width / image.height).toBeCloseTo(16 / 9);
  });
});

describe('getMediaSequence', () => {
  it.each([
    [390, 960],
    [960, 960],
    [961, 1600],
    [5000, 1600],
  ])('serves a %i px wide canvas with %i px frames', (displayWidth, width) => {
    expect(getMediaSequence('turntable', displayWidth).width).toBe(width);
  });

  it('addresses frames by index', () => {
    const { frames, frameUrl } = getMediaSequence('turntable', 1600);

    expect(frames).toBe(264);
    expect(frameUrl(7)).toMatch(new RegExp(`^/media/turntable-1600\\.${HASH}/0007\\.webp$`));
  });
});

describe('getMediaModelUrl', () => {
  it('points to the model', () => {
    expect(getMediaModelUrl('row-b1')).toMatch(new RegExp(`^/media/row-b1\\.${HASH}\\.glb$`));
  });
});

describe('getMediaShare', () => {
  it.each(Object.keys(manifest.share) as MediaShareName[])('gives the full address and the size of %s', (name) => {
    const { url, width, height } = getMediaShare(name, 'https://example.org');

    expect(url).toMatch(new RegExp(`^https://example\\.org/media/share-${name}\\.${HASH}\\.jpg$`));
    expect([width, height]).toEqual([1200, 630]);
  });
});
