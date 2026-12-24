import { describe, expect, it } from 'vitest';

import { readVideoFile } from './video-file';

/** Three frames of 2, 1 and 3 bytes; the first and the last one are key frames. */
const file = () => {
  const bytes = new Uint8Array(16 + 6);
  const view = new DataView(bytes.buffer);
  [3, 0x80000002, 1, 0x80000003].forEach((value, index) => view.setUint32(index * 4, value, true));
  bytes.set([1, 2, 3, 4, 5, 6], 16);
  return bytes;
};

describe('readVideoFile', () => {
  it('waits for the list of frames', () => {
    expect(readVideoFile(file(), () => 3)).toBeNull();
    expect(readVideoFile(file(), () => 15)).toBeNull();
  });

  it('gives the frames that have come', () => {
    let length = 18;
    const video = readVideoFile(file(), () => length);
    expect(video?.isKey).toEqual([true, false, true]);
    expect([...(video?.frame(0) ?? [])]).toEqual([1, 2]);
    expect(video?.frame(1)).toBeNull();
    length = 22;
    expect([...(video?.frame(1) ?? [])]).toEqual([3]);
    expect([...(video?.frame(2) ?? [])]).toEqual([4, 5, 6]);
    expect(video?.frame(3)).toBeNull();
  });
});
