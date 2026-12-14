import { describe, expect, it } from 'vitest';

import en from '../../../../i18n/locales/en/takeapart.json';
import pl from '../../../../i18n/locales/pl/takeapart.json';
import { MODULE_IDS } from '../../../data/commander';
import { calloutsOf, START_STATE, STEPS } from './director';
import { CALLOUT_PARAMS, PLAIN_CALLOUTS } from './facts';

const states = [
  START_STATE,
  ...STEPS.map(({ state }) => state),
  ...MODULE_IDS.map((module) => ({ ...START_STATE, module, explode: 1 })),
];
const keys = new Set(states.flatMap(calloutsOf).map(({ key }) => key));

describe.each([
  ['pl', pl],
  ['en', en],
])('texts of the take-apart panel in %s', (_, { takeapart }) => {
  const parts: Readonly<Record<string, { name: string; note?: string }>> = takeapart.parts;

  it.each([...keys])('names the label %s and fills every value in its note', (key) => {
    expect(parts[key]?.name).toBeTruthy();
    if (PLAIN_CALLOUTS.has(key)) {
      return;
    }
    const note = parts[key]?.note;
    const wanted = [...(note ?? '').matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();

    expect(note).toBeTruthy();
    expect(wanted).toEqual(Object.keys(CALLOUT_PARAMS[key] ?? {}).sort());
  });

  it('has a title, a text and a label for every step', () => {
    for (const id of [...STEPS.map((step) => step.id), ...MODULE_IDS]) {
      expect(takeapart.steps[id], id).toMatchObject({
        label: expect.any(String),
        text: expect.any(String),
        title: expect.any(String),
      });
    }
  });
});
