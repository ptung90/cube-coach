import { cube2x2x2 } from "cubing/puzzles";
import type { KPattern } from "cubing/kpuzzle";
import { getLesson, caseKey, facesInLesson } from "../src/data/lesson";
import { ORIENT } from "../src/cube/orient";

const lesson = getLesson("2x2");

test("no shown or spoken 2x2 text mentions tâm or cạnh", () => {
  const texts: string[] = [];
  for (const l of lesson.layers) {
    texts.push(l.title, l.subtitle, l.say);
    for (const s of l.steps) {
      texts.push(s.title, s.say);
      for (const c of s.cases) texts.push(c.name, c.hold, c.note ?? "");
    }
  }
  expect(texts.length).toBeGreaterThan(20);
  expect(texts.filter((t) => /tâm|(?<!bên )cạnh/i.test(t))).toEqual([]);
});

test("caseKey prefixes 2x2 keys only", () => {
  expect(caseKey("layer-1", "white-corners", "right", "2x2")).toBe("2x2/layer-1/white-corners/right");
  expect(caseKey("layer-1", "white-corners", "right")).toBe("layer-1/white-corners/right");
});

test("the 2x2 formulas turn R, L, U and D", () => {
  expect(facesInLesson("2x2")).toEqual(["R", "L", "U", "D"]);
});

test("the 'one' hold says to keep holding the cube", () => {
  const place = lesson.layers[1].steps.find((s) => s.id === "yellow-corners-place")!;
  expect(place.cases.find((c) => c.id === "one")!.hold).toMatch(/giữ nguyên/);
});

/** Same alg after turning the whole cube k times like U (front goes left). */
const Y_MAP: Record<string, string> = { F: "R", R: "B", B: "L", L: "F", U: "U", D: "D" };
const relabelY = (alg: string, k: number) => {
  let out = alg;
  for (let i = 0; i < k; i++) out = out.replace(/[FRBLUD]/g, (f) => Y_MAP[f]);
  return out;
};

test("place rule: turn the top to the first spot with exactly one corner right, then keep repeating — always finishes", async () => {
  const ALG = "U R U' L' U R' U' L";
  const kp = await cube2x2x2.kpuzzle();
  const solved = kp.defaultPattern().applyAlg(ORIENT);
  const pieces = (p: KPattern) => p.patternData.CORNERS.pieces;
  const right = (p: KPattern) => [0, 1, 2, 3].filter((i) => pieces(p)[i] === pieces(solved)[i]);
  // Which top position each whole-cube turn of the formula leaves in place.
  const keeps = [0, 1, 2, 3].map((k) => right(solved.applyAlg(relabelY(ALG, k))));
  expect(keeps.every((k) => k.length === 1)).toBe(true);

  // Every order of the four top corners (white face solved).
  const seen = new Map<string, KPattern>([[pieces(solved).join(), solved]]);
  for (let frontier = [solved]; frontier.length; ) {
    const next: KPattern[] = [];
    for (const p of frontier) {
      for (const a of ["U", ALG]) {
        const r = p.applyAlg(a);
        if (!seen.has(pieces(r).join())) {
          seen.set(pieces(r).join(), r);
          next.push(r);
        }
      }
    }
    frontier = next;
  }
  expect(seen.size).toBe(24);

  let worst = 0;
  for (const start of seen.values()) {
    let p = start;
    let algs = 0;
    let done = false;
    let holdK: number | null = null; // once found: same hold, no more top turns
    for (let it = 0; it < 6 && !done; it++) {
      if (holdK === null) {
        for (const auf of ["", "U", "U2", "U'"]) {
          const t = auf ? p.applyAlg(auf) : p;
          const r = right(t);
          if (r.length === 4) {
            done = true;
            break;
          }
          if (r.length === 1) {
            p = t;
            holdK = keeps.findIndex((k) => k[0] === r[0]);
            break;
          }
        }
        if (done) break;
      } else if (right(p).length === 4) {
        done = true;
        break;
      }
      p = p.applyAlg(holdK === null ? ALG : relabelY(ALG, holdK));
      algs++;
      if (right(p).length === 4) done = true;
    }
    expect(done).toBe(true);
    worst = Math.max(worst, algs);
  }
  expect(worst).toBeLessThanOrEqual(3);
});

import { stepSideNote } from "../src/voice/phrases";

test("on the yellow-corner place step the side note points at the row below, not the corner beside", () => {
  const place = lesson.layers[1].steps.find((s) => s.id === "yellow-corners-place")!;
  expect(stepSideNote(place, "2x2")).toMatch(/hàng dưới/);
  const white = lesson.layers[0].steps[0];
  expect(stepSideNote(white, "2x2")).toMatch(/góc bên cạnh/);
});

describe("two corners right (the top is one turn off)", () => {
  const ALG = "U R U' L' U R' U' L";
  const place = () => lesson.layers[1].steps.find((s) => s.id === "yellow-corners-place")!;
  const right = async (alg: string) => {
    const kp = await cube2x2x2.kpuzzle();
    const solved = kp.defaultPattern().applyAlg(ORIENT);
    const p = solved.applyAlg(alg);
    return [0, 1, 2, 3].filter((i) => p.patternData.CORNERS.pieces[i] === solved.patternData.CORNERS.pieces[i]);
  };

  test("holding one of two right corners and repeating the formula never finishes", async () => {
    let alg = "L' U R U' L U R' U' U'"; // two right (back-left, front-left), top one turn off
    expect(await right(alg)).toEqual([2, 3]);
    // The whole-cube turn of the formula that keeps back-left in place (the child holds it front-right).
    const held = [0, 1, 2, 3].map((k) => relabelY(ALG, k));
    const kept = await Promise.all(held.map((a) => right(a)));
    const hold = held[kept.findIndex((k) => k.length === 1 && k[0] === 2)];
    for (let i = 0; i < 6; i++) {
      alg += ` ${hold}`;
      expect(await right(alg)).toHaveLength(2); // stuck: always two wrong
    }
  });

  test("the place step has a 'two' case: one top turn, then exactly one right corner at front-right", async () => {
    const two = place().cases.find((c) => c.id === "two")!;
    expect(two).toBeDefined();
    expect(await right(two.setup!)).toHaveLength(2);
    expect(two.alg).toBe("U");
    expect(await right(`${two.setup} ${two.alg}`)).toEqual([0]);
    expect(two.next).toBe("one");
    expect(two.hold).toMatch(/hai góc/i);
  });

  test("the 'one' hold warns that two right corners do not count", () => {
    expect(place().cases.find((c) => c.id === "one")!.hold).toMatch(/hai góc/i);
  });
});
