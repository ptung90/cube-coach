import type { TwistyPlayer } from "cubing/twisty";
import type { KPattern } from "cubing/kpuzzle";
import { BoxGeometry, Mesh, MeshBasicMaterial, Raycaster, Vector2, type Object3D } from "three/src/Three.js";
import type { CubeKind } from "./kind";
import type { PieceRef } from "./pieces";

export type SlotHit = { orbit: "EDGES" | "CORNERS"; slot: number };
type Vec = [number, number, number];

// Slot order of the kpuzzle model, in the library's frame (U = +y, F = +z, R = +x).
const EDGE_SLOTS: Vec[] = [
  [0, 1, 1], [1, 1, 0], [0, 1, -1], [-1, 1, 0], // UF UR UB UL
  [0, -1, 1], [1, -1, 0], [0, -1, -1], [-1, -1, 0], // DF DR DB DL
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], // FR FL BR BL
];
const CORNER_SLOTS: Vec[] = [
  [1, 1, 1], [1, 1, -1], [-1, 1, -1], [-1, 1, 1], // UFR URB UBL ULF
  [1, -1, 1], [-1, -1, 1], [-1, -1, -1], [1, -1, -1], // DRF DFL DLB DBR
];

/** The 3×3's centres and core: a ray that reaches them stops there (centres cannot be marked). */
const BLOCKERS: Vec[] = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 0, 0]];

/** Slot centres in slot steps: −1/0/+1 on the 3×3, ±0.5 on the 2×2 (corners only). */
export function slotCentres(cube: CubeKind): (SlotHit & { pos: Vec })[] {
  if (cube === "2x2") return CORNER_SLOTS.map((p, slot) => ({ orbit: "CORNERS", slot, pos: p.map((v) => v / 2) as Vec }));
  return [
    ...EDGE_SLOTS.map((pos, slot) => ({ orbit: "EDGES" as const, slot, pos })),
    ...CORNER_SLOTS.map((pos, slot) => ({ orbit: "CORNERS" as const, slot, pos })),
  ];
}

/** A tap, not a drag that rotates the view. */
export const isTap = (down: { x: number; y: number }, up: { x: number; y: number }) =>
  Math.hypot(up.x - down.x, up.y - down.y) < 8;

/** The piece that sits in a slot of the pattern. */
export const pieceAtSlot = (p: KPattern, hit: SlotHit): PieceRef => ({ orbit: hit.orbit, index: p.patternData[hit.orbit].pieces[hit.slot] });

/**
 * One slot step in the puzzle object's own units, measured in the browser: cubing.js draws the 3×3
 * (Cube3D) with cubies one unit apart; the 2×2 (PG3D) reaches 0.555 from its centre, so 0.555 apart.
 */
const STEP: Record<CubeKind, number> = { "3x3": 1, "2x2": 0.555 };
/** Layer no camera renders: the boxes are only hit by the picker's rays. */
const PICK_LAYER = 2;

/** Invisible boxes on every slot; a tap on the cube reports the slot under the finger. Returns a remover. */
export async function attachPicker(player: TwistyPlayer, cube: CubeKind, onSlot: (hit: SlotHit) => void): Promise<() => void> {
  const puzzle = (await player.experimentalCurrentThreeJSPuzzleObject()) as Object3D;
  // The 3D view may not have its vantage yet (see mirrors.ts): wait for it.
  let vantage = [...(await player.experimentalCurrentVantages())][0];
  while (!vantage) {
    await new Promise((r) => setTimeout(r, 50));
    vantage = [...(await player.experimentalCurrentVantages())][0];
  }
  const camera = await vantage.camera();
  const step = STEP[cube];
  const geometry = new BoxGeometry(step, step, step);
  const material = new MeshBasicMaterial();
  const makeBox = (pos: Vec, hit: SlotHit | null) => {
    const box = new Mesh(geometry, material);
    box.position.set(pos[0] * step, pos[1] * step, pos[2] * step);
    box.layers.set(PICK_LAYER);
    box.userData.hit = hit;
    return box;
  };
  const boxes = [
    ...slotCentres(cube).map((s) => makeBox(s.pos, { orbit: s.orbit, slot: s.slot })),
    ...(cube === "3x3" ? BLOCKERS.map((pos) => makeBox(pos, null)) : []),
  ];
  puzzle.add(...boxes);

  const ray = new Raycaster();
  ray.layers.set(PICK_LAYER);
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => {
    down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
  };
  const onUp = (e: PointerEvent) => {
    const start = down;
    down = null;
    if (!start || !e.isPrimary || !isTap(start, { x: e.clientX, y: e.clientY })) return;
    const r = player.getBoundingClientRect();
    const ndc = new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    puzzle.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(boxes, false)[0];
    const slot = hit?.object.userData.hit as SlotHit | null | undefined;
    if (slot) onSlot(slot);
  };
  player.addEventListener("pointerdown", onDown);
  player.addEventListener("pointerup", onUp);
  return () => {
    player.removeEventListener("pointerdown", onDown);
    player.removeEventListener("pointerup", onUp);
    puzzle.remove(...boxes);
    geometry.dispose();
    material.dispose();
  };
}
