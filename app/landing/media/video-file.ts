/* The film files that scripts/media/landing.mjs packs: a list of sizes and then H.264 frames, usable while it loads. */

const KEY = 0x80000000;

export type VideoFile = {
  isKey: readonly boolean[];
  /** The bytes of a frame, or null while it has not come yet. */
  frame: (index: number) => Uint8Array | null;
};

/** Reads the list at the start of `bytes`, of which `length` have come, or null when even that is not there. */
export const readVideoFile = (bytes: Uint8Array, length: () => number): VideoFile | null => {
  if (length() < 4) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const frames = view.getUint32(0, true);
  const head = 4 + frames * 4;
  if (length() < head) return null;

  const isKey: boolean[] = [];
  const ends: number[] = [];
  let end = head;
  for (let index = 0; index < frames; index += 1) {
    const entry = view.getUint32(4 + index * 4, true);
    isKey.push(entry >= KEY);
    end += entry % KEY;
    ends.push(end);
  }
  return {
    isKey,
    frame: (index) => {
      const last = ends[index];
      return last === undefined || last > length() ? null : bytes.subarray(ends[index - 1] ?? head, last);
    },
  };
};
