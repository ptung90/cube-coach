import { markedMask, suggestPieces } from "../src/cube/marks";
import { buildMask, type Focus } from "../src/cube/mask";
import { resolvePieces, type PieceRef } from "../src/cube/pieces";
import { getLesson, caseSetup } from "../src/data/lesson";
import type { CubeKind, Method } from "../src/cube/kind";

const F2L_FOCUS: Focus = { regular: ["white-edges", "white-corners", "middle-edges"] };
const OLL_FOCUS: Focus = { ...F2L_FOCUS, topOnly: ["yellow-edges", "yellow-corners"] };
const corner = (index: number): PieceRef => ({ orbit: "CORNERS", index });
const facelets = (m: ReturnType<typeof buildMask>, r: PieceRef) => m.orbits[r.orbit]!.pieces[r.index].facelets;

/** WGR (white) is corner 0, WRB corner 1, YRG (yellow) corner 4. */
test("no marks: the step's own mask", () => {
  expect(markedMask(F2L_FOCUS, [])).toEqual(buildMask(F2L_FOCUS));
});

test("marked stays regular, other regular pieces dim, grey stays grey, centres dim", () => {
  const m = markedMask(F2L_FOCUS, [corner(0)]);
  expect(facelets(m, corner(0))).toEqual(["regular", "regular", "regular"]);
  expect(facelets(m, corner(1))).toEqual(["dim", "dim", "dim"]);
  expect(facelets(m, corner(4))).toEqual(["ignored", "ignored", "ignored"]);
  expect(m.orbits.CENTERS!.pieces.map((p) => p.facelets)).toEqual(Array(6).fill(["dim"]));
});

test("unmarked top-only piece: its one sticker dims; marked top-only piece keeps top-only", () => {
  const m = markedMask(OLL_FOCUS, [corner(4)]);
  expect(facelets(m, corner(4))).toEqual(["regular", "ignored", "ignored"]);
  expect(facelets(m, corner(5))).toEqual(["dim", "ignored", "ignored"]);
});

test("a marked grey piece becomes regular", () => {
  expect(facelets(markedMask(F2L_FOCUS, [corner(4)]), corner(4))).toEqual(["regular", "regular", "regular"]);
});

function theCase(cube: CubeKind, method: Method, layerId: string, name: string) {
  for (const layer of getLesson(cube, method).layers)
    for (const step of layer.steps)
      for (const c of step.cases) if (layer.id === layerId && c.name === name) return { step, c };
  throw new Error(`no case ${name}`);
}
const suggest = async (cube: CubeKind, method: Method, layerId: string, name: string) => {
  const { step, c } = theCase(cube, method, layerId, name);
  return suggestPieces(caseSetup(c), c.goal ?? step.goal, cube);
};
const inGroup = (r: PieceRef, group: string) => resolvePieces([group]).some((g) => g.orbit === r.orbit && g.index === r.index);

test("CFOP đủ F2L 1 suggests its pair: one white corner, one middle edge", async () => {
  const s = await suggest("3x3", "cfop", "f2l", "F2L 1");
  expect(s).toHaveLength(2);
  expect(s.filter((r) => inGroup(r, "white-corners"))).toHaveLength(1);
  expect(s.filter((r) => inGroup(r, "middle-edges"))).toHaveLength(1);
});

test("T-perm suggests 2 yellow corners and 2 yellow edges; H-perm 4 yellow edges only", async () => {
  const t = await suggest("3x3", "cfop", "pll", "T-perm");
  expect(t.filter((r) => inGroup(r, "yellow-corners"))).toHaveLength(2);
  expect(t.filter((r) => inGroup(r, "yellow-edges"))).toHaveLength(2);
  expect(t).toHaveLength(4);
  const h = await suggest("3x3", "cfop", "pll", "H-perm");
  expect(h).toHaveLength(4);
  expect(h.every((r) => inGroup(r, "yellow-edges"))).toBe(true);
});

test("OLL 21 (H) suggests the 4 yellow corners only", async () => {
  const s = await suggest("3x3", "cfop", "oll", "OLL 21 (H)");
  expect(s).toHaveLength(4);
  expect(s.every((r) => inGroup(r, "yellow-corners"))).toBe(true);
});

test("2×2: every suggested piece is a corner and there is at least one", async () => {
  const layer = getLesson("2x2", "basic").layers[0];
  const step = layer.steps[0];
  const c = step.cases[0];
  const s = await suggestPieces(caseSetup(c), c.goal ?? step.goal, "2x2");
  expect(s.length).toBeGreaterThan(0);
  expect(s.every((r) => r.orbit === "CORNERS")).toBe(true);
});
