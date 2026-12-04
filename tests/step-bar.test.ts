// @vitest-environment jsdom
import { createStore } from "../src/store";
import type { Deps } from "../src/ui";
import type { Route } from "../src/router";
import type { CubeKind, Method } from "../src/cube/kind";
import { parseAlg } from "../src/cube/moves";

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
vi.mock("../src/cube/thumb", () => ({
  createThumb: (setup: string) => {
    const d = document.createElement("div");
    d.className = "thumb";
    d.dataset.setup = setup;
    return d;
  },
  VIEW: { latitude: 30, longitude: 30 },
}));

const { stepBar } = await import("../src/screens/step-bar");
const { renderSteps } = await import("../src/screens/steps");
const { renderCases } = await import("../src/screens/cases");
const { renderCase } = await import("../src/screens/case");
const { getLesson, findStep, caseSetup } = await import("../src/data/lesson");
const { header } = await import("../src/ui");

function makeDeps() {
  const routes: Route[] = [];
  const store = createStore(null);
  const deps: Deps = {
    store,
    speech: { available: async () => true, unlock() {}, speak() {}, cancel() {}, setEnabled() {}, isEnabled: () => true, diagnostics: () => ({ clips: 0, enabled: true }) },
    navigate: (r) => void routes.push(r),
  };
  return { deps, routes, child: store.addChild("Bin", "🐯") };
}
const texts = (root: Element, sel: string) => [...root.querySelectorAll(sel)].map((b) => b.textContent);
const click = (root: Element, sel: string, text: string) =>
  ([...root.querySelectorAll(sel)] as HTMLButtonElement[]).find((b) => b.textContent === text)!.click();

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("lists the course's layers and the current layer's steps, current ones highlighted", () => {
  const { deps, child } = makeDeps();
  const bar = stepBar(deps, child.id, "3x3", "basic", "layer-3", "yellow-edges");
  expect(bar.tagName).toBe("NAV");
  expect(bar.getAttribute("aria-label")).toBe("Các bước");
  expect(texts(bar, ".step-bar-layers button")).toEqual(["Tầng 1", "Tầng 2", "Tầng 3"]);
  expect(bar.querySelector(".step-bar-layers .on")?.textContent).toBe("Tầng 3");
  expect(bar.querySelector(".step-bar-layers .on")?.getAttribute("aria-pressed")).toBe("true");
  expect(bar.querySelectorAll(".step-bar-steps button")).toHaveLength(4);
  expect(bar.querySelector(".step-bar-steps .on")?.textContent).toBe(findStep("layer-3", "yellow-edges")!.title);
});

test("a layer chip switches the second row without navigating", () => {
  const { deps, routes, child } = makeDeps();
  const bar = stepBar(deps, child.id, "3x3", "basic", "layer-3", "yellow-edges");
  click(bar, ".step-bar-layers button", "Tầng 1");
  expect(routes).toEqual([]);
  expect(texts(bar, ".step-bar-steps button")).toEqual(getLesson().layers[0].steps.map((s) => s.title));
  expect(bar.querySelector(".step-bar-steps .on")).toBeNull();
  expect(bar.querySelector(".step-bar-layers .on")?.textContent).toBe("Tầng 1");
});

test("a step chip opens that step's cases in the same course", () => {
  const { deps, routes, child } = makeDeps();
  const bar = stepBar(deps, child.id, "3x3", "cfop2", "layer-1", "daisy");
  click(bar, ".step-bar-layers button", getLesson("3x3", "cfop2").layers[2].title);
  (bar.querySelector(".step-bar-steps button") as HTMLButtonElement).click();
  expect(routes).toEqual([{ name: "cases", childId: child.id, layerId: "oll2", stepId: "oll-cross", method: "cfop2" }]);
});

test("the current step is centred in its row without scrolling the page", () => {
  const { deps, child } = makeDeps();
  const spy = vi.fn();
  Element.prototype.scrollIntoView = spy;
  const rect = Element.prototype.getBoundingClientRect;
  const width = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth")!;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const box = this.classList.contains("step-bar-steps") ? { left: 10, width: 300 } : this.classList.contains("on") ? { left: 500 - (this.parentElement?.scrollLeft ?? 0), width: 100 } : { left: 0, width: 0 };
    return { ...box, right: box.left + box.width, top: 0, bottom: 0, height: 0, x: box.left, y: 0, toJSON: () => box } as DOMRect;
  };
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get(this: Element) { return this.classList.contains("step-bar-steps") ? 300 : 0; } });
  try {
    const root = document.createElement("div");
    document.body.replaceChildren(root);
    renderCases(root, deps, child.id, "layer-3", "yellow-edges");
    vi.runAllTimers();
    expect(spy).not.toHaveBeenCalled();
    // chip centre (500 - 10 + 50) minus half the row (150)
    expect(root.querySelector<HTMLElement>(".step-bar-steps")!.scrollLeft).toBe(390);
  } finally {
    Element.prototype.getBoundingClientRect = rect;
    Object.defineProperty(Element.prototype, "clientWidth", width);
  }
});

/** Fake layout: the step row is 300px wide at x=10; the current chip, 100px wide, sits at x=500 before the row scrolls. */
function withRects(run: () => void) {
  const rect = Element.prototype.getBoundingClientRect;
  const width = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth")!;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const box = this.classList.contains("step-bar-steps") ? { left: 10, width: 300 } : this.classList.contains("on") ? { left: 500 - (this.parentElement?.scrollLeft ?? 0), width: 100 } : { left: 0, width: 0 };
    return { ...box, right: box.left + box.width, top: 0, bottom: 0, height: 0, x: box.left, y: 0, toJSON: () => box } as DOMRect;
  };
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get(this: Element) { return this.classList.contains("step-bar-steps") ? 300 : 0; } });
  try {
    run();
  } finally {
    Element.prototype.getBoundingClientRect = rect;
    Object.defineProperty(Element.prototype, "clientWidth", width);
  }
}

test("switching to another layer starts its row at the beginning; switching back centres the current step again", () => {
  const { deps, child } = makeDeps();
  withRects(() => {
    const root = document.createElement("div");
    document.body.replaceChildren(root);
    renderCases(root, deps, child.id, "layer-3", "yellow-edges");
    vi.runAllTimers();
    const row = root.querySelector<HTMLElement>(".step-bar-steps")!;
    const [, l2, l3] = root.querySelectorAll<HTMLButtonElement>(".step-bar-layers button");
    l2.click();
    expect(row.scrollLeft).toBe(0);
    l3.click();
    expect(row.scrollLeft).toBe(390);
  });
});

test("CFOP đủ step cards show each group's first case, not a solved cube", () => {
  const { deps, child } = makeDeps();
  const root = document.createElement("div");
  renderSteps(root, deps, child.id, "oll", "3x3", "cfop");
  const oll = getLesson("3x3", "cfop").layers.find((l) => l.id === "oll")!;
  const setups = [...root.querySelectorAll<HTMLElement>(".card .thumb")].map((t) => t.dataset.setup);
  expect(setups).toEqual(oll.steps.map((st) => caseSetup(st.cases[0])));
});

test("other courses keep the solved step pictures", () => {
  const { deps, child } = makeDeps();
  const root = document.createElement("div");
  renderSteps(root, deps, child.id, "layer-3");
  expect(new Set([...root.querySelectorAll<HTMLElement>(".card .thumb")].map((t) => t.dataset.setup))).toEqual(new Set([""]));
});

test("header: the Vietnamese gloss after the dot is its own span (hidden on phones); the text is unchanged", () => {
  const h1 = header("14. Knight move · Mã nhảy", null).querySelector("h1")!;
  expect(h1.textContent).toBe("14. Knight move · Mã nhảy");
  expect(h1.querySelector(".gloss")?.textContent).toBe(" · Mã nhảy");
  expect(header("OLL 21 (H)", null).querySelector(".gloss")).toBeNull();
});

const COURSES: [CubeKind, Method][] = [["3x3", "basic"], ["3x3", "cfop2"], ["3x3", "cfop"], ["2x2", "basic"]];
test.each(COURSES)("every screen of %s/%s shows the bar under the header", (cube, method) => {
  const { deps, child } = makeDeps();
  const layer = getLesson(cube, method).layers[0];
  const step = layer.steps[0];
  const root = document.createElement("div");
  const barAfterHeader = () => root.querySelector("header + nav.step-bar") !== null;
  renderSteps(root, deps, child.id, layer.id, cube, method);
  expect(barAfterHeader()).toBe(true);
  renderCases(root, deps, child.id, layer.id, step.id, cube, method);
  expect(barAfterHeader()).toBe(true);
  renderCase(root, deps, child.id, layer.id, step.id, step.cases[0].id, cube, method);
  expect(barAfterHeader()).toBe(true);
});

test("CFOP đủ chips use the standard name", () => {
  const { deps, child } = makeDeps();
  const bar = stepBar(deps, child.id, "3x3", "cfop", "layer-1", "daisy");
  expect(texts(bar, ".step-bar-layers button")[0]).toBe("Cross");
  expect(texts(bar, ".step-bar-steps button")).toEqual(["Daisy", "Cross"]);
});

describe("the case screen's next button", () => {
  /** Render a case with a player that reports the formula finished, and return the next-case button. */
  function doneCase(method: Method, layerId: string, stepId: string, caseId: string) {
    const { deps, routes, child } = makeDeps();
    const root = document.createElement("div");
    renderCase(root, deps, child.id, layerId, stepId, caseId, "3x3", method);
    const btn = root.querySelector(".next-case") as HTMLButtonElement | null;
    return { btn, routes, root, childId: child.id };
  }
  test("Cơ bản: a case without next shows no Bước tiếp", () => {
    const step = findStep("layer-2", "middle-edges")!;
    const c = step.cases.find((x) => !x.next)!;
    expect(doneCase("basic", "layer-2", "middle-edges", c.id).btn).toBeNull();
  });
  test("CFOP đủ: the last case of a step offers the next step", () => {
    const daisy = getLesson("3x3", "cfop").layers[0].steps[0];
    const { btn, routes, childId } = doneCase("cfop", "layer-1", "daisy", daisy.cases.at(-1)!.id);
    expect(btn?.textContent).toBe("Bước tiếp: Cross · Dấu cộng trắng ›");
    btn!.click();
    expect(routes.at(-1)).toEqual({ name: "cases", childId, layerId: "layer-1", stepId: "white-cross", method: "cfop" });
  });
  test("CFOP đủ: other cases offer the next case", () => {
    const daisy = getLesson("3x3", "cfop").layers[0].steps[0];
    const { btn } = doneCase("cfop", "layer-1", "daisy", daisy.cases[0].id);
    expect(btn?.textContent).toBe(`Tiếp: ${daisy.cases[1].name} ›`);
  });
  test("CFOP đủ: the next button heads the side column, so it is in view without scrolling", () => {
    const daisy = getLesson("3x3", "cfop").layers[0].steps[0];
    const { root } = doneCase("cfop", "layer-1", "daisy", daisy.cases[0].id);
    expect(root.querySelector(".case-side")!.firstElementChild!.classList.contains("next-case")).toBe(true);
  });
  test("Cơ bản: the next button stays under the controls", () => {
    const step = findStep("layer-2", "middle-edges")!;
    const c = step.cases.find((x) => x.next)!;
    const { btn } = doneCase("basic", "layer-2", "middle-edges", c.id);
    expect(btn!.previousElementSibling!.classList.contains("controls")).toBe(true);
  });
});
