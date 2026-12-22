import { describe, expect, it } from 'vitest';

import { RAIL_STOPS } from '../constants/rail';
import { RAIL_BEND, railBend, railGoals, railHeight, railShare, railStop } from './rail';

const TOPS = [0, 1900, 3100, 3700, 6100, 6600];
const LAST = 6200;
const goals = railGoals(TOPS, LAST);

describe('railGoals', () => {
  it('keeps the tops that the page can reach', () => {
    expect(goals.slice(0, 4)).toEqual(TOPS.slice(0, 4));
  });

  it('keeps every section reachable when the last ones fit in one window', () => {
    expect(goals.at(-1)).toBe(LAST);
    goals.slice(1).forEach((goal, index) => expect(goal).toBeGreaterThan(goals[index]!));
  });
});

describe('railShare and railHeight', () => {
  it('put every section at its own stop', () => {
    goals.forEach((goal, index) => {
      expect(railShare(goals, goal)).toBeCloseTo(index / (goals.length - 1));
      expect(railHeight(goals, index / (goals.length - 1))).toBeCloseTo(goal);
    });
  });

  it('go there and back, and stay on the way', () => {
    for (let y = 0; y <= LAST; y += 173) expect(railHeight(goals, railShare(goals, y))).toBeCloseTo(y);
    expect(railShare(goals, -50)).toBe(0);
    expect(railShare(goals, LAST + 50)).toBe(1);
    expect(railHeight(goals, 2)).toBe(LAST);
  });
});

describe('railStop', () => {
  it('names the section at its goal in every window, and a little before it', () => {
    for (const windowHeight of [600, 900, 1440]) {
      goals.forEach((goal, index) => expect(railStop(goals, goal, windowHeight)).toBe(index));
      expect(railStop(goals, 1700, windowHeight)).toBe(1);
      expect(railStop(goals, 900, windowHeight)).toBe(0);
    }
  });
});

describe('railBend', () => {
  it('starts and ends in the middle', () => {
    expect(railBend(0, 500).x).toBeCloseTo(0);
    expect(railBend(0.25, 500).x).toBeCloseTo(RAIL_BEND);
    expect(railBend(1, 500).x).toBeCloseTo(0);
  });
});

it('has one stop for every name and section', () => {
  expect(new Set(RAIL_STOPS.map(({ name }) => name)).size).toBe(RAIL_STOPS.length);
  expect(new Set(RAIL_STOPS.map(({ id }) => id)).size).toBe(RAIL_STOPS.length);
});
