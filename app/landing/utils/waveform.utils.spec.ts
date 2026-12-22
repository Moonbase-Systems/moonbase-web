import { describe, expect, it } from 'vitest';

import { SOUND_SAMPLES, soundLevel, waveformPath } from './waveform.utils';

const OFF = [false, false, false, false] as const;

describe('example voice', () => {
  it('draws one stroke per sample', () => {
    expect(waveformPath(OFF).match(/M/g)).toHaveLength(SOUND_SAMPLES.length);
  });

  it('silences the pauses with the gate', () => {
    const pause = SOUND_SAMPLES[0]!;
    expect(soundLevel(pause, [true, false, false, false])).toBeLessThan(0.01);
    expect(soundLevel(pause, OFF)).toBeGreaterThan(0.1);
  });

  it('removes the rumble with the equalizer', () => {
    const pause = SOUND_SAMPLES[0]!;
    expect(soundLevel(pause, [false, true, false, false])).toBeCloseTo(pause.hiss);
  });

  it('keeps everything under the ceiling of the limiter', () => {
    const levels = SOUND_SAMPLES.map((sample) => soundLevel(sample, [false, false, false, true]));
    expect(Math.max(...levels)).toBeLessThanOrEqual(0.62);
  });

  it('brings loud and quiet closer with the compressor', () => {
    const spread = (compressor: boolean) => {
      const loud = soundLevel(SOUND_SAMPLES[42]!, [false, true, compressor, false]);
      const quiet = soundLevel(SOUND_SAMPLES[70]!, [false, true, compressor, false]);
      return loud / quiet;
    };
    expect(spread(true)).toBeLessThan(spread(false));
  });
});
