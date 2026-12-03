import { getLesson, caseSetup, COURSES } from "../src/data/lesson";
import { relabelY } from "./helpers";
import { applyFromStart, applyFromStart as applyFromStartOf, meets, type Goal } from "../src/cube/pattern";
import { parseAlg, expandRepeat } from "../src/cube/moves";
import { resolvePieces, resolvePieces as resolvePiecesOf } from "../src/cube/pieces";
import type { Case, Step } from "../src/data/types";

const lesson = getLesson();
const AUFS = ["", "U", "U2", "U'"];

/** Ways a child continues with the next case: turn the top (AUF) or turn the whole cube. */
const continuations = (alg: string) => [
  ...AUFS.map((auf) => `${auf} ${alg}`),
  ...[1, 2, 3].map((k) => relabelY(alg, k)),
];

const BASIC_3X3_L12 = {
  "layer-1": ["daisy", "white-cross", "white-corners"],
  "layer-2": ["middle-edges"],
};
/** Keyed by course label `${cube}/${method}`. */
const EXPECTED_STEPS: Record<string, Record<string, string[]>> = {
  "3x3/basic": {
    "layer-1": ["daisy", "white-cross", "white-corners"],
    "layer-2": ["middle-edges"],
    "layer-3": ["yellow-cross", "yellow-edges", "yellow-corners-place", "yellow-corners-twist"],
  },
  "3x3/cfop2": {
    ...BASIC_3X3_L12,
    oll2: ["oll-cross", "oll-corners"],
    pll2: ["pll-corners", "pll-edges"],
  },
  "3x3/cfop": {
    "layer-1": ["daisy", "white-cross"],
    f2l: ["f2l-white-up", "f2l-white-right", "f2l-white-front", "f2l-edge-slot", "f2l-corner-slot", "f2l-both-slot"],
    oll: ["oll-dot", "oll-ocll", "oll-corners", "oll-i", "oll-lightning", "oll-square", "oll-fish", "oll-w", "oll-p", "oll-t", "oll-c", "oll-l", "oll-awkward", "oll-knight"],
    pll: ["pll-epll", "pll-corners-only", "pll-adjacent", "pll-g", "pll-diagonal"],
  },
  "2x2/basic": {
    "layer-1": ["white-corners"],
    "layer-2": ["yellow-corners-place", "yellow-corners-twist"],
  },
};
const SIDE_COLOR_STEPS: Record<string, string[]> = {
  "3x3/basic": ["white-cross", "white-corners", "middle-edges", "yellow-edges", "yellow-corners-place"],
  "3x3/cfop2": ["white-cross", "white-corners", "middle-edges", "pll-corners", "pll-edges"],
  "3x3/cfop": ["white-cross", "pll-epll", "pll-corners-only", "pll-adjacent", "pll-g", "pll-diagonal"],
  "2x2/basic": ["white-corners", "yellow-corners-place"],
};
const COURSE_ROWS = COURSES.map((c) => [`${c.cube}/${c.method}`, c.cube, c.method] as const);

describe.each(COURSE_ROWS)("lesson %s", (label, cube, method) => {
const lesson = getLesson(cube, method);
const applyFromStart = (alg: string) => applyFromStartOf(alg, cube);
const resolvePieces = (sel: Parameters<typeof resolvePiecesOf>[0]) => resolvePiecesOf(sel, cube);

test("structure: the agreed layers and steps, unique ids", () => {
  expect(lesson.layers.map((l) => l.id)).toEqual(Object.keys(EXPECTED_STEPS[label]));
  expect(lesson.layers.map((l) => l.order)).toEqual(lesson.layers.map((_, i) => i + 1));
  for (const layer of lesson.layers) {
    expect(layer.steps.map((s) => s.id)).toEqual(EXPECTED_STEPS[label][layer.id]);
    layer.steps.forEach((s, i) => expect(s.order).toBe(i + 1));
    for (const s of layer.steps) {
      expect(s.cases.length).toBeGreaterThan(0);
      expect(new Set(s.cases.map((c) => c.id)).size).toBe(s.cases.length);
      expect(s.sideColors).toBe(SIDE_COLOR_STEPS[label].includes(s.id));
    }
  }
});

const allCases: [string, Step, Case][] = lesson.layers.flatMap((l) =>
  l.steps.flatMap((s) => s.cases.map((c) => [`${l.id}/${s.id}/${c.id}`, s, c] as [string, Step, Case])),
);

describe.each(allCases)("%s", (_key, step, c) => {
  const goal: Goal = c.goal ?? step.goal;
  const keep = c.keep ?? step.keep;
  const keepGoal: Goal = { kind: "solved", pieces: keep };
  const keepOk = async (alg: string) => keep.length === 0 || meets(await applyFromStart(alg), keepGoal);

  test("algs parse, selectors resolve, references are valid", () => {
    expect(() => parseAlg(c.alg)).not.toThrow();
    expect(() => parseAlg(caseSetup(c))).not.toThrow();
    for (const sel of [step.focus.regular, step.focus.topOnly ?? [], step.focus.dim ?? [], keep, goal.pieces]) {
      expect(() => resolvePieces(sel)).not.toThrow();
    }
    if (c.next) expect(step.cases.some((o) => o.id === c.next)).toBe(true);
    if (c.repeat) expect(c.alg).toBe(expandRepeat(c.repeat.unit, c.repeat.times));
    expect(c.hold.length).toBeGreaterThan(0);
  });

  test("setup keeps earlier steps intact", async () => {
    expect(await keepOk(caseSetup(c))).toBe(true);
  });

  test("alg keeps earlier steps and reaches the goal (directly or via next)", async () => {
    const setup = caseSetup(c);
    const after = `${setup} ${c.alg}`;
    expect(await keepOk(after)).toBe(true);
    if (!c.next) {
      expect(await meets(await applyFromStart(after), goal)).toBe(true);
      return;
    }
    expect(await meets(await applyFromStart(after), goal)).toBe(false);
    // Follow the next chain (max 3), trying each top turn / whole-cube turn before the next alg.
    const reach = async (state: string, caseId: string | undefined, depth: number): Promise<boolean> => {
      if ((await meets(await applyFromStart(state), goal)) && (await keepOk(state))) return true;
      if (!caseId || depth === 0) return false;
      const nc = step.cases.find((o) => o.id === caseId)!;
      for (const cont of continuations(nc.alg)) {
        if (await reach(`${state} ${cont}`, nc.next, depth - 1)) return true;
      }
      return false;
    };
    expect(await reach(after, c.next, 3)).toBe(true);
  });
});

});

describe("Tầng 3 bước 4 (lật góc vàng)", () => {
  const twist = lesson.layers[2].steps.find((s) => s.id === "yellow-corners-twist")!;

  test("lower layers stay visible (not grey) so the scramble and its return can be seen", () => {
    expect(twist.focus.regular).toEqual(expect.arrayContaining(["white-edges", "white-corners", "middle-edges", "yellow-edges"]));
    expect(twist.focus.topOnly).toEqual(["yellow-corners"]);
  });

  test.each(twist.cases.map((c) => [c.id, c] as const))("%s starts with earlier steps done (top may be one turn off)", async (_id, c) => {
    const s = await applyFromStart(caseSetup(c));
    expect(await meets(s, { kind: "solved", pieces: ["white-edges", "white-corners", "middle-edges"] })).toBe(true);
    expect(await meets(s, { kind: "solved", pieces: ["yellow-edges"], allowAUF: true })).toBe(true);
    expect(await meets(s, { kind: "permuted", pieces: ["yellow-corners"], allowAUF: true })).toBe(true);
  });
});

test("adjacent yellow edges: hold text says to turn the whole cube", () => {
  const c = lesson.layers[2].steps.find((s) => s.id === "yellow-edges")!.cases.find((c) => c.id === "adjacent")!;
  expect(c.hold).toMatch(/cả khối/);
});

describe.each(COURSE_ROWS)("goal pictures %s", (_label, cube, method) => {
  const steps = getLesson(cube, method).layers.flatMap((l) => l.steps);
  const applyFromStart = (alg: string) => applyFromStartOf(alg, cube);
  const resolvePieces = (sel: Parameters<typeof resolvePiecesOf>[0]) => resolvePiecesOf(sel, cube);
  const shownOf = (s: Step) => resolvePieces([...s.goalShow.focus.regular, ...(s.goalShow.focus.topOnly ?? [])]);
  test.each(steps.map((s) => [s.id, s] as const))("%s: picture meets the step goal", async (_id, s) => {
    expect(await meets(await applyFromStart(s.goalShow.setup ?? ""), s.goal)).toBe(true);
  });
  test.each(steps.map((s) => [s.id, s] as const))("%s: every goal piece is coloured", (_id, s) => {
    const shown = shownOf(s);
    for (const p of resolvePieces(s.goal.pieces)) expect(shown).toContainEqual(p);
  });
  test("pieces finished in earlier steps stay coloured (cumulative)", () => {
    for (let i = 1; i < steps.length; i++) {
      const before = resolvePieces(steps[i - 1].goalShow.focus.regular);
      const now = shownOf(steps[i]);
      for (const p of before) expect(now).toContainEqual(p);
    }
  });
});

describe("goal pictures 3x3", () => {
  const steps = lesson.layers.flatMap((l) => l.steps);
  test("yellow corners placed but not yet twisted", async () => {
    const s = steps.find((x) => x.id === "yellow-corners-place")!;
    const p = await applyFromStart(s.goalShow.setup ?? "");
    expect(await meets(p, { kind: "solved", pieces: ["yellow-corners"] })).toBe(false);
    // Everything else in the picture is finished.
    const rest = ["white-edges", "white-corners", "middle-edges", "yellow-edges"] as const;
    expect(await meets(p, { kind: "solved", pieces: [...rest] })).toBe(true);
  });
  test("white steps are seen from below, the rest from above", () => {
    const bottom = steps.filter((s) => s.goalShow.view === "bottom").map((s) => s.id);
    expect(bottom).toEqual(["white-cross", "white-corners", "middle-edges"]);
  });
});

describe.each(COURSE_ROWS)("case setups are not already finished (%s)", (_label, cube, method) => {
  const cases = getLesson(cube, method).layers.flatMap((l) => l.steps.flatMap((s) => s.cases.map((c) => [`${l.id}/${s.id}/${c.id}`, s, c] as const)));
  test.each(cases)("%s", async (_k, step, c) => {
    expect(await meets(await applyFromStartOf(caseSetup(c), cube), c.goal ?? step.goal)).toBe(false);
  });
});
