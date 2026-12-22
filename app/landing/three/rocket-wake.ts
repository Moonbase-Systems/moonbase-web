/* What shows that the rocket flies: its flame, sparks that stay behind, and stars that pass along its way. */
import { Group } from 'three';

import { ease, sway } from '../motion/flight';
import { showOutside } from './glitch-mask';
import { createStreaks, HOLOGRAM_COLOR } from './lines';

/** All lengths in heights of the rocket. */
const NOZZLES = [
  [0, 0],
  [-0.041, -0.031],
  [-0.031, 0.041],
  [0.041, 0.031],
  [0.031, -0.041],
] as const;
const FLAMES = 15;
const SPARKS = 34;
const STARS = 18;
/** Stars pass only this far to the left and to the right of the rocket: the title is on the left. */
const SKY = { left: 0.27, right: 0.8, top: 1.3, bottom: -1.3 };

/** Spread evenly, but without an order that could be seen. */
const spread = (index: number, step: number) => (index * step) % 1;
const share = (value: number) => value - Math.floor(value);

export const createRocketWake = () => {
  const flame = createStreaks(NOZZLES.length * FLAMES, { width: 1.5, color: HOLOGRAM_COLOR });
  const sparks = createStreaks(SPARKS, { width: 1.6, color: 0x8dffc0 });
  const stars = createStreaks(STARS, { width: 1.2, color: 0xd5efe2 });
  for (const { lines } of [flame, sparks]) showOutside(lines.material);
  stars.lines.renderOrder = -1;

  const jet = new Group();
  jet.add(flame.lines, sparks.lines);

  return {
    /** Goes with the rocket, but does not turn round its axis. */
    jet,
    /** Lies along the way of the flight. */
    stars: stars.lines,
    /** `flow` is the distance flown so far, `turn` the turn of the hull, `power` the length of the flame. */
    move: (flow: number, time: number, turn: number, power: number, light: number) => {
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      NOZZLES.forEach(([nozzleX, nozzleZ], nozzle) => {
        const [x, z] = [nozzleX * cos + nozzleZ * sin, nozzleZ * cos - nozzleX * sin];
        const breath = 1 + 0.16 * sway(time + nozzle * 3.1, 0.34, 0.57, 1.4);
        for (let index = 0; index < FLAMES; index += 1) {
          const seed = spread(index + nozzle * 5, 0.618);
          const angle = (index / FLAMES) * Math.PI * 2 + nozzle;
          const way = share(flow * (1.25 + 0.6 * seed) + seed * 7);
          const reach = (0.15 + 0.13 * spread(index, 0.371)) * power * breath;
          const place = (at: number): [number, number, number] => {
            const radius = 0.0115 * (1 + 0.7 * at - 0.9 * at * at) + 0.004 * at * sway(time + index, 0.6, 0.9);
            return [x + Math.cos(angle) * radius, -at * reach, z + Math.sin(angle) * radius];
          };
          const strength = light * ease(0, 0.08, way) * (1 - way) ** 1.2;
          flame.set(nozzle * FLAMES + index, place(way), place(Math.min(way + 0.26, 1)), strength, strength * 0.35);
        }
      });
      flame.update();

      for (let index = 0; index < SPARKS; index += 1) {
        const [a, b, c] = [spread(index, 0.618), spread(index, 0.755), spread(index, 0.57)];
        const way = share(flow * (0.42 + 0.3 * a) + b * 5);
        const angle = c * Math.PI * 2;
        const radius = 0.02 + 0.028 * b + (0.02 + 0.075 * a) * way;
        const [x, y, z] = [Math.cos(angle) * radius, -0.03 - way * (0.3 + 0.24 * c) * power, Math.sin(angle) * radius];
        // A piece of a line that slowly turns over
        const [tilt, size] = [time * (1.5 + 2 * a) + index, 0.006 + 0.009 * b];
        const [dx, dy] = [Math.sin(tilt) * size * 0.7, Math.cos(tilt) * size];
        const strength = light * ease(0, 0.1, way) * (1 - way) ** 0.8 * (0.75 + 0.25 * Math.sin(time * 5 + index));
        sparks.set(index, [x - dx, y - dy, z], [x + dx, y + dy, z], strength, strength);
      }
      sparks.update();

      for (let index = 0; index < STARS; index += 1) {
        const [a, b, c] = [spread(index, 0.618), spread(index, 0.755), spread(index, 0.57)];
        const way = share(flow * (0.1 + 0.13 * a) + b * 3);
        const y = SKY.top + (SKY.bottom - SKY.top) * way;
        const x = -SKY.left + (SKY.left + SKY.right) * share(c + 0.31 * a);
        const z = -0.35 - 1.1 * (1 - a);
        const length = (0.05 + 0.08 * a) * (0.6 + 0.4 * power);
        const strength = light * (0.2 + 0.32 * a) * ease(0, 0.12, way) * (1 - ease(0.82, 1, way));
        stars.set(index, [x, y, z], [x, y + length, z], strength, 0);
      }
      stars.update();
    },
  };
};
