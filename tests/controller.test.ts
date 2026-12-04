import { createCaseController, type View } from "../src/cube/controller";
import type { StepCmd } from "../src/cube/stepper";
import { parseAlg } from "../src/cube/moves";

function fakeView() {
  const shown: StepCmd[] = [];
  const view: View = { show: (c) => void shown.push(c), resetView: () => {} };
  return { view, shown };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("double tap on next during the repeat intro starts only once", async () => {
  const { view, shown } = fakeView();
  const c = createCaseController(parseAlg("R U R' U'"), view);
  c.next({ introMs: 2200 });
  c.next({ introMs: 2200 });
  await vi.advanceTimersByTimeAsync(5000);
  expect(c.index()).toBe(1);
  expect(shown.filter((s) => s.animate)).toEqual([{ setupMoves: "", animate: "R" }]);
});

test("prev or reset during the intro cancels the pending start", async () => {
  const { view } = fakeView();
  const c = createCaseController(parseAlg("R U"), view);
  c.next({ introMs: 2200 });
  c.reset();
  await vi.advanceTimersByTimeAsync(5000);
  expect(c.index()).toBe(0);
});

test("destroy cancels the pending start and stops notifying", async () => {
  const { view, shown } = fakeView();
  const c = createCaseController(parseAlg("R U"), view);
  const seen: number[] = [];
  c.onIndex((i) => seen.push(i));
  c.next({ introMs: 2200 });
  c.destroy();
  await vi.advanceTimersByTimeAsync(5000);
  expect(seen).toEqual([]);
  expect(shown).toEqual([]);
});

test("playAll waits longer for double turns and can be interrupted", async () => {
  const { view, shown } = fakeView();
  const c = createCaseController(parseAlg("F2 R"), view);
  void c.playAll();
  expect(c.index()).toBe(1); // F2 started
  await vi.advanceTimersByTimeAsync(1500); // a double turn takes 1500 ms
  expect(c.index()).toBe(1);
  await vi.advanceTimersByTimeAsync(300);
  expect(c.index()).toBe(2);
  expect(shown.at(-1)).toEqual({ setupMoves: "F2", animate: "R" });
});

test("a tap during playAll stops it", async () => {
  const { view } = fakeView();
  const c = createCaseController(parseAlg("R U R' U'"), view);
  void c.playAll();
  c.prev();
  await vi.advanceTimersByTimeAsync(10000);
  expect(c.index()).toBe(0);
});

test("jumpTo cancels a running playAll and shows the chosen move", async () => {
  const { view, shown } = fakeView();
  const c = createCaseController(parseAlg("R U R' U'"), view);
  void c.playAll();
  c.jumpTo(3);
  await vi.advanceTimersByTimeAsync(10000);
  expect(c.index()).toBe(3);
  expect(shown.at(-1)).toEqual({ setupMoves: "R U", animate: "R'" });
});

test("playAll({to}) stops at to", async () => {
  const { view } = fakeView();
  const c = createCaseController(parseAlg("R U R' U' U R U' R'"), view);
  void c.playAll({ to: 4 });
  await vi.advanceTimersByTimeAsync(20000);
  expect(c.index()).toBe(4);
});

test("playAll({to}) from index >= to starts again at 0", async () => {
  const { view, shown } = fakeView();
  const c = createCaseController(parseAlg("R U R' U' U R U' R'"), view);
  c.jumpTo(6);
  shown.length = 0;
  void c.playAll({ to: 4 });
  await vi.advanceTimersByTimeAsync(20000);
  expect(shown[0]).toEqual({ setupMoves: "", animate: null });
  expect(c.index()).toBe(4);
});

test("busy() is true during an animated move and false after it", async () => {
  const { view } = fakeView();
  const c = createCaseController(parseAlg("R U"), view);
  expect(c.busy()).toBe(false);
  c.next();
  expect(c.busy()).toBe(true);
  await vi.advanceTimersByTimeAsync(1000);
  expect(c.busy()).toBe(false);
  c.prev();
  expect(c.busy()).toBe(false);
});
