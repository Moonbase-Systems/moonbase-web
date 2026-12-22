/*
 * The codec removes the fine grain of the renders, and then dark gradients show steps. The page puts a grain of a few
 * levels back. It is plain light and dark specks: a blend mode such as "overlay" would read the canvas back every time.
 */
const TILE = 256;
/** The most a speck can change a pixel, of 255. */
const STRENGTH = 6;

let tile: HTMLCanvasElement | null = null;

const grainTile = (): HTMLCanvasElement | null => {
  if (tile) return tile;
  const canvas = document.createElement('canvas');
  canvas.width = TILE;
  canvas.height = TILE;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const picture = context.createImageData(TILE, TILE);
  for (let offset = 0; offset < picture.data.length; offset += 4) {
    const speck = (Math.random() - Math.random()) * STRENGTH;
    const value = speck > 0 ? 255 : 0;
    picture.data.set([value, value, value, Math.round(Math.abs(speck))], offset);
  }
  context.putImageData(picture, 0, 0);
  tile = canvas;
  return tile;
};

/** Another place of the tile for every frame, always the same one for the same frame. */
export const drawGrain = (context: CanvasRenderingContext2D, frame: number): void => {
  const source = grainTile();
  const pattern = source && context.createPattern(source, 'repeat');
  if (!pattern) return;

  const x = (frame * 97) % TILE;
  const y = (frame * 61) % TILE;
  context.save();
  context.fillStyle = pattern;
  context.translate(-x, -y);
  context.fillRect(0, 0, context.canvas.width + TILE, context.canvas.height + TILE);
  context.restore();
};
