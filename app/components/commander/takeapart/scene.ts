/**
 * Draws a pose with three.js. Holds no clock and no state of its own: `apply(pose)` and `render()` are all it does.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  type BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  LessEqualDepth,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { type Box, partById, PARTS, SCENE, type ScenePart, type SceneUnit, unitById, UNITS, type Vec3 } from './model';
import { cameraAxes, isHidden, PARAMS, partOffset, type Pose, unitOffset } from './pose';
import { type Quality, QUALITY_STEPS } from './quality';

/** Orbit tokens, the same values as `tokens.css` in moonbase-core. WebGL cannot read CSS variables by itself. */
interface Palette {
  surface: string;
  line: string;
  accent: string;
}

/** What the visitor adds to the camera of the pose. */
export interface Orbit {
  azimuth: number;
  elevation: number;
  /** Factor on the distance, 1 is none. */
  zoom: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

const METRE = 0.001;
const MIN_ELEVATION = 4;
const MAX_ELEVATION = 89;

/** Parts nobody sees while the enclosure is closed. Skipped then: about half of the draw calls. */
const INSIDE =
  /\/(inserts-(?!wedge)|screws-(boards|standoff|bracket|bar|antenna|clamp|plate|sk|collar|fader|pogo)|standoffs|nuts-|washers|battery|nfc-(clamp|ferrite)|board-(nfc|keys|key-side|lightbar|encoders-|deck|panel|ring)|speaker|key-plate|key-brackets|mic-gaskets|fader-(pads|straps)|latch-spring|light-sensor-(rod|seal|sleeve))/;

/** Printed enclosures get a thin outline: they are black on a black page. */
const OUTLINED = /\/(lid|floor|end-cap)$/;

/** Too small to throw a shadow worth a draw call. */
const SMALL = 9;

const toWorld = ([x, y, z]: Vec3, into: Vector3) => into.set(x * METRE, z * METRE, -y * METRE);

interface PartNode {
  part: ScenePart;
  unit: SceneUnit;
  node: Object3D;
  rest: Vector3;
  inside: boolean;
}

interface Glow {
  material: MeshStandardMaterial;
  intensity: number;
}

function radialTexture(stops: readonly (readonly [number, string])[]): CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');

  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);

  for (const [at, color] of stops) {
    gradient.addColorStop(at, color);
  }
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  return new CanvasTexture(canvas);
}

/** A dark studio: two long soft boxes above, a cool one behind, and nothing else. */
function studio(): Scene {
  const room = new Scene();
  const box = (color: number, strength: number, size: Vec3, at: Vec3) => {
    const mesh = new Mesh(
      new PlaneGeometry(size[0], size[1]),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: 2 }),
    );

    mesh.position.set(at[0], at[1], at[2]);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };

  room.background = new Color(0x0b0b0d);
  box(0xffffff, 9, [5, 1.4, 0], [-2.5, 4.5, 1.5]);
  box(0xfff1e2, 5, [4, 1.2, 0], [4.5, 3, -1]);
  box(0xdfe8ff, 6, [8, 1, 0], [0, 2.2, -5]);
  box(0xffffff, 1.6, [6, 2, 0], [0, 1.5, 6]);

  return room;
}

export class TakeApartScene {
  readonly renderer: WebGLRenderer;

  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(PARAMS.fov, 1, 0.05, 12);
  private readonly key = new DirectionalLight(0xffffff, 2.1);
  private readonly parts: PartNode[] = [];
  private readonly units = new Map<string, { node: Object3D; rest: Vector3 }>();
  private readonly glows: Glow[] = [];
  private readonly halos: Mesh[] = [];
  private readonly lines: LineSegments[] = [];
  private readonly highlights = new Map<string, LineSegments[]>();
  private readonly lineMaterial: LineBasicMaterial;
  private readonly accentMaterial: LineBasicMaterial;
  private readonly accent: Color;
  private floor: Mesh | null = null;
  private quality: Quality = QUALITY_STEPS[0]!;
  private pose: Pose | null = null;
  private orbit: Orbit = { azimuth: 0, elevation: 0, zoom: 1 };
  private width = 1;
  private height = 1;
  private shadowKey = '';

  constructor(canvas: HTMLCanvasElement, palette: Palette, options: { keepBuffer?: boolean } = {}) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: options.keepBuffer ?? false,
    });
    this.accent = new Color(palette.accent);
    this.lineMaterial = new LineBasicMaterial({ color: new Color(palette.line).multiplyScalar(2.2) });
    this.accentMaterial = new LineBasicMaterial({ color: this.accent, depthFunc: LessEqualDepth });

    const { renderer, scene } = this;

    renderer.setClearColor(new Color(palette.surface));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;

    const pmrem = new PMREMGenerator(renderer);
    const room = studio();

    scene.environment = pmrem.fromScene(room, 0.03).texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    this.addLights();
    this.addFloor();
  }

  private addLights() {
    const { key, scene } = this;

    key.castShadow = true;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.0012;
    key.shadow.radius = 5;
    scene.add(key, key.target);

    // Two edge lights from behind: they draw the upper edges of the black enclosures
    const left = new DirectionalLight(0xdfe8ff, 1.1);
    const right = new DirectionalLight(0xfff1e2, 0.7);

    left.position.set(-2, 1.1, -3);
    right.position.set(3, 0.9, -2);
    scene.add(left, right, new AmbientLight(0xffffff, 0.12));
  }

  /** A pool of light that fades into the page, so the desk has no edge. */
  private addFloor() {
    const floor = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshStandardMaterial({
        color: 0x1d1c1e,
        roughness: 0.85,
        envMapIntensity: 0.25,
        transparent: true,
        alphaMap: radialTexture([
          [0, '#ffffff'],
          [0.35, '#b0b0b0'],
          [0.7, '#2a2a2a'],
          [1, '#000000'],
        ]),
      }),
    );

    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.floor = floor;
    this.scene.add(floor);
  }

  async load(url: string): Promise<void> {
    const loader = new GLTFLoader();

    loader.setMeshoptDecoder(MeshoptDecoder);
    const { scene: model } = await loader.loadAsync(url);
    const nodes = new Map<string, Object3D>();

    // GLTFLoader drops "/" from names, so the parts are found by the id in their extras
    model.traverse((node) => {
      const { id } = node.userData as { id?: string };

      if (id) {
        nodes.set(id, node);
      }
    });

    for (const unit of UNITS) {
      const node = nodes.get(unit.id);

      if (!node) {
        throw new Error(`The GLB has no module ${unit.id}`);
      }
      this.units.set(unit.id, { node, rest: node.position.clone() });
    }
    for (const part of PARTS) {
      const node = nodes.get(part.id);

      if (!node) {
        throw new Error(`The GLB has no part ${part.id}`);
      }
      this.addPart(part, node);
    }

    this.dress(model);
    this.scene.add(model);
  }

  private addPart(part: ScenePart, node: Object3D) {
    const size = Math.max(...[0, 1].map((axis) => part.box[1][axis]! - part.box[0][axis]!));
    const casts = size > SMALL && !/inserts-|screws-|nuts-|washers|feet/.test(part.id);

    node.traverse((child) => {
      if ((child as Mesh).isMesh) {
        child.castShadow = casts;
        child.receiveShadow = true;
      }
    });
    this.parts.push({
      part,
      unit: unitById(part.module),
      node,
      rest: node.position.clone(),
      inside: INSIDE.test(part.id),
    });
    if (OUTLINED.test(part.id)) {
      this.lines.push(...this.addOutline(node, this.lineMaterial));
    }
  }

  private addOutline(node: Object3D, material: LineBasicMaterial): LineSegments[] {
    const meshes: Mesh[] = [];

    node.traverse((child) => {
      if ((child as Mesh).isMesh) {
        meshes.push(child as Mesh);
      }
    });
    return meshes.map((mesh) => {
      const lines = new LineSegments(edgesOf(mesh.geometry), material);

      mesh.add(lines);
      return lines;
    });
  }

  /** Prepares the accent outline of a part that a label points at. */
  prepareHighlight(partId: string) {
    const found = this.parts.find(({ part }) => part.id === partId);

    if (found && !this.highlights.has(partId)) {
      const lines = this.addOutline(found.node, this.accentMaterial);

      for (const line of lines) {
        line.visible = false;
        // Over the thin outline that lies on the same edges
        line.renderOrder = 1;
      }
      this.highlights.set(partId, lines);
    }
  }

  /** Looks that the CAD export cannot know: LEDs that switch, halos of light around the rings. */
  private dress(model: Object3D) {
    const materials = new Set<Material>();

    model.traverse((node) => {
      const { material } = node as Mesh;

      for (const item of Array.isArray(material) ? material : [material]) {
        if (item) {
          materials.add(item);
        }
      }
    });
    const switched = new Set([...SCENE.materials.leds, ...SCENE.materials.screens]);

    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    for (const material of materials) {
      if (!(material instanceof MeshStandardMaterial)) {
        continue;
      }
      if (material.map) {
        material.map.anisotropy = anisotropy;
        material.envMap = this.scene.environment;
        material.envMapIntensity = 0.35;
      }
      // The soft boxes would cover the picture on the glass
      if (/^(screen-|cover-glass)/.test(material.name)) {
        material.envMap = this.scene.environment;
        material.envMapIntensity = 0.06;
      }
      // Flush with the lid around it
      if (material.name === 'petg-white') {
        material.polygonOffset = true;
        material.polygonOffsetFactor = -2;
        material.polygonOffsetUnits = -2;
      }
      if (switched.has(material.name)) {
        this.glows.push({ material, intensity: material.emissiveIntensity });
      }
    }

    const halo = new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: this.accent.clone().multiplyScalar(0.32),
      depthWrite: false,
      map: radialTexture([
        [0, '#000000'],
        [0.5, '#3a3a3a'],
        [0.62, '#8a8a8a'],
        [0.75, '#2c2c2c'],
        [1, '#000000'],
      ]),
      transparent: true,
    });
    const disc = new CircleGeometry(24, 48);

    for (const { part, node } of this.parts) {
      if (!/\/ring-diffuser-/.test(part.id)) {
        continue;
      }
      const { box } = part;
      const mesh = new Mesh(disc, halo);

      mesh.position.set((box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2, box[1][2] + 0.15);
      node.add(mesh);
      this.halos.push(mesh);
    }
  }

  /** Compiles every shader and uploads every texture, so the first frames do not stutter. */
  async warm(pause: () => Promise<void>): Promise<void> {
    const { renderer, scene, camera } = this;

    await renderer.compileAsync(scene, camera);
    const textures = new Set<CanvasTexture>();

    scene.traverse((node) => {
      const material = (node as Mesh).material as MeshStandardMaterial | undefined;

      for (const map of [material?.map, material?.emissiveMap, material?.alphaMap]) {
        if (map) {
          textures.add(map as CanvasTexture);
        }
      }
    });
    let count = 0;

    for (const texture of textures) {
      renderer.initTexture(texture);
      count += 1;
      if (count % 4 === 0) {
        await pause();
      }
    }
  }

  setQuality(quality: Quality) {
    this.quality = quality;
    const { key, renderer } = this;

    key.castShadow = quality.shadow > 0;
    if (quality.shadow > 0 && key.shadow.mapSize.x !== quality.shadow) {
      key.shadow.mapSize.set(quality.shadow, quality.shadow);
      key.shadow.map?.dispose();
      key.shadow.map = null;
    }
    for (const lines of this.lines) {
      lines.visible = quality.outlines;
    }
    this.shadowKey = '';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatio));
    renderer.setSize(this.width, this.height, false);
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  /** Poses every part, the lights and the camera. */
  apply(pose: Pose, orbit: Orbit, active: string | null) {
    this.pose = pose;
    this.orbit = orbit;

    for (const unit of UNITS) {
      const { node, rest } = this.units.get(unit.id)!;
      const [x, y, z] = unitOffset(unit, pose);

      node.position.set(rest.x + x, rest.y + y, rest.z + z);
      node.visible = !isHidden(pose.units[unit.id]!);
    }
    for (const { part, unit, node, rest, inside } of this.parts) {
      const [x, y, z] = partOffset(part, unit, pose);

      node.position.set(rest.x + x, rest.y + y, rest.z + z);
      node.visible = !inside || pose.units[unit.id]!.explode > 0.001 || (!unit.bay && pose.row > 0.001);
    }
    for (const [id, lines] of this.highlights) {
      for (const line of lines) {
        line.visible = id === active;
      }
    }
    for (const { material, intensity } of this.glows) {
      material.emissiveIntensity = intensity * pose.light;
    }
    // The halo is light on the lid, so it goes out when the lid leaves
    const open = Math.max(pose.row, ...Object.values(pose.units).map(({ explode }) => explode));
    const halo = pose.light * (1 - Math.min(1, open * 5));

    for (const mesh of this.halos) {
      mesh.visible = halo > 0.01 && this.quality.halos;
      (mesh.material as MeshBasicMaterial).opacity = halo;
    }
    this.placeCamera();
    this.placeLight();
  }

  private placeCamera() {
    const { camera } = this.pose!;
    const { azimuth, elevation, zoom } = this.orbit;
    const tilt = Math.min(MAX_ELEVATION, Math.max(MIN_ELEVATION, camera.elevation + elevation));
    const { up, back } = cameraAxes(camera.azimuth + azimuth, tilt);
    const distance = camera.distance * zoom;
    const { target } = camera;

    toWorld(
      [target[0] + back[0] * distance, target[1] + back[1] * distance, target[2] + back[2] * distance],
      this.camera.position,
    );
    toWorld(up, this.camera.up).normalize();
    this.camera.lookAt(toWorld(target, new Vector3()));
    this.camera.updateMatrixWorld();
  }

  private placeLight() {
    const { camera } = this.pose!;
    const { key } = this;
    const reach = camera.radius * METRE * 1.15;
    const target = toWorld(camera.target, key.target.position);

    key.position.set(target.x - 0.9, target.y + 2.2, target.z + 0.9);
    key.target.updateMatrixWorld();

    const { camera: view } = key.shadow;

    view.left = -reach;
    view.right = reach;
    view.top = reach;
    view.bottom = -reach;
    view.near = 0.4;
    view.far = 5;
    view.updateProjectionMatrix();

    this.floor!.position.set(target.x, 0, target.z);
    this.floor!.scale.setScalar(camera.radius * METRE * 7);
  }

  render() {
    const { pose, renderer } = this;

    if (!pose) {
      return;
    }
    // The light does not follow the visitor's orbit: the shadow changes only with the pose
    const key = JSON.stringify([pose.row, pose.joint, pose.units, pose.camera.target, pose.camera.radius]);

    if (key !== this.shadowKey) {
      this.shadowKey = key;
      renderer.shadowMap.needsUpdate = this.quality.shadow > 0;
    }
    renderer.render(this.scene, this.camera);
  }

  /** Where a point on the box of a part lands on the canvas, in CSS pixels. */
  project(partId: string, at: Vec3): ScreenPoint {
    const part = partById(partId);
    const unit = unitById(part.module);
    const move = unitOffset(unit, this.pose!);
    const lift = partOffset(part, unit, this.pose!);
    const [min, max]: Box = part.box;
    const point = [0, 1, 2].map(
      (axis) => unit.origin[axis]! + move[axis]! + lift[axis]! + min[axis]! + (max[axis]! - min[axis]!) * at[axis]!,
    ) as unknown as Vec3;
    const shown = toWorld(point, new Vector3()).project(this.camera);

    return { x: ((shown.x + 1) / 2) * this.width, y: ((1 - shown.y) / 2) * this.height };
  }

  /** Waits for the GPU: a render call alone returns before the picture is drawn. */
  finish() {
    const context = this.renderer.getContext();
    const pixel = new Uint8Array(4);

    context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, pixel);
  }

  dispose() {
    this.scene.traverse((node) => {
      const { geometry, material } = node as Mesh;

      geometry?.dispose();
      for (const item of Array.isArray(material) ? material : [material]) {
        item?.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}

const edges = new WeakMap<BufferGeometry, EdgesGeometry>();

/** Both channel strips share their meshes, so each outline is worked out once. */
function edgesOf(geometry: BufferGeometry): EdgesGeometry {
  let known = edges.get(geometry);

  if (!known) {
    known = new EdgesGeometry(geometry, 35);
    edges.set(geometry, known);
  }
  return known;
}
