import { describe, expect, it } from 'vitest';

import en from '../../../i18n/locales/en/landing.json';
import pl from '../../../i18n/locales/pl/landing.json';
import { formatMetric, metricProgress } from './metric.utils';

const F = '\u2007';
const P = '\u2008';

describe('formatMetric', () => {
  it.each([
    [pl.landing.bridge.metrics.frames.value, `${F}0`, '30'],
    [pl.landing.bridge.metrics.bitrate.value, `${F} ${F}${F}0`, '3 000'],
    [pl.landing.bridge.metrics.latency.value, '0,0', '1,2'],
    [pl.landing.bridge.metrics.cpu.value, `${F}0`, `${F}9`],
    [en.landing.bridge.metrics.frames.value, `${F}0`, '30'],
    [en.landing.bridge.metrics.bitrate.value, `${F}${P}${F}${F}0`, '3,000'],
    [en.landing.bridge.metrics.latency.value, '0.0', '1.2'],
    [en.landing.bridge.metrics.cpu.value, `${F}0`, `${F}9`],
  ])('counts up to %s', (source, start, half) => {
    expect(formatMetric(source, 0)).toBe(start);
    expect(formatMetric(source, 0.5)).toBe(half);
    expect(formatMetric(source, 1)).toBe(source);
  });

  it('keeps the length of the source on the whole way', () => {
    for (const source of ['6 000', '6,000', '12.5', '60']) {
      for (let step = 0; step <= 100; step += 1) {
        expect(formatMetric(source, step / 100)).toHaveLength(source.length);
      }
    }
  });

  it('leaves out the separator below a thousand', () => {
    expect(formatMetric('6,000', 0.1)).toBe(`${F}${P}600`);
  });

  it('stays inside the range and leaves other texts alone', () => {
    expect(formatMetric('60', -1)).toBe(`${F}0`);
    expect(formatMetric('60', 2)).toBe('60');
    expect(formatMetric('n/a', 0.5)).toBe('n/a');
  });
});

describe('metricProgress', () => {
  it('starts the readouts one after another and ends them all by 1', () => {
    expect([0, 1, 2, 3].map((index) => metricProgress(0, index, 4))).toEqual([0, 0, 0, 0]);
    expect(metricProgress(0.3, 0, 4)).toBeGreaterThan(metricProgress(0.3, 1, 4));
    [0, 1, 2, 3].forEach((index) => expect(metricProgress(1, index, 4)).toBeCloseTo(1, 10));
    expect(metricProgress(0.5, 0, 1)).toBeGreaterThan(0);
  });
});
