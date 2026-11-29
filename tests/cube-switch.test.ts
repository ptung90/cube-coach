// @vitest-environment jsdom
import { createStore } from "../src/store";
import type { Deps } from "../src/ui";
import type { Route } from "../src/router";
import type { CubeKind } from "../src/cube/kind";
import { parseAlg } from "../src/cube/moves";

const plays: string[] = [];
vi.mock("../src/cube/intro-player", () => ({
  mountIntroPlayer: () => ({
    play: async (alg: string) => void plays.push(alg),
    reset: () => {},
    turn: () => {},
    setFocus: () => {},
    resetView: () => {},
    done: () => "",
    destroy: () => {},
  }),
}));
vi.mock("../src/cube/player", () => ({
  mountCasePlayer: (_host: HTMLElement, opts: { alg: string }) => ({
    moves: parseAlg(opts.alg),
    index: () => 0,
    onIndex: () => {},
    next: () => {},
    prev: () => {},
    reset: () => {},
    jumpTo: () => {},
    playAll: async () => {},
    resetView: () => {},
    setMirror: () => {},
    destroy: () => {},
  }),
}));
vi.mock("../src/cube/thumb", () => ({ createThumb: () => document.createElement("div"), VIEW: { latitude: 30, longitude: 30 } }));

const { renderLayers } = await import("../src/screens/layers");
const { renderSteps } = await import("../src/screens/steps");
const { renderCases } = await import("../src/screens/cases");
const { renderCase } = await import("../src/screens/case");
const { renderIntro } = await import("../src/screens/intro");
const { renderChildren } = await import("../src/screens/children");
const { getLesson } = await import("../src/data/lesson");

function makeDeps() {
  const routes: Route[] = [];
  const store = createStore(null);
  const deps: Deps = {
    store,
    speech: { available: async () => true, unlock() {}, speak() {}, cancel() {}, setEnabled() {}, isEnabled: () => true, diagnostics: () => ({ clips: 0, enabled: true }) },
    navigate: (r) => void routes.push(r),
  };
  return { deps, routes, store, child: store.addChild("Bin", "🐯") };
}

beforeEach(() => {
  vi.useFakeTimers();
  plays.length = 0;
  document.body.innerHTML = "";
});
afterEach(() => vi.useRealTimers());

/** Render a screen into a fresh root and tap all of its buttons (except the 3×3 | 2×2 switch). */
function tapAll(render: (root: HTMLElement) => unknown) {
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  render(root);
  for (const b of [...root.querySelectorAll("button")]) {
    if (b.closest(".cube-switch") || b.classList.contains("sound-toggle")) continue;
    b.click();
  }
}

function sweepRoutes(cube: CubeKind): Route[] {
  const { deps, routes, child } = makeDeps();
  const id = child.id;
  tapAll((root) => renderLayers(root, deps, id, cube));
  for (let n = 1; n <= (cube === "2x2" ? 4 : 5); n++) tapAll((root) => renderIntro(root, deps, id, n, cube));
  for (const layer of getLesson(cube).layers) {
    tapAll((root) => renderSteps(root, deps, id, layer.id, cube));
    for (const step of layer.steps) {
      tapAll((root) => renderCases(root, deps, id, layer.id, step.id, cube));
      for (const c of step.cases) tapAll((root) => renderCase(root, deps, id, layer.id, step.id, c.id, cube));
    }
  }
  return routes;
}

const childScoped = (r: Route) => r.name !== "children" && r.name !== "debug";

test("every link on a 2x2 screen stays on the 2x2", () => {
  const routes = sweepRoutes("2x2").filter(childScoped);
  expect(routes.length).toBeGreaterThan(20);
  expect(routes.filter((r) => !("cube" in r) || r.cube !== "2x2")).toEqual([]);
});

test("links on 3x3 screens never carry a cube field", () => {
  const routes = sweepRoutes("3x3").filter(childScoped);
  expect(routes.length).toBeGreaterThan(20);
  expect(routes.filter((r) => "cube" in r)).toEqual([]);
});

test("the 3×3 | 2×2 switch changes cube and the choice is remembered", () => {
  const { deps, routes, store, child } = makeDeps();
  const root = document.createElement("div");
  renderLayers(root, deps, child.id);
  const buttons = [...root.querySelectorAll(".cube-switch button")] as HTMLButtonElement[];
  expect(buttons.map((b) => b.textContent)).toEqual(["▦ 3×3", "▪ 2×2"]);
  expect(buttons[0].classList.contains("on")).toBe(true);
  buttons[1].click();
  expect(routes.at(-1)).toEqual({ name: "layers", childId: child.id, cube: "2x2" });
  renderLayers(root, deps, child.id, "2x2");
  expect(store.lastCube(child.id)).toBe("2x2");
  expect(root.querySelector(".cube-switch .on")?.textContent).toBe("▪ 2×2");
});

test("tapping a person opens the cube they used last", () => {
  const { deps, routes, store, child } = makeDeps();
  store.setLastCube(child.id, "2x2");
  const root = document.createElement("div");
  renderChildren(root, deps);
  (root.querySelector(".kid") as HTMLButtonElement).click();
  expect(routes.at(-1)).toEqual({ name: "layers", childId: child.id, cube: "2x2" });
});

test("2x2 intro card 1: an early replay tap gives exactly one play of R U", async () => {
  const { deps, child } = makeDeps();
  const root = document.createElement("div");
  renderIntro(root, deps, child.id, 1, "2x2");
  await vi.advanceTimersByTimeAsync(100);
  [...root.querySelectorAll("button")].find((b) => b.textContent?.includes("Xem lại"))!.click();
  await vi.advanceTimersByTimeAsync(3000);
  expect(plays).toEqual(["R U"]);
});

test("2x2 intro shows 4 dots and the last card starts 2x2 layer 1", () => {
  const { deps, routes, child } = makeDeps();
  const root = document.createElement("div");
  renderIntro(root, deps, child.id, 4, "2x2");
  expect(root.querySelectorAll(".intro-dot")).toHaveLength(4);
  [...root.querySelectorAll("button")].find((b) => b.textContent?.includes("Bắt đầu Tầng 1"))!.click();
  expect(routes.at(-1)).toEqual({ name: "cases", childId: child.id, layerId: "layer-1", stepId: "white-corners", cube: "2x2" });
});
