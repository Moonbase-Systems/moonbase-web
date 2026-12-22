/** Frames in a second of the films. */
const RATE = 24;

const pad = (value: number) => String(value).padStart(2, '0');

/** As on a camera: hours, minutes, seconds and frames. */
export const timeCode = (seconds: number): string => {
  const frames = Math.floor(seconds * RATE + 1e-6);
  const whole = Math.floor(frames / RATE);
  return [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60, frames % RATE].map(pad).join(':');
};
