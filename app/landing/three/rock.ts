/* An asteroid without a file: a ball cut by planes, dented by craters and roughened, with fine grain in the shader. */
import { type BufferGeometry, Color, IcosahedronGeometry, MathUtils, Mesh, ShaderMaterial, Vector3 } from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

type RockShape = { seed: number; /** Triangles along an edge of the ball it is made of. */ detail: number };

/** From the upper left and a little from the front, as in every picture of the page. */
const SUN = new Vector3(-0.42, 0.82, 0.38).normalize();

const randomOf = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

const shapeRock = ({ seed, detail }: RockShape): BufferGeometry => {
  const random = randomOf(seed);
  const noise = new SimplexNoise({ random });
  const direction = () => new Vector3().setFromSphericalCoords(Math.acos(2 * random() - 1), random() * Math.PI * 2, 1);
  const cuts = Array.from({ length: 7 }, () => ({ normal: direction(), at: 0.84 + random() * 0.14 }));
  const craters = Array.from({ length: 22 }, () => ({ center: direction(), size: 0.14 + 0.42 * random() ** 2 }));
  const stretch = new Vector3(1.18, 0.8, 0.92);

  const ball = new IcosahedronGeometry(1, detail);
  ball.deleteAttribute('normal');
  ball.deleteAttribute('uv');
  const geometry = mergeVertices(ball, 1e-5);
  ball.dispose();

  const positions = geometry.getAttribute('position');
  const point = new Vector3();
  for (let index = 0; index < positions.count; index += 1) {
    point.fromBufferAttribute(positions, index).normalize();
    const { x, y, z } = point;
    const octave = (scale: number) => noise.noise3d(x * scale + seed, y * scale, z * scale);
    let radius = 1 + 0.2 * octave(1.1);
    // Flat broken faces with worn edges
    for (const { normal, at } of cuts) {
      const reach = radius * normal.dot(point);
      if (reach > at - 0.12) radius *= MathUtils.lerp(1, at / reach, MathUtils.smoothstep(reach, at - 0.12, at + 0.12));
    }
    for (const { center, size } of craters) {
      const away = center.distanceTo(point) / size;
      if (away > 1.5) continue;
      const bowl = -(1 - Math.min(away, 1) ** 2) * 0.3;
      const rim = 0.07 * Math.exp(-(((away - 1.02) / 0.2) ** 2));
      radius += (bowl + rim) * size;
    }
    radius += 0.07 * octave(2.6) + 0.026 * octave(5.3) + 0.015 * octave(11) + 0.008 * octave(23);
    point.multiplyScalar(radius).multiply(stretch);
    positions.setXYZ(index, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
};

const NOISE = `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(cell), hash(cell + vec3(1, 0, 0)), f.x), mix(hash(cell + vec3(0, 1, 0)), hash(cell + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(cell + vec3(0, 0, 1)), hash(cell + vec3(1, 0, 1)), f.x), mix(hash(cell + vec3(0, 1, 1)), hash(cell + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float grain(vec3 p) {
    return noise(p * 9.0) * 0.5 + noise(p * 21.0 + 3.0) * 0.28 + noise(p * 47.0 + 7.0) * 0.15;
  }`;

const makeStone = () =>
  new ShaderMaterial({
    uniforms: {
      sun: { value: SUN },
      sunColor: { value: new Color(0xfff8f0).multiplyScalar(3) },
      rimColor: { value: new Color(0x22ff86) },
      stone: { value: new Color(0x696764) },
    },
    vertexShader: `
      varying vec3 at;
      varying vec3 side;
      varying vec3 eye;
      varying mat3 turn;
      void main() {
        at = position;
        side = normal;
        turn = mat3(modelMatrix);
        vec4 world = modelMatrix * vec4(position, 1.0);
        eye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 sun;
      uniform vec3 sunColor;
      uniform vec3 rimColor;
      uniform vec3 stone;
      varying vec3 at;
      varying vec3 side;
      varying vec3 eye;
      varying mat3 turn;
      ${NOISE}
      void main() {
        const float STEP = 0.012;
        float here = grain(at);
        vec3 slope = vec3(
          grain(at + vec3(STEP, 0, 0)) - here,
          grain(at + vec3(0, STEP, 0)) - here,
          grain(at + vec3(0, 0, STEP)) - here) / STEP;
        vec3 normal = normalize(side);
        normal = normalize(normal - 0.085 * (slope - normal * dot(slope, normal)));
        normal = normalize(turn * normal);
        // The grain catches no light where the stone itself lies in the shadow
        float open = smoothstep(-0.06, 0.22, dot(normalize(turn * side), sun));
        vec3 view = normalize(eye);
        float lit = max(dot(normal, sun), 0.0) * open;
        float rim = pow(1.0 - max(dot(normal, view), 0.0), 4.0) * max(dot(normal, normalize(vec3(0.8, -0.5, 0.1))), 0.0);
        vec3 color = stone * (0.62 + 0.75 * here) * (0.85 + 0.3 * noise(at * 2.3));
        vec3 light = sunColor * lit + vec3(0.035, 0.04, 0.045);
        gl_FragColor = vec4(color * light * 0.9 + rimColor * rim * 0.02, 1.0);
        #include <colorspace_fragment>
      }`,
  });

export const createRock = (shape: RockShape) => new Mesh(shapeRock(shape), makeStone());
