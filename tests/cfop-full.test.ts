import { getLesson, shortTitle, nextInCourse, caseSetup } from "../src/data/lesson";
import { applyFromStart, meets } from "../src/cube/pattern";
import type { KPattern } from "cubing/kpuzzle";
import type { Step } from "../src/data/types";

const cfop = getLesson("3x3", "cfop");

test("Cross layer: beginner ids and content, international names", () => {
  const [cross] = cfop.layers;
  expect(cross.id).toBe("layer-1");
  expect([cross.title, cross.subtitle]).toEqual(["Cross", "Dấu thập"]);
  expect(cross.steps.map((s) => s.title)).toEqual(["Daisy · Bông hoa", "Cross · Dấu cộng trắng"]);
  const basic = getLesson().layers[0].steps;
  cross.steps.forEach((s, i) => expect({ ...s, title: "" }).toEqual({ ...basic[i], title: "" }));
});

test("the beginner lesson keeps its own titles", () => {
  expect(getLesson().layers[0].title).toBe("Tầng 1");
  expect(getLesson().layers[0].steps.map((s) => s.title)).toEqual(["Bông hoa", "Dấu cộng trắng", "Góc trắng"]);
});

test("shortTitle keeps the standard part", () => {
  expect(shortTitle("Lightning · Tia chớp")).toBe("Lightning");
  expect(shortTitle("Tầng 1")).toBe("Tầng 1");
});

describe("nextInCourse (CFOP đủ drills each case in turn)", () => {
  const [cross] = cfop.layers;
  const daisy = cross.steps[0];
  const whiteCross = cross.steps[1];
  test("next case in the step", () => {
    expect(nextInCourse("3x3", "cfop", "layer-1", "daisy", daisy.cases[0].id)).toEqual({
      kind: "case",
      caseId: daisy.cases[1].id,
      name: daisy.cases[1].name,
    });
  });
  test("after the last case of a step: the next step", () => {
    expect(nextInCourse("3x3", "cfop", "layer-1", "daisy", daisy.cases.at(-1)!.id)).toEqual({
      kind: "step",
      layerId: "layer-1",
      stepId: "white-cross",
      title: "Cross · Dấu cộng trắng",
    });
  });
  test("after the last case of the course: nothing", () => {
    const last = cfop.layers.at(-1)!.steps.at(-1)!;
    expect(nextInCourse("3x3", "cfop", cfop.layers.at(-1)!.id, last.id, last.cases.at(-1)!.id)).toBeNull();
  });
  test("after the last case of a layer: the next layer's first step", () => {
    if (cfop.layers.length < 2) return; // until F2L lands
    expect(nextInCourse("3x3", "cfop", "layer-1", "white-cross", whiteCross.cases.at(-1)!.id)).toMatchObject({
      kind: "step",
      layerId: cfop.layers[1].id,
      stepId: cfop.layers[1].steps[0].id,
    });
  });
});

// ---- shared checks for the CFOP đủ layers ----

const AUFS = ["", "U", "U2", "U'"];
let reference: KPattern;
beforeAll(async () => {
  reference = await applyFromStart("");
});
const layerOf = (id: string) => cfop.layers.find((l) => l.id === id);
const casesOf = (layerId: string) => (layerOf(layerId)?.steps ?? []).flatMap((s) => s.cases.map((c) => [s, c] as const));
const centresHome = (p: KPattern) =>
  JSON.stringify([p.patternData.CENTERS.pieces, p.patternData.CENTERS.orientation]) ===
  JSON.stringify([reference.patternData.CENTERS.pieces, reference.patternData.CENTERS.orientation]);
/** Spatial slots (cubing.js): corner 4 = DFR, edge 8 = FR — the front-right F2L slot while held yellow up. */
const at = (p: KPattern, orbit: "CORNERS" | "EDGES", homeSlot: number) => {
  const piece = reference.patternData[orbit].pieces[homeSlot];
  const pos = p.patternData[orbit].pieces.indexOf(piece);
  return [pos, p.patternData[orbit].orientation[pos]] as const;
};

describe("F2L", () => {
  const STEPS: [string, string, number][] = [
    ["f2l-white-up", "White up · Trắng nhìn lên", 8],
    ["f2l-white-right", "White right · Trắng nhìn phải", 8],
    ["f2l-white-front", "White front · Trắng nhìn trước", 8],
    ["f2l-edge-slot", "Edge in slot · Cạnh trong khe", 6],
    ["f2l-corner-slot", "Corner in slot · Góc trong khe", 6],
    ["f2l-both-slot", "Both in slot · Cả hai trong khe", 5],
  ];
  const pairClass = (p: KPattern) =>
    AUFS.map((a) => {
      const q = a ? p.applyAlg(a) : p;
      return JSON.stringify([at(q, "CORNERS", 4), at(q, "EDGES", 8)]);
    }).sort()[0];
  /** White sticker of the pair's corner when it sits at UFR: up is 0; front and right are measured once. */
  let ORI_FRONT: number, ORI_RIGHT: number;
  beforeAll(async () => {
    ORI_FRONT = at(await applyFromStart("R"), "CORNERS", 4)[1];
    ORI_RIGHT = at(await applyFromStart("F'"), "CORNERS", 4)[1];
  });
  const groupOf = (p: KPattern) => {
    const [cp, co] = at(p, "CORNERS", 4);
    const [ep] = at(p, "EDGES", 8);
    if (cp < 4 && ep < 4) return co === 0 ? "f2l-white-up" : co === ORI_RIGHT ? "f2l-white-right" : co === ORI_FRONT ? "f2l-white-front" : "?";
    if (cp < 4) return "f2l-edge-slot";
    if (ep < 4) return "f2l-corner-slot";
    return "f2l-both-slot";
  };

  test("the layer, its steps and their sizes", () => {
    const f2l = layerOf("f2l")!;
    expect([f2l.title, f2l.subtitle, f2l.order]).toEqual(["F2L", "Ghép cặp", 2]);
    expect(f2l.steps.map((s) => [s.id, s.title, s.cases.length])).toEqual(STEPS);
  });
  test("every case takes the step's hold", () => {
    const HOLD = "Quay cả khối cho khe cần làm về phía trước bên phải, rồi xoay mặt trên cho giống hình.";
    for (const [s, c] of casesOf("f2l")) expect([s.hold, c.hold]).toEqual([HOLD, HOLD]);
  });
  test("names and ids follow the SpeedSolving numbering (1–42, 37 is the solved pair)", () => {
    const nums = casesOf("f2l").map(([, c]) => {
      expect(c.name).toMatch(/^F2L \d+$/);
      const n = Number(c.name.slice(4));
      expect(c.id).toBe(`f2l-${n}`);
      return n;
    });
    expect([...nums].sort((a, b) => a - b)).toEqual([...Array(42).keys()].map((i) => i + 1).filter((n) => n !== 37));
  });
  test.each(casesOf("f2l").map(([s, c]) => [c.id, s, c] as const))("%s: centres home, pair not solved, right group", async (_id, s: Step, c) => {
    const p = await applyFromStart(caseSetup(c));
    expect(centresHome(p)).toBe(true);
    expect(await meets(p, s.goal)).toBe(false);
    expect(groupOf(p)).toBe(s.id);
  });
  test("41 distinct cases: every F2L case appears exactly once", async () => {
    const classes = await Promise.all(casesOf("f2l").map(async ([, c]) => pairClass(await applyFromStart(caseSetup(c)))));
    expect(classes).toHaveLength(41);
    expect(new Set(classes).size).toBe(41);
  });
  test("formulas never start with a whole-cube or wide-U turn (every case is in the front-right slot)", () => {
    for (const [, c] of casesOf("f2l")) expect(c.alg).not.toMatch(/^[yd]/);
  });
  test("after the Cross layer comes F2L", () => {
    const wc = cfop.layers[0].steps[1];
    expect(nextInCourse("3x3", "cfop", "layer-1", "white-cross", wc.cases.at(-1)!.id)).toEqual({
      kind: "step",
      layerId: "f2l",
      stepId: "f2l-white-up",
      title: "White up · Trắng nhìn lên",
    });
  });
});

describe("PLL", () => {
  const STEPS: [string, string, string[]][] = [
    ["pll-epll", "Edges only (EPLL) · Chỉ đổi cạnh", ["ua", "ub", "h", "z"]],
    ["pll-corners-only", "Corners only · Chỉ đổi góc", ["aa", "ab", "e"]],
    ["pll-adjacent", "Adjacent swap · Hai góc kề", ["t", "f", "ja", "jb", "ra", "rb"]],
    ["pll-g", "G perms · Nhóm G", ["ga", "gb", "gc", "gd"]],
    ["pll-diagonal", "Diagonal swap · Hai góc chéo", ["v", "y", "na", "nb"]],
  ];
  type Orbit = "EDGES" | "CORNERS";
  const home = (p: KPattern, o: Orbit, s: number) => reference.patternData[o].pieces.indexOf(p.patternData[o].pieces[s]);
  const shifted = (p: KPattern, o: Orbit, k: number) => [0, 1, 2, 3].map((s) => (home(p, o, s) + k) % 4).join("");
  /** The case up to the top turn before (a) and after (k) the formula. */
  const pllClass = (p: KPattern) =>
    AUFS.flatMap((a) => {
      const q = a ? p.applyAlg(a) : p;
      return [0, 1, 2, 3].map((k) => shifted(q, "CORNERS", k) + shifted(q, "EDGES", k));
    }).sort()[0];
  /** Every piece of the orbit is home once the top is turned the right way. */
  const solvedUpToAUF = (p: KPattern, o: Orbit) => AUFS.some((a) => shifted(a ? p.applyAlg(a) : p, o, 0) === "0123");

  test("the layer, its steps and cases", () => {
    const pll = layerOf("pll")!;
    expect([pll.title, pll.subtitle]).toEqual(["PLL", "Hàng 3"]);
    expect(pll.steps.map((s) => [s.id, s.title, s.cases.map((c) => c.id.replace(/^pll-/, ""))])).toEqual(STEPS);
  });
  test("names are the international perm names; every step shares the hold and side note", () => {
    const HOLD = "Xoay mặt trên cho các dải màu giống hình. Màu trên khối có thể khác hình, chỉ cần chỗ nào giống màu nhau thì khớp.";
    const cfop2Note = getLesson("3x3", "cfop2").layers.flatMap((l) => l.steps).find((s) => s.id === "pll-corners")!.sideNote;
    for (const [s, c] of casesOf("pll")) {
      const x = c.id.replace(/^pll-/, "");
      expect(c.name).toBe(`${x[0].toUpperCase()}${x.slice(1)}-perm`);
      expect([s.hold, c.hold, s.sideNote, s.thumb, s.sideColors]).toEqual([HOLD, HOLD, cfop2Note, "2d-ll", true]);
    }
  });
  test.each(casesOf("pll").map(([s, c]) => [c.id, s, c] as const))("%s: centres home, top all yellow, not solved", async (_id, s: Step, c) => {
    const p = await applyFromStart(caseSetup(c));
    expect(centresHome(p)).toBe(true);
    expect(await meets(p, { kind: "topOriented", pieces: ["yellow-edges", "yellow-corners"] })).toBe(true);
    expect(await meets(p, s.goal)).toBe(false);
    const corners = solvedUpToAUF(p, "CORNERS");
    const edges = solvedUpToAUF(p, "EDGES");
    // H: its edges alone are fixed by U2 (the corners then are not), so EPLL only needs the corners.
    if (s.id === "pll-epll") expect(corners).toBe(true);
    else if (s.id === "pll-corners-only") expect([corners, edges]).toEqual([false, true]);
    else expect([corners, edges]).toEqual([false, false]);
  });
  test("21 distinct cases, none of them already solved", async () => {
    const classes = await Promise.all(casesOf("pll").map(async ([, c]) => pllClass(await applyFromStart(caseSetup(c)))));
    expect(classes).toHaveLength(21);
    expect(new Set(classes).size).toBe(21);
    expect(classes).not.toContain(pllClass(reference));
  });
  test("after OLL comes PLL", () => {
    const last = layerOf("oll")!.steps.at(-1)!;
    expect(nextInCourse("3x3", "cfop", "oll", last.id, last.cases.at(-1)!.id)).toEqual({
      kind: "step",
      layerId: "pll",
      stepId: "pll-epll",
      title: "Edges only (EPLL) · Chỉ đổi cạnh",
    });
  });
});

describe("OLL", () => {
  const STEPS: [string, string, number[]][] = [
    ["oll-dot", "Dot · Dấu chấm", [1, 2, 3, 4, 17, 18, 19, 20]],
    ["oll-ocll", "Cross (OCLL) · Dấu cộng", [21, 22, 23, 24, 25, 26, 27]],
    ["oll-corners", "Corners oriented · Góc xong", [28, 57]],
    ["oll-i", "I-shape · Chữ I", [51, 52, 55, 56]],
    ["oll-lightning", "Lightning · Tia chớp", [7, 8, 11, 12, 39, 40]],
    ["oll-square", "Square · Hình vuông", [5, 6]],
    ["oll-fish", "Fish · Con cá", [9, 10, 35, 37]],
    ["oll-w", "W-shape · Chữ W", [36, 38]],
    ["oll-p", "P-shape · Chữ P", [31, 32, 43, 44]],
    ["oll-t", "T-shape · Chữ T", [33, 45]],
    ["oll-c", "C-shape · Chữ C", [34, 46]],
    ["oll-l", "L-shape · Chữ L", [47, 48, 49, 50, 53, 54]],
    ["oll-awkward", "Awkward · Lệch", [29, 30, 41, 42]],
    ["oll-knight", "Knight move · Mã nhảy", [13, 14, 15, 16]],
  ];
  const NICK: Record<number, string> = { 21: "H", 22: "Pi", 26: "Antisune", 27: "Sune" };
  /** Top slots whose piece has its yellow sticker facing up. */
  const upSlots = (p: KPattern, orbit: "EDGES" | "CORNERS") => [0, 1, 2, 3].filter((s) => p.patternData[orbit].orientation[s] === 0);
  const ollClass = (p: KPattern) =>
    AUFS.map((a) => {
      const q = a ? p.applyAlg(a) : p;
      return q.patternData.CORNERS.orientation.slice(0, 4).join("") + q.patternData.EDGES.orientation.slice(0, 4).join("");
    }).sort()[0];

  test("the layer, its steps and cases; course order Cross, F2L, OLL, PLL", () => {
    const oll = layerOf("oll")!;
    expect([oll.title, oll.subtitle]).toEqual(["OLL", "Mặt vàng"]);
    expect(oll.steps.map((s) => [s.id, s.title, s.cases.map((c) => Number(c.id.replace(/^oll-/, "")))])).toEqual(STEPS);
    expect(cfop.layers.map((l) => [l.id, l.order])).toEqual([["layer-1", 1], ["f2l", 2], ["oll", 3], ["pll", 4]]);
  });
  test("names are OLL numbers (with the well-known nicknames); every step shares the hold", () => {
    for (const [s, c] of casesOf("oll")) {
      const n = Number(c.id.replace(/^oll-/, ""));
      expect(c.name).toBe(NICK[n] ? `OLL ${n} (${NICK[n]})` : `OLL ${n}`);
      expect([s.hold, c.hold, s.thumb, s.sideColors]).toEqual(["Xoay mặt trên cho phần vàng giống hình.", "Xoay mặt trên cho phần vàng giống hình.", "2d-ll", false]);
    }
  });
  test.each(casesOf("oll").map(([s, c]) => [c.id, s, c] as const))("%s: centres home, top not all yellow, right group", async (_id, s: Step, c) => {
    const p = await applyFromStart(caseSetup(c));
    expect(centresHome(p)).toBe(true);
    expect(await meets(p, s.goal)).toBe(false);
    const e = upSlots(p, "EDGES");
    const corners = upSlots(p, "CORNERS").length;
    if (s.id === "oll-dot") expect(e).toEqual([]);
    else if (s.id === "oll-ocll") expect([e.length, corners === 4]).toEqual([4, false]);
    else if (s.id === "oll-corners") expect([corners, e.length === 4]).toEqual([4, false]);
    else if (s.id === "oll-i") expect([e.length, (e[1] - e[0]) % 4]).toEqual([2, 2]);
    else expect(e).toHaveLength(2);
  });
  test("57 distinct cases", async () => {
    const classes = await Promise.all(casesOf("oll").map(async ([, c]) => ollClass(await applyFromStart(caseSetup(c)))));
    expect(classes).toHaveLength(57);
    expect(new Set(classes).size).toBe(57);
  });
  test("after F2L comes OLL", () => {
    const last = layerOf("f2l")!.steps.at(-1)!;
    expect(nextInCourse("3x3", "cfop", "f2l", last.id, last.cases.at(-1)!.id)).toEqual({
      kind: "step",
      layerId: "oll",
      stepId: "oll-dot",
      title: "Dot · Dấu chấm",
    });
  });
});
