import type { TwistyPlayer } from "cubing/twisty";
import { Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D } from "three/src/Three.js";
import { Reflector } from "../vendor/reflector.js";
import { cubeScale, type CubeKind } from "./kind";

/** Mirrors live on this layer: the main camera sees them, the mirrors' own cameras do not. */
const MIRROR_LAYER = 1;
/** The 3×3 is about 1 unit wide, centred on the origin; other cubes scale by cubeScale. */
const GAP = 1.05; // distance from the centre to each mirror
const SIZE = 1.7; // mirror width and height

type Vantage = Awaited<ReturnType<TwistyPlayer["experimentalCurrentVantages"]>> extends Iterable<infer V> ? V : never;

async function firstVantage(player: TwistyPlayer): Promise<Vantage> {
  await player.experimentalCurrentThreeJSPuzzleObject(); // resolves once the 3D view exists
  for (;;) {
    const v = [...(await player.experimentalCurrentVantages())][0];
    if (v?.scene) return v;
    await new Promise((r) => setTimeout(r, 50));
  }
}

/** One framed mirror facing the cube. */
function mirror(size: number, place: (o: Object3D) => void): Object3D[] {
  const glass = new Reflector(new PlaneGeometry(size, size), { color: 0xc9d3da, textureWidth: 1024, textureHeight: 1024 });
  const frame = new Mesh(new PlaneGeometry(size + 0.08, size + 0.08), new MeshBasicMaterial({ color: 0x9aa7b0 }));
  place(glass);
  place(frame);
  frame.translateZ(-0.005); // just behind the glass
  for (const o of [glass, frame]) o.layers.set(MIRROR_LAYER);
  return [glass, frame];
}

/**
 * Adds real mirrors behind, left of and below the cube inside the player's own 3D scene,
 * so the three hidden faces can be seen. Returns a function that removes them.
 */
export async function addMirrors(player: TwistyPlayer, cube: CubeKind = "3x3"): Promise<() => void> {
  const k = cubeScale(cube);
  const gap = GAP * k;
  const size = SIZE * k;
  const vantage = await firstVantage(player);
  const scene = await vantage.scene!.scene();
  (await vantage.camera()).layers.enable(MIRROR_LAYER);
  const parts = [
    ...mirror(size, (o) => o.position.set(0, 0, -gap)), // behind: back face
    ...mirror(size, (o) => {
      o.position.set(-gap, 0, 0); // left: left face
      o.rotation.y = Math.PI / 2;
    }),
    ...mirror(size, (o) => {
      o.position.set(0, -gap, 0); // below: bottom face
      o.rotation.x = -Math.PI / 2;
    }),
  ];
  scene.add(...parts);
  vantage.scheduleRender();
  return () => {
    scene.remove(...parts);
    for (const p of parts) {
      if (p instanceof Reflector) p.dispose();
      else if (p instanceof Mesh) {
        p.geometry.dispose();
        (p.material as MeshBasicMaterial).dispose();
      }
    }
    vantage.scheduleRender();
  };
}
