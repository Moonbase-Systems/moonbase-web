import manifest from '../../media/manifest.json';

export type MediaImageName = keyof typeof manifest.images;
export type MediaModelName = keyof typeof manifest.models;
export type MediaSequenceName = keyof typeof manifest.sequences;

interface EncodedImage {
  file: string;
  width: number;
}

export interface MediaImage {
  /** Size of the original render: gives the aspect ratio. */
  width: number;
  height: number;
  avifSrcset: string;
  webpSrcset: string;
  /** For browsers without `srcset`. */
  src: string;
}

export interface MediaSequence {
  frames: number;
  width: number;
  height: number;
  frameUrl: (index: number) => string;
}

const mediaUrl = (file: string) => `/media/${file}`;
const srcset = (files: readonly EncodedImage[]) =>
  files.map(({ file, width }) => `${mediaUrl(file)} ${width}w`).join(', ');

export function getMediaImage(name: MediaImageName): MediaImage {
  const { width, height, avif, webp } = manifest.images[name];
  const middle = webp[Math.floor(webp.length / 2)] as EncodedImage;

  return {
    width,
    height,
    avifSrcset: srcset(avif),
    webpSrcset: srcset(webp),
    src: mediaUrl(middle.file),
  };
}

/** Picks the smallest size that covers `displayWidth` device pixels, or the largest one there is. */
export function getMediaSequence(name: MediaSequenceName, displayWidth: number): MediaSequence {
  const { frames, sizes } = manifest.sequences[name];
  const ordered = [...sizes].sort((a, b) => a.width - b.width);
  const { folder, format, width, height } = (ordered.find((size) => size.width >= displayWidth) ??
    ordered.at(-1)) as (typeof sizes)[number];

  return {
    frames,
    width,
    height,
    frameUrl: (index) => mediaUrl(`${folder}/${String(index).padStart(4, '0')}.${format}`),
  };
}

export function getMediaModelUrl(name: MediaModelName): string {
  return mediaUrl(manifest.models[name].file);
}
