import manifest from '../../media/manifest.json';

export type MediaImageName = keyof typeof manifest.images;
export type MediaModelName = keyof typeof manifest.models;
export type MediaSequenceName = keyof typeof manifest.sequences;
export type MediaVideoName = keyof typeof manifest.videos;
export type MediaShareName = keyof typeof manifest.share;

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

export interface MediaVideo {
  src: string;
  width: number;
  height: number;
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

/** One frame of a sequence as an ordinary image, in every size there is. */
export function getMediaSequenceStill(name: MediaSequenceName, index: number) {
  const urls = manifest.sequences[name].sizes.map(({ width }) => ({
    width,
    url: getMediaSequence(name, width).frameUrl(index),
  }));

  return { src: urls[0]?.url, srcset: urls.map(({ url, width }) => `${url} ${width}w`).join(', ') };
}

export function getMediaModelUrl(name: MediaModelName): string {
  return mediaUrl(manifest.models[name].file);
}

export function getMediaVideo(name: MediaVideoName): MediaVideo {
  // While the manifest lists no videos, its type has no entries to look up
  const videos: Record<string, Omit<MediaVideo, 'src'> & { file: string }> = manifest.videos;
  const { file, width, height } = videos[name] as (typeof videos)[string];

  return { src: mediaUrl(file), width, height };
}

/** Picture for a shared link. Messengers fetch it from outside the page, so they need the address with the domain. */
export function getMediaShare(name: MediaShareName, baseUrl: string) {
  const { file, width, height } = manifest.share[name];

  return { url: `${baseUrl}${mediaUrl(file)}`, width, height };
}
