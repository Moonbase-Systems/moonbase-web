import { describe, expect, it } from 'vitest';

import { createHold } from './hold';

const AT = 1.1;

describe('createHold', () => {
  const setUp = () => {
    const picture = { isSeen: false };
    return { picture, hold: createHold({ at: AT, isSeen: () => picture.isSeen }) };
  };

  it('stops a wheel that would pass the place, from both sides', () => {
    expect(setUp().hold.wheel(0.8, 0.1, 0)).toBe(false);
    expect(setUp().hold.wheel(1, 0.3, 0)).toBe(true);
    expect(setUp().hold.wheel(1.2, -0.3, 0)).toBe(true);
  });

  it('goes on with the first new turn after the picture has been seen', () => {
    const { hold, picture } = setUp();
    expect(hold.wheel(1, 0.3, 0)).toBe(true);
    expect(hold.wheel(AT, 0.1, 1000)).toBe(true);
    picture.isSeen = true;
    // Still the same turn of the wheel
    expect(hold.wheel(AT, 0.1, 1050)).toBe(true);
    expect(hold.wheel(AT, 0.1, 1300)).toBe(false);
    expect(hold.wheel(1.2, 0.1, 1350)).toBe(false);
  });

  it('brings back a scroll that has run past the place', () => {
    const { hold } = setUp();
    hold.wheel(0.8, 0.1, 0);
    expect(hold.scroll(0.9, 10)).toBe(false);
    expect(hold.scroll(1.3, 30)).toBe(true);
  });

  it('never stops a link or a key', () => {
    const { hold } = setUp();
    expect(hold.scroll(0.5, 1000)).toBe(false);
    expect(hold.scroll(2.2, 1020)).toBe(false);
  });

  it('keeps nobody for long, and holds again after the visitor has been away', () => {
    const { hold } = setUp();
    expect(hold.wheel(1, 0.3, 0)).toBe(true);
    expect(hold.wheel(AT, 0.1, 6100)).toBe(false);
    hold.scroll(1.8, 6200);
    expect(hold.wheel(1.2, -0.3, 7000)).toBe(true);
  });
});
