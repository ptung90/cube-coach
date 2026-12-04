import { cube3x3x3 } from "cubing/puzzles";
import { slotCentres, isTap, pieceAtSlot } from "../src/cube/pick";
import { applyFromStart } from "../src/cube/pattern";

test("3×3 has 12 edge and 8 corner slots; UF edge at (0,1,1), UFR corner at (1,1,1), DBR at (1,-1,-1)", () => {
  const s = slotCentres("3x3");
  expect(s.filter((x) => x.orbit === "EDGES")).toHaveLength(12);
  expect(s.filter((x) => x.orbit === "CORNERS")).toHaveLength(8);
  const at = (orbit: string, slot: number) => s.find((x) => x.orbit === orbit && x.slot === slot)!.pos;
  expect(at("EDGES", 0)).toEqual([0, 1, 1]);
  expect(at("CORNERS", 0)).toEqual([1, 1, 1]);
  expect(at("CORNERS", 7)).toEqual([1, -1, -1]);
  expect(at("EDGES", 8)).toEqual([1, 0, 1]);
});

test("2×2 has 8 corner slots at ±0.5", () => {
  const s = slotCentres("2x2");
  expect(s).toHaveLength(8);
  expect(s.every((x) => x.orbit === "CORNERS" && x.pos.every((v) => Math.abs(v) === 0.5))).toBe(true);
});

test("isTap: 7 px is a tap, 8 px is a drag", () => {
  expect(isTap({ x: 10, y: 10 }, { x: 17, y: 10 })).toBe(true);
  expect(isTap({ x: 10, y: 10 }, { x: 10, y: 18 })).toBe(false);
});

test("pieceAtSlot: solved → slot i holds piece i; after R, the UFR slot holds the DRF piece (index 4)", async () => {
  const kp = await cube3x3x3.kpuzzle();
  expect(pieceAtSlot(kp.defaultPattern(), { orbit: "EDGES", slot: 5 })).toEqual({ orbit: "EDGES", index: 5 });
  expect(pieceAtSlot(kp.defaultPattern().applyAlg("R"), { orbit: "CORNERS", slot: 0 })).toEqual({ orbit: "CORNERS", index: 4 });
});

test("pieceAtSlot after slice and rotation moves (z2 M2 x) still names a real edge/corner", async () => {
  const p = await applyFromStart("M2 x");
  const edges = Array.from({ length: 12 }, (_, slot) => pieceAtSlot(p, { orbit: "EDGES", slot }).index);
  expect([...edges].sort((a, b) => a - b)).toEqual([...Array(12).keys()]);
  // held yellow up (z2) then x: the white-green edge (piece 0) is no longer in the DF slot
  expect(pieceAtSlot(await applyFromStart(""), { orbit: "EDGES", slot: 4 }).index).toBe(0);
});

import { Object3D, PerspectiveCamera, Vector3 } from "three/src/Three.js";
import { attachPicker, type SlotHit } from "../src/cube/pick";

/** A stand-in for the player: the 3×3 puzzle object (scaled 1/3) seen from the default view. */
function fakePlayer(vantagesReadyAfter = 0) {
  const puzzle = new Object3D();
  puzzle.scale.setScalar(1 / 3);
  const camera = new PerspectiveCamera(20, 1, 0.1, 100);
  const lat = (30 * Math.PI) / 180;
  const lon = (30 * Math.PI) / 180;
  camera.position.set(6 * Math.cos(lat) * Math.sin(lon), 6 * Math.sin(lat), 6 * Math.cos(lat) * Math.cos(lon));
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const listeners: Record<string, (e: unknown) => void> = {};
  let calls = 0;
  const player = {
    addEventListener: (t: string, f: (e: unknown) => void) => void (listeners[t] = f),
    removeEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }),
    experimentalCurrentThreeJSPuzzleObject: async () => puzzle,
    experimentalCurrentVantages: async () => (calls++ < vantagesReadyAfter ? [] : [{ camera: async () => camera }]),
  };
  /** Tap the point at puzzle-local `p`. */
  const tapAt = (p: [number, number, number]) => {
    puzzle.updateMatrixWorld();
    const v = puzzle.localToWorld(new Vector3(...p)).project(camera);
    const e = { clientX: ((v.x + 1) / 2) * 400, clientY: ((1 - v.y) / 2) * 400, isPrimary: true };
    listeners.pointerdown(e);
    listeners.pointerup(e);
  };
  return { player: player as unknown as Parameters<typeof attachPicker>[0], tapAt };
}

test("tapping a sticker reports its slot: top of the UF edge → EDGES 0", async () => {
  const { player, tapAt } = fakePlayer();
  const hits: SlotHit[] = [];
  await attachPicker(player, "3x3", (h) => hits.push(h));
  tapAt([0, 1.5, 1]);
  expect(hits).toEqual([{ orbit: "EDGES", slot: 0 }]);
});

test("tapping a centre marks nothing (not the piece behind it)", async () => {
  const { player, tapAt } = fakePlayer();
  const hits: SlotHit[] = [];
  await attachPicker(player, "3x3", (h) => hits.push(h));
  tapAt([0, 1.5, 0]);
  tapAt([0, 0, 1.5]);
  tapAt([1.5, 0, 0]);
  expect(hits).toEqual([]);
});

test("picking still works when the 3D view's camera is not ready at first", async () => {
  vi.useFakeTimers();
  const { player, tapAt } = fakePlayer(2);
  const hits: SlotHit[] = [];
  const attached = attachPicker(player, "3x3", (h) => hits.push(h));
  await vi.advanceTimersByTimeAsync(500);
  await attached;
  vi.useRealTimers();
  tapAt([1, 1.5, 1]);
  expect(hits).toEqual([{ orbit: "CORNERS", slot: 0 }]);
});
