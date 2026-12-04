// @vitest-environment jsdom
import { createStore } from "../src/store";
import type { Deps } from "../src/ui";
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
vi.mock("../src/cube/thumb", () => ({ createThumb: () => document.createElement("div"), VIEW: { latitude: 30, longitude: 30 } }));

const { courseDeps, applyCourseUi, SILENT_SPEECH } = await import("../src/silent");
const { renderCase } = await import("../src/screens/case");
const { renderCases } = await import("../src/screens/cases");
const { getLesson } = await import("../src/data/lesson");

function makeDeps() {
  const store = createStore(null);
  const speak = vi.fn();
  const setEnabled = vi.fn();
  const deps: Deps = {
    store,
    speech: { available: async () => true, unlock() {}, speak, cancel() {}, setEnabled, isEnabled: () => true, diagnostics: () => ({ clips: 0, enabled: true }) },
    navigate: () => {},
  };
  return { deps, store, speak, setEnabled, child: store.addChild("Bin", "🐯") };
}

test("CFOP đủ gets the silent speech; other methods keep the real one", () => {
  const { deps, speak } = makeDeps();
  const d = courseDeps(deps, "cfop");
  expect(d.speech).toBe(SILENT_SPEECH);
  d.speech.speak("x");
  expect(speak).not.toHaveBeenCalled();
  expect(courseDeps(deps, "basic")).toBe(deps);
  expect(courseDeps(deps, "cfop2")).toBe(deps);
});

test("the silent speech is unavailable and never plays", async () => {
  expect(await SILENT_SPEECH.available()).toBe(false);
  expect(SILENT_SPEECH.isEnabled()).toBe(false);
});

test("the app root is marked silent only for CFOP đủ", () => {
  const root = document.createElement("div");
  applyCourseUi(root, "cfop");
  expect(root.classList.contains("silent")).toBe(true);
  applyCourseUi(root, "basic");
  expect(root.classList.contains("silent")).toBe(false);
});

test("leaving CFOP đủ restores voice: a Cơ bản page speaks afterwards, settings untouched", () => {
  const { deps, store, speak, setEnabled, child } = makeDeps();
  const step = getLesson("3x3", "cfop").layers[0].steps[1];
  const root = document.createElement("div");
  const d = courseDeps(deps, "cfop");
  renderCases(root, d, child.id, "layer-1", step.id, "3x3", "cfop");
  renderCase(root, d, child.id, "layer-1", step.id, step.cases[0].id, "3x3", "cfop");
  expect(speak).not.toHaveBeenCalled();
  expect(store.soundOn()).toBe(true);
  renderCase(root, deps, child.id, "layer-1", step.id, step.cases[0].id);
  expect(speak).toHaveBeenCalled();
  expect(setEnabled).not.toHaveBeenCalled();
});
