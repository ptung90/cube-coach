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
