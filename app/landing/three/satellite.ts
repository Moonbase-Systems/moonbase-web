/* The satellite as in its still picture: a white box with a dark band, a dish and two wings of solar panels. */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  type Material,
  type Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';

import { showInside, showOutside } from './glitch-mask';
import { linesOf, makeLines } from './lines';

const PANEL = { width: 0.78, height: 1.02, gap: 0.07, count: 3 };
const CELLS = [4, 5] as const;

/** The blue cells and the silver lines between them. */
const drawCells = () => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [256, 320];
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#b9c6d2';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const [columns, rows] = CELLS;
    const [width, height] = [canvas.width / columns, canvas.height / rows];
    for (let column = 0; column < columns; column += 1) {
      for (let row = 0; row < rows; row += 1) {
        const [x, y] = [column * width + 3, row * height + 3];
        const shade = context.createLinearGradient(x, y, x + width, y + height);
        shade.addColorStop(0, (column + row) % 2 ? '#2f6da8' : '#2a639c');
        shade.addColorStop(1, '#173f6c');
        context.fillStyle = shade;
        context.fillRect(x, y, width - 6, height - 6);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const drawHalo = () => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [64, 64];
  const context = canvas.getContext('2d');
  if (context) {
    const shade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    shade.addColorStop(0, 'rgb(255 255 255 / 100%)');
    shade.addColorStop(0.18, 'rgb(255 255 255 / 45%)');
    shade.addColorStop(1, 'rgb(255 255 255 / 0%)');
    context.fillStyle = shade;
    context.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
};

export const createSatellite = () => {
  const white = new MeshStandardMaterial({ color: 0xe4e6e8, roughness: 0.5, metalness: 0.15 });
  const dark = new MeshStandardMaterial({ color: 0x1b2120, roughness: 0.45, metalness: 0.3 });
  const metal = new MeshStandardMaterial({ color: 0x8b9095, roughness: 0.35, metalness: 0.9 });
  const green = new MeshBasicMaterial({ color: 0x4dffa0, toneMapped: false });
  const cells = drawCells();
  const panel = new MeshStandardMaterial({
    map: cells,
    emissiveMap: cells,
    emissive: 0xffffff,
    emissiveIntensity: 0.16,
    roughness: 0.32,
    metalness: 0.35,
  });
  const dish = new MeshStandardMaterial({ color: 0xdfe3e4, roughness: 0.55, metalness: 0.1, side: DoubleSide });

  const satellite = new Group();
  const solid = new Group();
  satellite.add(solid);
  const add = (
    geometry: BufferGeometry,
    material: Material | Material[],
    [x, y, z]: readonly [number, number, number],
    parent: Group = solid,
  ) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  add(new BoxGeometry(1.15, 1.35, 1.15), white, [0, 0.02, 0]);
  add(new BoxGeometry(1.2, 0.34, 1.2), dark, [0, -0.32, 0]);
  add(new BoxGeometry(1.215, 0.028, 1.215), green, [0, -0.14, 0]);
  for (const side of [-1, 1]) {
    add(new BoxGeometry(0.62, 0.5, 0.05), dark, [0, 0.28, side * 0.585]);
    add(new CylinderGeometry(0.11, 0.13, 0.1, 20), metal, [side * 0.25, 0.28, 0.62 * side]).rotation.x = Math.PI / 2;
  }
  add(new CylinderGeometry(0.2, 0.3, 0.2, 24, 1, true), dish, [0, -0.75, 0]);

  // The dish turns by itself, a little aside
  const antenna = new Group();
  antenna.position.set(0, 0.7, 0);
  solid.add(antenna);
  add(new CylinderGeometry(0.03, 0.03, 0.5, 10), metal, [0, 0.2, 0], antenna);
  const bowl = new Group();
  bowl.position.y = 0.42;
  bowl.rotation.z = 0.42;
  antenna.add(bowl);
  const curve = Array.from({ length: 13 }, (_, index) => new Vector2((index / 12) * 0.56, 0.19 * (index / 12) ** 2));
  add(new LatheGeometry(curve, 40), dish, [0, 0, 0], bowl);
  add(new CylinderGeometry(0.016, 0.016, 0.42, 8), metal, [0, 0.21, 0], bowl);
  add(new SphereGeometry(0.055, 16, 12), green, [0, 0.43, 0], bowl);

  const wings = [-1, 1].map((side) => {
    const wing = new Group();
    wing.position.set(side * 0.58, 0.02, 0);
    solid.add(wing);
    const length = PANEL.count * (PANEL.width + PANEL.gap);
    add(
      new CylinderGeometry(0.028, 0.028, length + 0.3, 8),
      metal,
      [side * (length / 2 + 0.1), 0, -0.02],
      wing,
    ).rotation.z = Math.PI / 2;
    const plate = new BoxGeometry(PANEL.width, PANEL.height, 0.035);
    for (let index = 0; index < PANEL.count; index += 1) {
      const x = side * (0.3 + PANEL.width / 2 + index * (PANEL.width + PANEL.gap));
      add(plate, [metal, metal, metal, metal, panel, panel], [x, 0, 0], wing);
    }
    return wing;
  });

  const halo = drawHalo();
  const lamps = [
    { at: [0.5, -0.66, 0.5], color: 0x22ff86 },
    { at: [-0.5, 0.74, 0.5], color: 0xffffff },
  ].map(({ at, color }) => {
    const [x = 0, y = 0, z = 0] = at;
    const bulb = add(new SphereGeometry(0.035, 12, 8), new MeshBasicMaterial({ color, toneMapped: false }), [x, y, z]);
    const light = new SpriteMaterial({
      map: halo,
      color,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const sprite = new Sprite(light);
    sprite.position.set(x * 1.12, y * 1.05, z * 1.12);
    solid.add(sprite);
    return { bulb, sprite, light };
  });

  /* The hologram: the edges of every part, and of every cell of the panels. A wing takes its lines along. */
  const hologram = new Group();
  const parts = [solid, ...wings, antenna];
  const pairs = parts.map((part) => {
    const lines = makeLines(linesOf(edgesOf(part, parts)), { width: 1, opacity: 0.9 });
    const holder = new Group();
    holder.add(lines);
    hologram.add(holder);
    showInside(lines.material);
    return { part, holder };
  });
  hologram.visible = false;
  satellite.add(hologram);
  solid.traverse((node) => {
    const { material } = node as { material?: Material | Material[] };
    for (const item of [material].flat()) if (item) showOutside(item);
  });

  return {
    object: satellite,
    /** The mask of a glitch is set: the lines are wanted in its shapes. */
    showLines: (value: boolean) => {
      hologram.visible = value;
    },
    /** `seconds` of the clock; `face` is where the panels look, in radians. */
    move: (seconds: number, face: number) => {
      wings.forEach((wing) => (wing.rotation.x = face));
      antenna.rotation.y = seconds * 0.7;
      lamps.forEach(({ sprite, light, bulb }, index) => {
        const phase = (seconds / 1.8 + index * 0.5) % 1;
        const power = Math.exp(-(((phase - 0.12) / 0.07) ** 2));
        light.opacity = 0.12 + 0.88 * power;
        sprite.scale.setScalar(0.35 + 0.75 * power);
        bulb.scale.setScalar(0.8 + 0.5 * power);
      });
      for (const { part, holder } of pairs) {
        if (part === solid) continue;
        holder.position.copy(part.position);
        holder.rotation.copy(part.rotation);
      }
    },
  };
};

/** The sharp edges of everything in `part`, without the parts that move by themselves. */
const edgesOf = (part: Group, moving: readonly Group[]): Float32Array => {
  const points: number[] = [];
  const point = new Vector3();
  const collect = (node: Group | Mesh, matrix: Matrix4) => {
    if (node instanceof Mesh && !(node.geometry instanceof SphereGeometry)) {
      const edges = new EdgesGeometry(node.geometry as BufferGeometry, 24);
      const positions = edges.getAttribute('position');
      for (let index = 0; index < positions.count; index += 1) {
        point.fromBufferAttribute(positions, index).applyMatrix4(matrix);
        points.push(point.x, point.y, point.z);
      }
      edges.dispose();
      if (Array.isArray(node.material)) points.push(...cellLines(matrix));
    }
    for (const child of node.children as (Group | Mesh)[]) {
      if (moving.includes(child as Group) || child instanceof Sprite) continue;
      child.updateMatrix();
      collect(child, matrix.clone().multiply(child.matrix));
    }
  };
  collect(part, part.matrix.clone().identity());
  return new Float32Array(points);
};

const cellLines = (matrix: Matrix4): number[] => {
  const [columns, rows] = CELLS;
  const [right, top] = [PANEL.width / 2, PANEL.height / 2];
  const ends: number[] = [];
  for (let column = 1; column < columns; column += 1) {
    const x = -right + (column / columns) * PANEL.width;
    ends.push(x, -top, 0, x, top, 0);
  }
  for (let row = 1; row < rows; row += 1) {
    const y = -top + (row / rows) * PANEL.height;
    ends.push(-right, y, 0, right, y, 0);
  }
  const lines = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(ends, 3)).applyMatrix4(matrix);
  return Array.from(lines.getAttribute('position').array);
};
