/**
 * See-through cells near the camera (teacher's feedback after Oyun Aşaması 6, see game/fade.ts).
 * Every cell kind is drawn by two instanced meshes: the far cells, solid as before, and the few cells
 * close to the camera, see-through. The near ones are drawn far to near, so the cells behind them
 * show through; their opacity is a per-cell value (instanceFade) read by a small shader addition.
 */

import { Camera, Color, DynamicDrawUsage, Vector3, InstancedBufferAttribute, Matrix4, MeshStandardMaterial, type BufferGeometry, type InstancedMesh, type MeshStandardMaterialParameters } from 'three';
import { cellOpacity } from '../game/fade';

/** A see-through copy of a cell material: each cell's opacity comes from instanceFade. */
export function fadeMaterial(params: MeshStandardMaterialParameters): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ ...params, transparent: true, depthWrite: false });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute float instanceFade;\nvarying float vFade;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFade = instanceFade;');
    shader.fragmentShader = 'varying float vFade;\n' + shader.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n  diffuseColor.a *= vFade;');
  };
  mat.customProgramCacheKey = () => 'cell-fade';
  return mat;
}

/** The geometry of the near mesh: the cell's shape with a per-cell opacity. */
export function fadeGeometry(geometry: BufferGeometry, count: number): BufferGeometry {
  const g = geometry.clone();
  const fade = new InstancedBufferAttribute(new Float32Array(Math.max(1, count)).fill(1), 1);
  fade.setUsage(DynamicDrawUsage);
  g.setAttribute('instanceFade', fade);
  return g;
}

/** Depth of a point in front of the camera (along the way it looks); `look` = camera.getWorldDirection(). */
export function depthOf(p: Vector3, camera: Camera, look: Vector3): number {
  return (p.x - camera.position.x) * look.x + (p.y - camera.position.y) * look.y + (p.z - camera.position.z) * look.z;
}

/** Sorts the cells of one frame into the solid mesh and the see-through mesh. */
export class FadeSplit {
  private readonly mats: Float32Array;
  private readonly cols: Float32Array;
  private readonly dist: Float32Array;
  private readonly op: Float32Array;
  private readonly order: number[] = [];
  private readonly c = new Color();
  private near = 0;
  private solid = 0;

  constructor(count: number) {
    this.mats = new Float32Array(count * 16);
    this.cols = new Float32Array(count * 3);
    this.dist = new Float32Array(count);
    this.op = new Float32Array(count);
  }

  begin(): void {
    this.near = 0;
    this.solid = 0;
  }

  /**
   * One cell: its matrix, its colour (null = the material's colour) and its depth in front of the camera;
   * `least` = the lowest opacity it may get (the cell the mission marks stays easy to see).
   */
  add(solid: InstancedMesh, m: Matrix4, colour: Color | null, d: number, least = 0): void {
    const o = Math.max(least, cellOpacity(d));
    if (o >= 1) {
      solid.setMatrixAt(this.solid, m);
      if (colour && solid.instanceColor) solid.setColorAt(this.solid, colour);
      this.solid++;
      return;
    }
    const k = this.near++;
    m.toArray(this.mats, k * 16);
    if (colour) colour.toArray(this.cols, k * 3);
    this.dist[k] = d;
    this.op[k] = o;
  }

  /** Writes the near cells far to near and sets how many cells each mesh draws. */
  end(solid: InstancedMesh, see: InstancedMesh | null): void {
    solid.count = this.solid;
    solid.instanceMatrix.needsUpdate = true;
    if (solid.instanceColor) solid.instanceColor.needsUpdate = true;
    if (!see) return;
    const order = this.order;
    order.length = this.near;
    for (let k = 0; k < this.near; k++) order[k] = k;
    order.sort((a, b) => this.dist[b] - this.dist[a]);
    const fade = see.geometry.getAttribute('instanceFade') as InstancedBufferAttribute | undefined;
    const matrices = see.instanceMatrix.array as Float32Array;
    for (let j = 0; j < order.length; j++) {
      const k = order[j];
      matrices.set(this.mats.subarray(k * 16, k * 16 + 16), j * 16);
      if (see.instanceColor) see.setColorAt(j, this.c.fromArray(this.cols, k * 3));
      if (fade) fade.setX(j, this.op[k]);
    }
    see.count = this.near;
    see.instanceMatrix.needsUpdate = true;
    if (see.instanceColor) see.instanceColor.needsUpdate = true;
    if (fade) fade.needsUpdate = true;
  }

  /** How many cells are see-through in this frame. */
  get nearCount(): number {
    return this.near;
  }
}
