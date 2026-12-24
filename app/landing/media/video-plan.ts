/* What to give the decoder next. A video frame builds on the ones before it, back to the last key frame. */

/** The key frame from which `index` can be decoded. */
export const keyOf = (index: number, isKey: readonly boolean[]): number => {
  let key = index;
  while (key > 0 && !isKey[key]) key -= 1;
  return key;
};

/** Frames that have to go in for `index` to come out, when `fed` was the last one that went in (-1 for none). */
export const runTo = (index: number, fed: number, isKey: readonly boolean[]): number[] => {
  const key = keyOf(index, isKey);
  const start = fed >= key && fed < index ? fed + 1 : key;
  return Array.from({ length: index - start + 1 }, (_, offset) => start + offset);
};

type Reach = { ahead: number; behind: number };
type Plan = { wanted: number[]; keeps: (index: number) => boolean };

/**
 * `wanted` frames are decoded, the most urgent first. Others stay when they are at hand anyway: the ones just passed, and
 * on the way back everything from the key frame on, or each step would decode the same frames again.
 */
export const planFrames = (
  target: number,
  direction: 1 | -1,
  frames: number,
  isKey: readonly boolean[],
  { ahead, behind }: Reach,
  loop: readonly [number, number] | null = null,
): Plan => {
  const wanted = [target];
  for (let index = target; wanted.length <= ahead;) {
    index += direction;
    if (loop && direction > 0 && index > loop[1]) index = loop[0];
    if (index < 0 || index >= frames || wanted.includes(index)) break;
    wanted.push(index);
  }
  const lowest = direction > 0 ? target - behind : keyOf(Math.min(...wanted), isKey);
  const highest = direction > 0 ? target : target + behind;
  return { wanted, keeps: (index) => wanted.includes(index) || (index >= lowest && index <= highest) };
};
