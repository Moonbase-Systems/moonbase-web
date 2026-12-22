/* The START key and the launch: which picture belongs to which moment of the scroll. Times in heights of the window. */
import { mapRange } from '../utils/film.utils';

export const LAUNCH = {
  /** The key is down, the light has not come yet. */
  pressed: 0.84,
  /** The first film ends in white and the second one starts in it. */
  white: 1,
  /** The rocket is in the air, the heading is back. */
  flying: 1.8,
  /** Two heights stand still; during the last one the page moves on and the rocket goes up. */
  length: 3,
} as const;

/** Places in the films, as shares: frame 103 of 124, and frame 97 of the 127 that the page uses. */
const KEY_PRESSED = 102 / 123;
const ROCKET_FLYING = 96 / 126;

/** How far the heading moves while it goes and comes, in rem. */
const SHIFT = 2.4;

export const launchAt = (time: number) => {
  const { pressed, white, flying, length } = LAUNCH;
  const away = mapRange(time, [0.08, 0.22]);
  const back = mapRange(time, [1.42, 1.64]);
  return {
    isLaunched: time >= white,
    key:
      time < pressed
        ? mapRange(time, [0, pressed], [0, KEY_PRESSED])
        : mapRange(time, [pressed, white], [KEY_PRESSED, 1]),
    launch:
      time < flying
        ? mapRange(time, [white, flying], [0, ROCKET_FLYING])
        : mapRange(time, [flying, length], [ROCKET_FLYING, 1]),
    heading: { opacity: 1 - away + back, shift: back > 0 ? (1 - back) * SHIFT : -away * SHIFT },
  };
};
