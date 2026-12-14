import { describe, expect, it } from 'vitest';

import { ROW_CONNECTOR, ROW_GAP, ROW_LOCK } from '~/data/commander';
import { tourFrame, tourTimeline } from '~/utils/step-tour';

import { PIN_RADIUS, SLOT_RADIUS, slotLine, tonguePin } from './geometry';
import { DOCKING_STEPS, dockingState, type DockingStep, tongueTravel } from './model';

const timeline = tourTimeline(DOCKING_STEPS);
const at = (time: number) => dockingState(tourFrame(timeline, time));
const after = (id: DockingStep) => at(timeline.spans.find((span) => span.id === id)?.end ?? Number.NaN);
const samples = Array.from({ length: Math.round(timeline.length * 60) }, (_, index) => at(index / 60));

describe('dockingState', () => {
  it('lowers the module beside its place with the contacts apart', () => {
    expect(after('lower')).toMatchObject({ lift: 0, offset: ROW_LOCK.draw, slider: ROW_LOCK.stroke, contacts: 0 });
  });

  it('brings the pins to the other module at the end of the pull', () => {
    expect(after('draw').offset).toBeCloseTo(ROW_CONNECTOR.pinReach);
  });

  it('locks with the gap of the row and all contacts closed', () => {
    expect(after('contact')).toMatchObject({ gap: ROW_GAP, slider: 0, tongue: 0, pins: 0, bus: 'off' });
    expect(after('contact').contacts).toBe(ROW_CONNECTOR.pins.length);
  });

  it('ends the connection with an address', () => {
    expect(after('bus').bus).toBe('ready');
  });

  it('ends where the next loop begins', () => {
    expect(after('undock')).toEqual(at(0));
  });

  it('never carries power through open contacts or moves a raised module against the tongues', () => {
    for (const { contacts, bus, lift, offset } of samples) {
      if (contacts === 0) {
        expect(bus).toBe('off');
      }
      if (lift > 0) {
        expect(offset).toBeGreaterThanOrEqual(ROW_LOCK.draw);
      }
    }
  });

  it('keeps the tongue heads inside the grooves', () => {
    const engaged = samples.filter(({ lift }) => lift < ROW_LOCK.tongueZ.top);
    for (const { offset, tongue } of engaged) {
      expect(tongue - offset).toBeGreaterThanOrEqual(-1e-9);
      expect(tongue - offset).toBeLessThanOrEqual(ROW_LOCK.groove.slack + 1e-9);
    }
  });

  it('moves without jumps', () => {
    for (const key of ['lift', 'offset', 'slider', 'tongue'] as const) {
      const steps = samples.slice(1).map((state, index) => Math.abs(state[key] - (samples[index]?.[key] ?? 0)));
      expect(Math.max(...steps), key).toBeLessThan(0.8);
    }
  });
});

describe('lock geometry', () => {
  it('keeps every pin in its slot over the whole stroke', () => {
    for (const tongue of ROW_LOCK.tongues) {
      const [pinX, pinY] = tonguePin(tongue);
      const line = slotLine(tongue);

      for (let slider = 0; slider <= ROW_LOCK.stroke; slider += 0.1) {
        const x = pinX + slider;
        const end = line.findIndex(([lineX]) => lineX >= x - 1e-9);
        const [x0, y0] = line[Math.max(end - 1, 0)] ?? [0, 0];
        const [x1, y1] = line[Math.max(end, 1)] ?? [0, 0];
        const slotY = y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
        expect(Math.abs(pinY + tongueTravel(slider) - slotY)).toBeLessThan(SLOT_RADIUS - PIN_RADIUS);
      }
    }
  });
});
