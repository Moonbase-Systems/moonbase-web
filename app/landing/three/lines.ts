/* The line models of the holograms: 16-bit points in a file, drawn as lines of the same width on every screen. */
import { BufferAttribute, BufferGeometry, type DepthModes } from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';

import { landingMediaUrl } from '../constants/media';
import type { LandingLines, LandingSolid } from '../models/landing-media.domain';

export const HOLOGRAM_COLOR = 0x22ff86;

const fetchBuffer = async (file: string): Promise<ArrayBuffer> => {
  const response = await fetch(landingMediaUrl(file));
  if (!response.ok) throw new Error(`${response.status} ${file}`);
  return response.arrayBuffer();
};

const decode = (numbers: Int16Array, { scale, offset }: LandingLines): Float32Array => {
  const points = new Float32Array(numbers.length);
  for (let index = 0; index < numbers.length; index += 1) {
    points[index] = (numbers[index] ?? 0) * scale + (offset[index % 3] ?? 0);
  }
  return points;
};

export const loadLines = async (lines: LandingLines): Promise<LineSegmentsGeometry> => {
  const numbers = new Int16Array(await fetchBuffer(lines.file), 0, lines.segments * 6);
  return new LineSegmentsGeometry().setPositions(decode(numbers, lines));
};

/** The body of a line model, for its depth only: it hides the lines behind it. */
export const loadSolid = async (solid: LandingSolid, lines: LandingLines): Promise<BufferGeometry> => {
  const buffer = await fetchBuffer(solid.file);
  const points = decode(new Int16Array(buffer, 0, solid.vertices * 3), lines);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(points, 3));
  geometry.setIndex(new BufferAttribute(new Uint16Array(buffer, solid.indexOffset, solid.triangles * 3), 1));
  return geometry;
};

type LineLook = { width: number; opacity: number; depth?: DepthModes };

export const makeLines = (geometry: LineSegmentsGeometry, { width, opacity, depth }: LineLook): LineSegments2 => {
  const material = new LineMaterial({
    color: HOLOGRAM_COLOR,
    linewidth: width,
    opacity,
    transparent: true,
    depthWrite: false,
    depthTest: depth !== undefined,
    toneMapped: false,
  });
  if (depth !== undefined) material.depthFunc = depth;
  const lines = new LineSegments2(geometry, material);
  lines.frustumCulled = false;
  return lines;
};
