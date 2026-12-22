/* What the small screens of the keys and the large screen of the Commander show. */
import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';

const DARK = '#050004';
const LIGHT = '#ffffff';
const GREEN = '#22ff86';
const DIM = '#8a8a8a';
const LINE = '#2a2a2a';

const canvasOf = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D canvas');
  return { canvas, context };
};

/** Keeps the way in which the texture of the model lies on its part. */
const textureLike = (canvas: HTMLCanvasElement, source: Texture): CanvasTexture => {
  const texture = new CanvasTexture(canvas);
  texture.flipY = source.flipY;
  texture.channel = source.channel;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

export const loadScreenFonts = () =>
  Promise.all(['300 100px "Space Grotesk"', '700 100px "Space Grotesk"'].map((font) => document.fonts.load(font)));

const KEY_SIZE = 256;

export const drawKey = (label: string, isLit: boolean, source: Texture): CanvasTexture => {
  const { canvas, context } = canvasOf(KEY_SIZE, KEY_SIZE);
  context.fillStyle = isLit ? GREEN : DARK;
  context.fillRect(0, 0, KEY_SIZE, KEY_SIZE);
  if (!isLit) {
    context.strokeStyle = LINE;
    context.lineWidth = 2;
    context.strokeRect(13, 13, KEY_SIZE - 26, KEY_SIZE - 26);
  }
  context.fillStyle = isLit ? DARK : LIGHT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  let size = 54;
  do {
    context.font = `700 ${size}px "Space Grotesk"`;
    size -= 2;
  } while (context.measureText(label).width > KEY_SIZE - 34 && size > 20);
  context.fillText(label, KEY_SIZE / 2, KEY_SIZE / 2 + 4);
  return textureLike(canvas, source);
};

/** The large screen: the picture of the model with other scenes in it. Places are in pixels of 2048×1200. */
export const createDeskScreen = (source: Texture) => {
  const { canvas, context } = canvasOf(2048, 1200);
  const texture = textureLike(canvas, source);
  return {
    texture,
    draw: (scene: string, next: string, manual: string) => {
      context.drawImage(source.image as CanvasImageSource, 0, 0, canvas.width, canvas.height);
      context.fillStyle = DARK;
      context.fillRect(90, 265, 1120, 190);
      context.fillRect(340, 478, 500, 90);
      context.fillRect(1325, 480, 500, 85);
      context.fillStyle = LIGHT;
      context.font = '300 190px "Space Grotesk"';
      context.fillText(scene, 96, 432, 1100);
      context.font = '300 82px "Space Grotesk"';
      context.fillText(manual, 1332, 552, 480);
      context.fillStyle = DIM;
      context.font = '300 62px "Space Grotesk"';
      context.fillText(next, 348, 538, 480);
      texture.needsUpdate = true;
    },
  };
};
