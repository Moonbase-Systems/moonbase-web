/* The example voice of the sound section: a few words over hiss and rumble, and what each effect does with them. */

export type SoundSample = { speech: number; hiss: number; rumble: number };

/** Gate, equalizer, compressor and limiter, in the order of the switches. */
export type SoundEffects = readonly [boolean, boolean, boolean, boolean];

/* First and last sample of each word, and how loud it is said. */
const WORDS: readonly (readonly [number, number, number])[] = [
  [6, 26, 0.5],
  [34, 50, 0.95],
  [58, 82, 0.38],
  [92, 116, 0.8],
];
const SAMPLES = 126;

/* Rounded, so that the last bit of a sine, which differs between engines, cannot change the drawn path. */
const round = (value: number) => Math.round(value * 1000) / 1000;

const noise = (index: number, seed: number) => {
  const x = Math.sin(index * seed) * 43758.5453;
  return x - Math.floor(x);
};

export const SOUND_SAMPLES: readonly SoundSample[] = Array.from({ length: SAMPLES }, (_, index) => {
  const word = WORDS.find(([first, last]) => index >= first && index <= last);
  const speech = word
    ? Math.sin(((index - word[0]) / (word[1] - word[0])) * Math.PI) ** 0.5 * word[2] * (0.6 + 0.4 * noise(index, 12.99))
    : 0;
  return {
    speech: round(speech),
    hiss: round(0.05 + 0.05 * noise(index, 78.23)),
    rumble: round(0.1 + 0.05 * Math.sin(index / 5)),
  };
});

/** How high one sample stands after the effects that are on, 0 for silence and about 1 for the loudest word. */
export const soundLevel = ({ speech, hiss, rumble }: SoundSample, effects: SoundEffects): number => {
  const [gate, equalizer, compressor, limiter] = effects;
  let level = speech + hiss + (equalizer ? 0 : rumble);
  if (gate && speech < 0.06) level = 0.004;
  if (compressor) level = level > 0.4 ? 0.4 + (level - 0.4) / 3 : level * 1.15;
  if (limiter) level = Math.min(level, 0.62);
  return level;
};

/** One vertical stroke per sample in a 760×300 drawing. */
export const waveformPath = (effects: SoundEffects): string =>
  SOUND_SAMPLES.map((sample, index) => {
    const half = Math.min(soundLevel(sample, effects), 1.1) * 130;
    return `M${index * 6 + 5} ${(150 - half).toFixed(1)}V${(150 + half).toFixed(1)}`;
  }).join('');
