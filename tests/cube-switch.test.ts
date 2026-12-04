// @vitest-environment jsdom
import { createStore } from "../src/store";
import type { Deps } from "../src/ui";
import type { Route } from "../src/router";
import type { CubeKind, Method } from "../src/cube/kind";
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
    setMarks: () => {},
    onPick: () => {},
    busy: () => false,
    destroy: () => {},
  }),
}));
const thumbCalls: unknown[][] = [];
vi.mock("../src/cube/thumb", () => ({
  createThumb: (...a: unknown[]) => {
    thumbCalls.push(a);
    return document.createElement("div");
  },
  VIEW: { latitude: 30, longitude: 30 },
}));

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

/** Render a screen into a fresh root and tap all of its buttons (except the cube and method switches). */
function tapAll(render: (root: HTMLElement) => unknown) {
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  render(root);
  for (const b of [...root.querySelectorAll("button")]) {
    if (b.closest(".cube-switch") || b.closest(".method-switch") || b.classList.contains("sound-toggle")) continue;
    b.click();
  }
}

function sweepRoutes(cube: CubeKind, method: Method = "basic"): Route[] {
  const { deps, routes, child } = makeDeps();
  const id = child.id;
  tapAll((root) => renderLayers(root, deps, id, cube, method));
  for (let n = 1; n <= (cube === "2x2" ? 4 : 5); n++) tapAll((root) => renderIntro(root, deps, id, n, cube, method));
  for (const layer of getLesson(cube, method).layers) {
    tapAll((root) => renderSteps(root, deps, id, layer.id, cube, method));
    for (const step of layer.steps) {
      tapAll((root) => renderCases(root, deps, id, layer.id, step.id, cube, method));
      for (const c of step.cases) tapAll((root) => renderCase(root, deps, id, layer.id, step.id, c.id, cube, method));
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

test("links on basic 3x3 screens never carry a cube or method field", () => {
  const routes = sweepRoutes("3x3").filter(childScoped);
  expect(routes.length).toBeGreaterThan(20);
  expect(routes.filter((r) => "cube" in r || "method" in r)).toEqual([]);
});

test("every link on a CFOP đủ screen stays in CFOP đủ", () => {
  const routes = sweepRoutes("3x3", "cfop").filter(childScoped);
  expect(routes.length).toBeGreaterThan(5);
  expect(routes.filter((r) => "cube" in r || !("method" in r) || r.method !== "cfop")).toEqual([]);
});

test("every link on a CFOP dễ screen stays in CFOP dễ", () => {
  const routes = sweepRoutes("3x3", "cfop2").filter(childScoped);
  expect(routes.length).toBeGreaterThan(30);
  expect(routes.filter((r) => "cube" in r || !("method" in r) || r.method !== "cfop2")).toEqual([]);
});

describe("method switch", () => {
  const methodButtons = (root: HTMLElement) => [...root.querySelectorAll(".method-switch button")] as HTMLButtonElement[];

  test("shows on 3×3 only, switches method, and the choice is remembered", () => {
    const { deps, routes, store, child } = makeDeps();
    const root = document.createElement("div");
    renderLayers(root, deps, child.id);
    const buttons = methodButtons(root);
    expect(buttons.map((b) => b.textContent)).toEqual(["Cơ bản", "CFOP dễ", "CFOP đủ"]);
    expect(buttons[0].classList.contains("on")).toBe(true);
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
    buttons[1].click();
    expect(routes.at(-1)).toEqual({ name: "layers", childId: child.id, method: "cfop2" });
    renderLayers(root, deps, child.id, "3x3", "cfop2");
    expect(store.lastMethod(child.id)).toBe("cfop2");
    expect(root.querySelector(".method-switch .on")?.textContent).toBe("CFOP dễ");
    methodButtons(root)[2].click();
    expect(routes.at(-1)).toEqual({ name: "layers", childId: child.id, method: "cfop" });
    renderLayers(root, deps, child.id, "3x3", "cfop");
    expect(store.lastMethod(child.id)).toBe("cfop");
    renderLayers(root, deps, child.id, "2x2");
    expect(root.querySelector(".method-switch")).toBeNull();
  });

  test("from 2×2, the 3×3 button returns to the last 3×3 method", () => {
    const { deps, routes, store, child } = makeDeps();
    store.setLastMethod(child.id, "cfop2");
    const root = document.createElement("div");
    renderLayers(root, deps, child.id, "2x2");
    expect(store.lastMethod(child.id)).toBe("cfop2");
    ([...root.querySelectorAll(".cube-switch button")] as HTMLButtonElement[]).find((b) => b.textContent === "▦ 3×3")!.click();
    expect(routes.at(-1)).toEqual({ name: "layers", childId: child.id, method: "cfop2" });
  });

  test("tapping a person opens their last cube and method", () => {
    const { deps, routes, store, child } = makeDeps();
    store.setLastMethod(child.id, "cfop2");
    const root = document.createElement("div");
    renderChildren(root, deps);
    (root.querySelector(".kid") as HTMLButtonElement).click();
    expect(routes.at(-1)).toEqual({ name: "layers", childId: child.id, method: "cfop2" });
  });

  test("a deep link into a CFOP dễ case does not change the remembered method", () => {
    const { deps, store, child } = makeDeps();
    const root = document.createElement("div");
    renderCases(root, deps, child.id, "oll2", "oll-corners", "3x3", "cfop2");
    renderCase(root, deps, child.id, "oll2", "oll-corners", "sune", "3x3", "cfop2");
    expect(store.lastMethod(child.id)).toBe("basic");
  });

  test("shared layers show the same ⭐ in both methods", () => {
    const { deps, store, child } = makeDeps();
    store.toggleLearned(child.id, "layer-1/daisy/middle");
    const starsOfLayer1 = (method: Method) => {
      const root = document.createElement("div");
      renderLayers(root, deps, child.id, "3x3", method);
      return root.querySelector(".card.layer-1")!.lastElementChild!.textContent;
    };
    expect(starsOfLayer1("cfop2")).toBe(starsOfLayer1("basic"));
    expect(starsOfLayer1("basic")).toMatch(/1/);
  });

  test("CFOP dễ intro ends at its layer 1", () => {
    const { deps, routes, child } = makeDeps();
    const root = document.createElement("div");
    renderIntro(root, deps, child.id, 5, "3x3", "cfop2");
    [...root.querySelectorAll("button")].find((b) => b.textContent?.includes("Bắt đầu Tầng 1"))!.click();
    expect(routes.at(-1)).toEqual({ name: "steps", childId: child.id, layerId: "layer-1", method: "cfop2" });
  });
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

describe("case pictures", () => {
  const tileAndGoalCalls = (method: Method, layerId: string, stepId: string) => {
    const { deps, child } = makeDeps();
    const step = getLesson("3x3", method).layers.find((l) => l.id === layerId)!.steps.find((s) => s.id === stepId)!;
    thumbCalls.length = 0;
    renderCases(document.createElement("div"), deps, child.id, layerId, stepId, "3x3", method);
    return { tiles: thumbCalls.filter((a) => a[1] === step.focus), goal: thumbCalls.filter((a) => a[1] === step.goalShow.focus), step };
  };

  test("OLL/PLL tiles are 2D, the goal picture stays 3D", () => {
    for (const layer of getLesson("3x3", "cfop2").layers.slice(2)) {
      for (const step of layer.steps) {
        const { tiles, goal } = tileAndGoalCalls("cfop2", layer.id, step.id);
        expect(tiles.length).toBe(step.cases.length);
        expect(tiles.every((a) => a[4] === "2d-ll")).toBe(true);
        expect(goal).toHaveLength(1);
        expect(goal[0][4]).not.toBe("2d-ll");
      }
    }
  });

  test("beginner tiles stay 3D", () => {
    for (const step of getLesson().layers[2].steps) {
      const { tiles } = tileAndGoalCalls("basic", "layer-3", step.id);
      expect(tiles.length).toBe(step.cases.length);
      expect(tiles.some((a) => a[4] === "2d-ll")).toBe(false);
    }
  });

  test("the step cards of OLL/PLL use the 2D picture too", () => {
    const { deps, child } = makeDeps();
    thumbCalls.length = 0;
    renderSteps(document.createElement("div"), deps, child.id, "oll2", "3x3", "cfop2");
    expect(thumbCalls.length).toBe(2);
    expect(thumbCalls.every((a) => a[4] === "2d-ll")).toBe(true);
  });
});
