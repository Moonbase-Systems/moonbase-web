import { describe, expect, it } from 'vitest';

import { mediaContentType, mediaDirectory, parseRange, resolveMediaPath } from './media';

describe('resolveMediaPath', () => {
  it('resolves files inside the directory', () => {
    expect(resolveMediaPath('/srv/media', 'turntable-960.abc/0001.webp')).toBe(
      '/srv/media/turntable-960.abc/0001.webp',
    );
  });

  it.each(['../secret.webp', 'a/../../secret.webp', '/etc/passwd', '../media-old/a.webp', '', 'a\0.webp'])(
    'rejects %j',
    (path) => {
      expect(resolveMediaPath('/srv/media', path)).toBeUndefined();
    },
  );
});

describe('mediaDirectory', () => {
  it('takes the front page from the site itself and everything else from the host', () => {
    expect(mediaDirectory('landing/a.avif', { MEDIA_DIR: '/srv/media' })).toBe('media');
    expect(mediaDirectory('landing/a.avif', { LANDING_MEDIA_DIR: '/x' })).toBe('/x');
    expect(mediaDirectory('a.avif', { MEDIA_DIR: '/srv/media' })).toBe('/srv/media');
    expect(mediaDirectory('a.avif', {})).toBe('.media');
  });
});

describe('mediaContentType', () => {
  it('knows only web media', () => {
    expect(mediaContentType('a.avif')).toBe('image/avif');
    expect(mediaContentType('a.jpg')).toBe('image/jpeg');
    expect(mediaContentType('a.bin')).toBe('application/octet-stream');
    expect(mediaContentType('a.json')).toBeUndefined();
  });
});

describe('parseRange', () => {
  it.each([
    [undefined, undefined],
    ['bytes=-', undefined],
    ['bytes=0-1,5-6', undefined],
    ['bytes=0-1', { start: 0, end: 1 }],
    ['bytes=90-', { start: 90, end: 99 }],
    ['bytes=90-500', { start: 90, end: 99 }],
    ['bytes=-10', { start: 90, end: 99 }],
    ['bytes=-500', { start: 0, end: 99 }],
    ['bytes=100-', null],
    ['bytes=5-2', null],
    ['bytes=-0', null],
  ])('reads %s', (header, expected) => {
    expect(parseRange(header, 100)).toEqual(expected);
  });
});
