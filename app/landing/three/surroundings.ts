/* What shines on the metal of the 3D models. */
import { Color, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, type WebGLRenderer } from 'three';

import { disposeScene } from './stage';

/** Darkness with two soft panels and a touch of the green of the page. */
export const surroundings = (renderer: WebGLRenderer) => {
  const room = new Scene();
  const panel = (
    color: number,
    strength: number,
    at: readonly [number, number, number],
    width: number,
    height: number,
  ) => {
    const mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: 2 }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.background = new Color(0x0b0b0e);
  panel(0xffffff, 3.6, [-6, 3, 4], 4, 9);
  panel(0xdfe8ff, 2.5, [6, 2, -3], 3, 9);
  panel(0x22ff86, 0.7, [5, -4, 3], 4, 3);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  disposeScene(room);
  return texture;
};
