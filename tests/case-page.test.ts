// @vitest-environment jsdom
import { createStore } from "../src/store";
import type { Deps } from "../src/ui";
import { parseAlg, invertAlg, type Move } from "../src/cube/moves";
import type { PieceRef } from "../src/cube/pieces";

type FakePlayer = {
  moves: Move[];
  plays: ({ to?: number } | undefined)[];
  marks: PieceRef[][];
  fire(i: number, still?: boolean): void;
  pick(p: PieceRef | Promise<PieceRef>): void;
};
const g = globalThis as unknown as { __player: FakePlayer };

vi.mock("../src/cube/player", () => ({
  mountCasePlayer: (_host: HTMLElement, opts: { alg: string }) => {
    const listeners: ((i: number, m: Move | null) => void)[] = [];
    const picks: ((p: Promise<PieceRef>) => void)[] = [];
    let i = 0;
    const p = {
      moves: parseAlg(opts.alg),
      plays: [] as ({ to?: number } | undefined)[],
      marks: [] as PieceRef[][],
      index: () => i,
      onIndex: (cb: (i: number, m: Move | null) => void) => void listeners.push(cb),
      next() {},
      prev() {},
      reset() {},
      jumpTo() {},
      playAll: async (o?: { to?: number }) => void p.plays.push(o),
      busy: () => false,
      resetView() {},
      setMirror() {},
      setMarks: (m: PieceRef[]) => void p.marks.push(m),
      onPick: (cb: (p: Promise<PieceRef>) => void) => void picks.push(cb),
      destroy() {},
      fire(n: number, still = false) {
        i = n;
        for (const l of listeners) l(n, n && !still ? p.moves[n - 1] : null);
      },
      pick(piece: PieceRef | Promise<PieceRef>) {
        for (const c of picks) c(Promise.resolve(piece));
      },
    };
    (globalThis as unknown as { __player: unknown }).__player = p;
    return p;
  },
}));
vi.mock("../src/cube/thumb", () => ({ createThumb: () => document.createElement("div"), VIEW: { latitude: 30, longitude: 30 } }));

const { renderCase } = await import("../src/screens/case");
const { getLesson, caseSetup } = await import("../src/data/lesson");
const { suggestPieces } = await import("../src/cube/marks");
const { moveSay } = await import("../src/voice/phrases");
const { moveLabelVi } = await import("../src/cube/moves");
const { moveMs } = await import("../src/cube/controller");

function makeDeps() {
  const store = createStore(null);
  const speak = vi.fn();
  const deps: Deps = {
    store,
    speech: { available: async () => true, unlock() {}, speak, cancel() {}, setEnabled() {}, isEnabled: () => true, diagnostics: () => ({ clips: 0, enabled: true }) },
    navigate: () => {},
  };
  return { deps, store, speak, child: store.addChild("Bin", "🐯") };
}

/** The first case of a course (or the one named), rendered on a fresh page. */
function open(method: "basic" | "cfop" = "basic", name?: string) {
  const { deps, store, speak, child } = makeDeps();
  const layers = getLesson("3x3", method).layers;
  const all = layers.flatMap((layer) => layer.steps.flatMap((step) => step.cases.map((c) => ({ layer, step, c }))));
  const { layer, step, c } = name ? all.find((x) => x.c.name === name)! : all[0];
  const root = document.createElement("div");
  renderCase(root, deps, child.id, layer.id, step.id, c.id, "3x3", method);
  return { root, deps, store, speak, child, step, c, n: parseAlg(c.alg).length, player: g.__player };
}
const flush = () => new Promise((r) => setTimeout(r, 0));
afterEach(() => vi.useRealTimers());
const texts = (els: Iterable<Element>) => [...els].map((e) => e.textContent);

test("reverse row shows the inverse formula after a ↩ Ngược label, locked until the formula is done", () => {
  const { root, c } = open();
  const rev = root.querySelector(".strip-reverse")!;
  expect(rev.querySelector(".strip-label")?.textContent).toBe("↩ Ngược");
  expect(texts(rev.querySelectorAll(".chip"))).toEqual(parseAlg(invertAlg(c.alg)).map((m) => m.text));
  expect(rev.classList.contains("locked")).toBe(true);
  expect([...rev.querySelectorAll<HTMLButtonElement>(".chip")].every((b) => b.disabled)).toBe(true);
});

test("at the end of the formula the reverse row unlocks and the next-case button shows", () => {
  const { root, player, n } = open("cfop", "F2L 1");
  const rev = root.querySelector(".strip-reverse")!;
  expect(root.querySelector<HTMLElement>(".next-case")!.hidden).toBe(true);
  player.fire(n);
  expect(rev.classList.contains("locked")).toBe(false);
  expect([...rev.querySelectorAll<HTMLButtonElement>(".chip")].some((b) => b.disabled)).toBe(false);
  expect(root.querySelector<HTMLElement>(".next-case")!.hidden).toBe(false);
  player.fire(n + 1);
  expect(root.querySelector<HTMLElement>(".next-case")!.hidden).toBe(false);
});

test("▶ inside the reverse row plays to 2n; at n it replays the formula", () => {
  const { root, player, n } = open("cfop", "F2L 1");
  const play = root.querySelector<HTMLButtonElement>('[aria-label="Phát hết"]')!;
  player.fire(n + 1);
  play.click();
  expect(player.plays.at(-1)?.to).toBe(2 * n);
  player.fire(n);
  play.click();
  expect(player.plays.at(-1)?.to).toBe(n);
});

test("the last reverse move shows its arrow, then the panel says Về lại hình ban đầu; ⏭ is off", async () => {
  vi.useFakeTimers();
  const { root, player, n } = open();
  player.fire(2 * n);
  const last = player.moves[2 * n - 1];
  expect(root.querySelector(".big-label")?.textContent).toBe(moveLabelVi(last));
  await vi.advanceTimersByTimeAsync(moveMs(last));
  expect(root.querySelector(".big-label")?.textContent).toBe("Về lại hình ban đầu");
  player.fire(2 * n - 1, true);
  player.fire(2 * n, true);
  expect(root.querySelector(".big-label")?.textContent).toBe("Về lại hình ban đầu");
  vi.useRealTimers();
  expect(root.querySelector<HTMLButtonElement>('[aria-label="Nước tiếp theo"]')!.disabled).toBe(true);
  player.fire(n);
  expect(root.querySelector<HTMLButtonElement>('[aria-label="Nước tiếp theo"]')!.disabled).toBe(false);
});

test("💡 on marks the suggestion, off clears it, and the choice is remembered on the next case", async () => {
  const { root, player, store, deps, child, step, c } = open("cfop", "T-perm");
  const pill = root.querySelector<HTMLButtonElement>(".hint-toggle")!;
  expect(pill.textContent).toBe("💡 Gợi ý: tắt");
  pill.click();
  await flush();
  const expected = await suggestPieces(caseSetup(c), c.goal ?? step.goal);
  expect(expected).toHaveLength(4);
  expect(pill.textContent).toBe("💡 Gợi ý: bật");
  expect(player.marks.at(-1)).toEqual(expected);
  expect(store.hintOn()).toBe(true);
  pill.click();
  await flush();
  expect(player.marks.at(-1)).toEqual([]);
  pill.click();
  await flush();
  // another case opens with its own suggestion
  const layer = getLesson("3x3", "cfop").layers.find((l) => l.id === "pll")!;
  const h = layer.steps.flatMap((s) => s.cases.map((x) => ({ s, x }))).find((y) => y.x.name === "H-perm")!;
  renderCase(document.createElement("div"), deps, child.id, "pll", h.s.id, h.x.id, "3x3", "cfop");
  await flush();
  expect(g.__player.marks.at(-1)).toEqual(await suggestPieces(caseSetup(h.x), h.x.goal ?? h.s.goal));
});

test("a pick toggles that piece's mark", async () => {
  const { player } = open();
  const piece: PieceRef = { orbit: "CORNERS", index: 2 };
  player.pick(piece);
  await flush();
  expect(player.marks.at(-1)).toEqual([piece]);
  player.pick({ orbit: "EDGES", index: 2 });
  await flush();
  expect(player.marks.at(-1)).toEqual([piece, { orbit: "EDGES", index: 2 }]);
  player.pick(piece);
  await flush();
  expect(player.marks.at(-1)).toEqual([{ orbit: "EDGES", index: 2 }]);
});

test("the formula's last move is praised; reverse moves are spoken plainly", () => {
  const { player, speak, n } = open();
  player.fire(n);
  expect(speak).toHaveBeenLastCalledWith(moveSay(player.moves[n - 1], true));
  player.fire(2 * n);
  expect(speak).toHaveBeenLastCalledWith(moveSay(player.moves[2 * n - 1], false));
});

test("the ready panel counts the formula's moves, not the reverse ones", () => {
  const { root, n } = open("cfop", "T-perm");
  expect(root.querySelector(".big-notation")?.textContent).toBe(`${n} nước`);
});

test("a tap made while 💡 is still working out its suggestion is kept on top of it", async () => {
  const { root, player, step, c } = open("cfop", "T-perm");
  const extra: PieceRef = { orbit: "EDGES", index: 0 };
  root.querySelector<HTMLButtonElement>(".hint-toggle")!.click();
  player.pick(extra);
  await flush();
  await flush();
  const expected = await suggestPieces(caseSetup(c), c.goal ?? step.goal);
  expect(expected).not.toContainEqual(extra);
  expect(player.marks.at(-1)).toEqual([...expected, extra]);
});

test("a tap still being looked up when 💡 is turned off does not come back after the clear", async () => {
  const { root, player } = open("cfop", "T-perm");
  const pill = root.querySelector<HTMLButtonElement>(".hint-toggle")!;
  pill.click();
  await flush();
  let found!: (p: PieceRef) => void;
  player.pick(new Promise<PieceRef>((r) => (found = r)));
  pill.click();
  found({ orbit: "EDGES", index: 0 });
  await flush();
  await flush();
  expect(player.marks.at(-1)).toEqual([]);
});
