/* The flight out of the nozzle: which moment of the film and which place of the picture belong to the scroll. */
import { mapRange } from '../utils/film.utils';

export const ENGINE = {
  /** The camera has arrived and the film repeats from here on. */
  arrived: 0.92,
  length: 1,
  /** One turn of the wheel at either end carries the visitor through the whole flight. */
  stops: [
    { at: 0, up: 1 },
    { at: 1, down: 1 },
  ],
} as const;

/** The film first covers the window. In the end it is this much of its width, at the right edge, a little over it. */
const ASIDE = { width: 0.9, over: 0.015 } as const;

const smooth = (value: number) => value * value * (3 - 2 * value);

export const engineAt = (time: number, loopStart: number, stage: { width: number; height: number }) => {
  const aside = smooth(mapRange(time, [0.3, ENGINE.arrived]));
  const cover = Math.max(stage.width, (stage.height * 16) / 9);
  const start = { scale: 1, x: (stage.width - cover) / 2, y: (stage.height - (cover * 9) / 16) / 2 };
  const end = {
    scale: (stage.width * ASIDE.width) / cover,
    x: stage.width * (1 - ASIDE.width + ASIDE.over),
    y: 0,
  };
  const mix = (from: number, to: number) => from + (to - from) * aside;
  return {
    film: mapRange(time, [0, ENGINE.arrived], [0, loopStart]),
    aside,
    scale: mix(start.scale, end.scale),
    x: mix(start.x, end.x),
    y: mix(start.y, end.y),
    text: smooth(mapRange(time, [0.5, 0.8])),
  };
};
