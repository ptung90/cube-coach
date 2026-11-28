import { createIntroDriver } from "../src/cube/intro-player";
import { parseAlg } from "../src/cube/moves";

type Cmd = { setup: string; animate: string | null };
const [R, U, F, L, D] = parseAlg("R U F L D");

function make() {
  const cmds: Cmd[] = [];
  const d = createIntroDriver({ show: (c) => cmds.push(c) });
  return { d, cmds };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("turn animates one move from the current state and remembers it", () => {
  const { d, cmds } = make();
  d.turn(R);
  d.turn(U);
  expect(cmds.at(-1)).toEqual({ setup: "R", animate: "U" });
  expect(d.done()).toBe("R U");
});

test("fast repeated turns keep every move in order", () => {
  const { d } = make();
  for (const m of [R, U, F, L, D]) d.turn(m);
  expect(d.done()).toBe("R U F L D");
});

test("play animates each move in turn, then resolves", async () => {
  const { d, cmds } = make();
  const p = d.play("R U");
  expect(cmds.at(-1)).toEqual({ setup: "", animate: "R" });
  await vi.advanceTimersByTimeAsync(1250);
  expect(cmds.at(-1)).toEqual({ setup: "R", animate: "U" });
  await vi.advanceTimersByTimeAsync(1250);
  await p;
  expect(d.done()).toBe("R U");
});

test("reset during play stops it and shows the solved cube", async () => {
  const { d, cmds } = make();
  const p = d.play("R U F");
  await vi.advanceTimersByTimeAsync(500);
  d.reset();
  const n = cmds.length;
  expect(cmds.at(-1)).toEqual({ setup: "", animate: null });
  await vi.advanceTimersByTimeAsync(5000);
  await p;
  expect(cmds.length).toBe(n);
  expect(d.done()).toBe("");
});

test("destroy during play leaves nothing running", async () => {
  const { d, cmds } = make();
  void d.play("R U F");
  d.destroy();
  const n = cmds.length;
  await vi.advanceTimersByTimeAsync(5000);
  expect(cmds.length).toBe(n);
});
