/* The line models of the holograms: 16-bit points in a file, drawn as lines of the same width on every screen. */
import { BufferAttribute, BufferGeometry, type DepthModes, type InterleavedBufferAttribute } from 'three';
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

/** Six numbers for every line: both of its ends. */
export const loadSegments = async (lines: LandingLines): Promise<Float32Array> =>
  decode(new Int16Array(await fetchBuffer(lines.file), 0, lines.segments * 6), lines);

export const linesOf = (segments: Float32Array): LineSegmentsGeometry =>
  new LineSegmentsGeometry().setPositions(segments);

export const loadLines = async (lines: LandingLines): Promise<LineSegmentsGeometry> =>
  linesOf(await loadSegments(lines));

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

/** Where a shader of three.js is changed, so that a new version of it cannot drop the change without a word. */
const patch = (shader: string, from: string, to: string): string => {
  if (!shader.includes(from)) throw new Error(`The line shader has no "${from}"`);
  return shader.replace(from, to);
};
const FRAGMENT_END = 'gl_FragColor = vec4( diffuseColor.rgb, alpha );';

/**
 * A hologram that is round about its own Y axis: lines on the side away from the viewer get dimmer, down to `back`, so
 * one sees which way it turns.
 */
export const dimBehind = ({ material }: LineSegments2) => {
  const back = { value: 1 };
  material.uniforms.back = back;
  material.vertexShader = patch(
    patch(material.vertexShader, 'void main() {', 'uniform float back;\nvarying float front;\nvoid main() {'),
    'vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );',
    `vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
      vec3 middle = 0.5 * ( instanceStart + instanceEnd );
      float away = length( middle.xz );
      vec3 outside = normalize( mat3( modelViewMatrix ) * vec3( middle.x, 0.0, middle.z + 1e-5 ) );
      float facing = dot( outside, normalize( - ( modelViewMatrix * vec4( middle, 1.0 ) ).xyz ) );
      front = mix( 1.0, mix( back, 1.0, smoothstep( -0.22, 0.2, facing ) ), smoothstep( 0.004, 0.02, away ) );`,
  );
  material.fragmentShader = patch(
    patch(material.fragmentShader, 'void main() {', 'varying float front;\nvoid main() {'),
    FRAGMENT_END,
    'gl_FragColor = vec4( diffuseColor.rgb, alpha * front );',
  );
  return back;
};

type StreakPoint = readonly [number, number, number];

/** Lines that are placed anew in every frame, each with a light of its own from 0 to 1 at both ends. */
export const createStreaks = (count: number, { width, color }: { width: number; color: number }) => {
  const places = new Float32Array(count * 6);
  const lights = new Float32Array(count * 6);
  const geometry = new LineSegmentsGeometry().setPositions(places).setColors(lights);
  const lines = makeLines(geometry, { width, opacity: 1 });
  lines.material.color.set(color);
  lines.material.vertexColors = true;
  // The color of a point is its light: it becomes transparency
  lines.material.fragmentShader = patch(
    lines.material.fragmentShader,
    FRAGMENT_END,
    'gl_FragColor = vec4( diffuse, alpha * vColor.r );',
  );
  return {
    lines,
    set: (index: number, from: StreakPoint, to: StreakPoint, lightFrom: number, lightTo: number) => {
      places.set(from, index * 6);
      places.set(to, index * 6 + 3);
      lights.fill(lightFrom, index * 6, index * 6 + 3);
      lights.fill(lightTo, index * 6 + 3, index * 6 + 6);
    },
    /** Sends the new places to the graphics card. */
    update: () => {
      for (const name of ['instanceStart', 'instanceColorStart']) {
        (geometry.getAttribute(name) as InterleavedBufferAttribute).data.needsUpdate = true;
      }
    },
  };
};
