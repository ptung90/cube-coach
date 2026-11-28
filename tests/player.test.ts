import { createStepper, type StepCmd } from "../src/cube/stepper";
import { parseAlg } from "../src/cube/moves";
import { applyFromStart } from "../src/cube/pattern";

const moves = parseAlg("R U R' U'");
const cmdAlg = (c: StepCmd) => [c.setupMoves, c.animate ?? ""].join(" ").trim();

test("walks forward and back within bounds", () => {
  const s = createStepper(moves);
  expect(s.index()).toBe(0);
  expect(s.canPrev()).toBe(false);
  expect(s.prev()).toBeNull();
  expect(s.next()).toEqual({ setupMoves: "", animate: "R" });
  expect(s.next()).toEqual({ setupMoves: "R", animate: "U" });
  s.next();
  expect(s.next()).toEqual({ setupMoves: "R U R'", animate: "U'" });
  expect(s.index()).toBe(4);
  expect(s.canNext()).toBe(false);
  expect(s.next()).toBeNull();
  expect(s.prev()).toEqual({ setupMoves: "R U R'", animate: null });
  expect(s.index()).toBe(3);
  expect(s.reset()).toEqual({ setupMoves: "", animate: null });
  expect(s.index()).toBe(0);
});

test("random next/prev keeps index and shown state consistent", async () => {
  const s = createStepper(moves);
  let seed = 42;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  let last: StepCmd = s.reset();
  for (let i = 0; i < 20; i++) {
    const c = rand() < 0.6 ? s.next() : s.prev();
    if (c) last = c;
    expect(s.index()).toBeGreaterThanOrEqual(0);
    expect(s.index()).toBeLessThanOrEqual(4);
    const shown = await applyFromStart(cmdAlg(last));
    const expected = await applyFromStart(moves.slice(0, s.index()).map((m) => m.text).join(" "));
    expect(shown.isIdentical(expected)).toBe(true);
  }
});

test("jumpTo(n) replays move n from the state just before it", () => {
  const s = createStepper(moves);
  s.next(); s.next(); s.next(); s.next();
  expect(s.jumpTo(2)).toEqual({ setupMoves: "R", animate: "U" });
  expect(s.index()).toBe(2);
  expect(s.jumpTo(0)).toEqual({ setupMoves: "", animate: null });
  expect(s.index()).toBe(0);
  expect(s.jumpTo(9)).toBeNull();
  expect(s.index()).toBe(0);
});
