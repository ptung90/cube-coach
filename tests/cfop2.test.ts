import { getLesson, caseSetup } from "../src/data/lesson";
import { applyFromStart, meets, type Goal } from "../src/cube/pattern";
import type { KPattern } from "cubing/kpuzzle";
import type { Case, Step } from "../src/data/types";
import { relabelY } from "./helpers";

/**
 * Top-layer slots, as cubing.js numbers them (the cube is held yellow up):
 * corners 0 UFR, 1 URB, 2 UBL, 3 ULF; edges 0 UF, 1 UR, 2 UB, 3 UL.
 */
const SLOT_VI = ["phía trước bên phải", "phía sau bên phải", "phía sau bên trái", "phía trước bên trái"];
type Orbit = "EDGES" | "CORNERS";
const AUFS = ["", "U", "U2", "U'"];

const cfop = getLesson("3x3", "cfop2");
const stepOf = (id: string): Step => cfop.layers.flatMap((l) => l.steps).find((s) => s.id === id)!;
const caseOf = (stepId: string, caseId: string): Case => stepOf(stepId).cases.find((c) => c.id === caseId)!;
const setupOf = (stepId: string, caseId: string) => applyFromStart(caseSetup(caseOf(stepId, caseId)));

/** Top slots whose piece has its yellow sticker facing up. */
const upSlots = (p: KPattern, orbit: Orbit) =>
  [0, 1, 2, 3].filter((s) => p.patternData[orbit].orientation[s] === 0);

let reference: KPattern;
beforeAll(async () => {
  reference = await applyFromStart("");
});
/** Where the piece now in `slot` belongs, counted in top slots from `slot`. */
const home = (p: KPattern, orbit: Orbit, slot: number) =>
  reference.patternData[orbit].pieces.indexOf(p.patternData[orbit].pieces[slot]);
const shift = (p: KPattern, orbit: Orbit, slot: number) => (home(p, orbit, slot) - slot + 4) % 4;

/** The case is solved whichever way the whole cube is turned before the formula. */
async function anyHold(step: Step, c: Case): Promise<boolean> {
  const goal: Goal = c.goal ?? step.goal;
  for (let k = 0; k < 4; k++) {
    if (!(await meets(await applyFromStart(`${caseSetup(c)} ${relabelY(c.alg, k)}`), goal))) return false;
  }
  return true;
}

test("CFOP dễ shares the beginner layers 1–2 as the same objects", () => {
  expect(cfop.layers[0]).toBe(getLesson().layers[0]);
  expect(cfop.layers[1]).toBe(getLesson().layers[1]);
});

test("3x3 layer ids are unique across methods except the shared ones", () => {
  const basic = getLesson().layers.map((l) => l.id);
  expect(cfop.layers.map((l) => l.id).filter((id) => basic.includes(id))).toEqual(["layer-1", "layer-2"]);
});

test("2x2 ignores the method", () => {
  expect(getLesson("2x2", "cfop2")).toBe(getLesson("2x2"));
});

describe("OLL cross", () => {
  test("L at back-left, line left–right", async () => {
    expect(upSlots(await setupOf("oll-cross", "L"), "EDGES").sort()).toEqual([2, 3]);
    expect(upSlots(await setupOf("oll-cross", "line"), "EDGES").sort()).toEqual([1, 3]);
  });
  test("the dot setup has no yellow edge up", async () => {
    expect(upSlots(await setupOf("oll-cross", "dot"), "EDGES")).toEqual([]);
  });
});

describe("OLL corners", () => {
  const step = () => stepOf("oll-corners");
  test("every setup has the yellow cross", async () => {
    for (const c of step().cases) expect(await meets(await applyFromStart(caseSetup(c)), { kind: "topOriented", pieces: ["yellow-edges"] })).toBe(true);
  });
  test.each(["sune", "antisune"])("%s: the hold names the one yellow-up corner", async (id) => {
    const up = upSlots(await setupOf("oll-corners", id), "CORNERS");
    expect(up).toHaveLength(1);
    expect(caseOf("oll-corners", id).hold).toContain(SLOT_VI[up[0]]);
  });
  test("yellow-up corner counts match the hold", async () => {
    const up = async (id: string) => upSlots(await setupOf("oll-corners", id), "CORNERS");
    expect(await up("h")).toEqual([]);
    expect(await up("pi")).toEqual([]);
    for (const id of ["headlights", "t"]) {
      const [a, b] = await up(id);
      expect([1, 3]).toContain(b - a);
    }
    const [a, b] = await up("bowtie");
    expect(b - a).toBe(2);
  });
  test("the seven cases are distinct after any top turn", async () => {
    const sig = (p: KPattern) => p.patternData.CORNERS.orientation.slice(0, 4).join("");
    const cases = step().cases;
    expect(cases).toHaveLength(7);
    const sigs = await Promise.all(
      cases.map(async (c) => {
        const p = await applyFromStart(caseSetup(c));
        return AUFS.map((a) => sig(a ? p.applyAlg(a) : p));
      }),
    );
    for (let i = 0; i < sigs.length; i++) {
      for (let j = i + 1; j < sigs.length; j++) {
        expect(sigs[j].includes(sigs[i][0]), `${cases[i].id} vs ${cases[j].id}`).toBe(false);
      }
    }
  });
});

describe("a hold that says 'cách nào cũng được' works from every hold", () => {
  const rows = cfop.layers.slice(2).flatMap((l) => l.steps.flatMap((s) => s.cases.filter((c) => /cách nào cũng được/.test(c.hold)).map((c) => [`${s.id}/${c.id}`, s, c] as const)));
  test.each(rows)("%s", async (_k, s, c) => {
    expect(await anyHold(s, c)).toBe(true);
  });
});
