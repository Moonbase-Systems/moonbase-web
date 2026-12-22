/* The shapes of a glitch as a stencil: where they are, one picture gives way to another. */
import {
  BufferAttribute,
  BufferGeometry,
  EqualStencilFunc,
  type Material,
  Mesh,
  NotEqualStencilFunc,
  ReplaceStencilOp,
  ShaderMaterial,
} from 'three';

import type { GlitchShape } from '../motion/glitch';

const INSIDE = 1;

export const createGlitchMask = () => {
  const material = new ShaderMaterial({
    // The shapes are in the coordinates of the screen, so no camera is involved
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }',
    colorWrite: false,
    depthTest: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: INSIDE,
    stencilZPass: ReplaceStencilOp,
    side: 2,
  });
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  mesh.visible = false;

  return {
    mesh,
    set: (shapes: readonly GlitchShape[] | null) => {
      mesh.visible = shapes !== null && shapes.length > 0;
      if (!shapes || !mesh.visible) return;
      const points = shapes.flatMap((shape) =>
        shape.slice(2).flatMap((corner, index) => [shape[0], shape[index + 1], corner]),
      );
      const positions = points.flatMap((point) => (point ? [point[0] * 2 - 1, 1 - point[1] * 2, 0] : []));
      mesh.geometry.dispose();
      mesh.geometry = new BufferGeometry();
      mesh.geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    },
  };
};

const cut = (material: Material, func: typeof EqualStencilFunc | typeof NotEqualStencilFunc, value = INSIDE) => {
  material.stencilWrite = true;
  material.stencilWriteMask = 0;
  material.stencilRef = value;
  material.stencilFunc = func;
};

/** Draws a material only inside of the shapes, or only outside. */
export const showInside = (material: Material): void => cut(material, EqualStencilFunc);
export const showOutside = (material: Material): void => cut(material, NotEqualStencilFunc);
/** Draws a material only where a stencil of several values holds this one. */
export const showWhere = (material: Material, value: number): void => cut(material, EqualStencilFunc, value);
