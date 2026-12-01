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

test("CFOP dễ shares the beginner layers 1–2: same ids everywhere, so the same ⭐ keys", () => {
  expect(cfop.layers[0]).toBe(getLesson().layers[0]);
  const ids = (l: (typeof cfop.layers)[number]) => ({ id: l.id, steps: l.steps.map((s) => [s.id, s.cases.map((c) => c.id)]) });
  expect(ids(cfop.layers[1])).toEqual(ids(getLesson().layers[1]));
  // Only the colouring differs; formulas and words are the beginner ones.
  cfop.layers[1].steps.forEach((s, i) => {
    const b = getLesson().layers[1].steps[i];
    expect({ ...s, focus: null }).toEqual({ ...b, focus: null });
  });
});

describe("CFOP dễ colours the white pieces from Tầng 2 on (people watch the white to follow a formula)", () => {
  const WHITE = ["white-edges", "white-corners"];
  const steps = cfop.layers.slice(1).flatMap((l) => l.steps.map((s) => [s.id, s] as const));
  test.each(steps)("%s: white in colour, never dimmed", (_id, s) => {
    expect(s.focus.regular).toEqual(expect.arrayContaining(WHITE));
    expect(s.focus.dim ?? []).toEqual([]);
  });
  test.each(steps.filter(([, s]) => s.thumb === "2d-ll"))("%s: the middle layer is in colour too", (_id, s) => {
    expect(s.focus.regular).toContain("middle-edges");
  });
  test("Cơ bản keeps its dimmed white on Tầng 2", () => {
    expect(getLesson().layers[1].steps[0].focus.dim).toEqual(["white-edges", "white-corners"]);
  });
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

describe("PLL", () => {
  const TOP: Goal = { kind: "topOriented", pieces: ["yellow-edges", "yellow-corners"] };
  const pllCases = () => ["pll-corners", "pll-edges"].flatMap((id) => stepOf(id).cases.map((c) => [`${id}/${c.id}`, c] as const));
  test("the layer exists with both steps", () => {
    expect(cfop.layers.map((l) => l.id)).toContain("pll2");
    expect(pllCases().length).toBe(6);
  });
  test("setups have a full yellow top and formulas keep it", async () => {
    for (const [k, c] of pllCases()) {
      expect(await meets(await applyFromStart(caseSetup(c)), TOP), k).toBe(true);
      expect(await meets(await applyFromStart(`${caseSetup(c)} ${c.alg}`), TOP), k).toBe(true);
    }
  });
  test("pll-edges setups have the corners in place", async () => {
    for (const c of stepOf("pll-edges").cases) {
      expect(await meets(await applyFromStart(caseSetup(c)), { kind: "solved", pieces: ["yellow-corners"], allowAUF: true }), c.id).toBe(true);
    }
  });
  test("adjacent: the matching corners are on the left", async () => {
    const p = await setupOf("pll-corners", "adjacent");
    const pairs = [[0, 1], [1, 2], [2, 3], [3, 0]].filter(([a, b]) => shift(p, "CORNERS", a) === shift(p, "CORNERS", b));
    expect(pairs).toEqual([[2, 3]]);
    expect(caseOf("pll-corners", "adjacent").hold).toMatch(/bên trái/);
  });
  /** Which top slot the front edge belongs in, once the corners are home. */
  const frontTarget = (p: KPattern) => (home(p, "EDGES", 0) - shift(p, "CORNERS", 0) + 4) % 4;
  test.each([["ua", 1, /phía sau.*sang bên phải/], ["ub", 3, /phía sau.*sang bên trái/]] as const)(
    "%s: the finished side is at the back, the front edge goes to slot %i",
    async (id, target, hold) => {
      const p = await setupOf("pll-edges", id);
      expect(shift(p, "EDGES", 2)).toBe(shift(p, "CORNERS", 0));
      expect(frontTarget(p)).toBe(target);
      expect(caseOf("pll-edges", id).hold).toMatch(hold);
    },
  );
  test("z: the hold names the side of the front pair", async () => {
    const p = await setupOf("pll-edges", "z");
    const t = frontTarget(p);
    expect([1, 3]).toContain(t);
    expect(caseOf("pll-edges", "z").hold).toMatch(t === 1 ? /phải$/ : /trái$/);
  });
  test("the four edge cases are distinct", async () => {
    const cases = stepOf("pll-edges").cases;
    expect(cases.map((c) => c.id)).toEqual(["ua", "ub", "h", "z"]);
    const sigs = await Promise.all(
      cases.map(async (c) => {
        const p0 = await applyFromStart(caseSetup(c));
        const p = AUFS.map((a) => (a ? p0.applyAlg(a) : p0)).find((q) => shift(q, "CORNERS", 0) === 0)!;
        return [0, 1, 2, 3].map((s) => shift(p, "EDGES", s)).join("");
      }),
    );
    expect(new Set(sigs).size).toBe(4);
  });
});
