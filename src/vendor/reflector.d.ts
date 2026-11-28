import type { BufferGeometry, Mesh, PerspectiveCamera } from "three/src/Three.js";

export class Reflector extends Mesh {
  constructor(geometry: BufferGeometry, options?: { color?: number; textureWidth?: number; textureHeight?: number; clipBias?: number; multisample?: number });
  camera: PerspectiveCamera;
  getRenderTarget(): unknown;
  dispose(): void;
}
