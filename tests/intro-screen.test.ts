// @vitest-environment jsdom
import { createStore } from "../src/store";
import type { Deps } from "../src/ui";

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
vi.mock("../src/cube/thumb", () => ({ createThumb: () => document.createElement("div"), VIEW: { latitude: 30, longitude: 30 } }));

const { renderIntro } = await import("../src/screens/intro");
const { openEditPerson } = await import("../src/screens/edit-person");

function makeDeps() {
  const said: string[] = [];
  const store = createStore(null);
  const deps: Deps = {
    store,
    speech: { available: async () => true, unlock() {}, speak: (t) => void said.push(t), cancel() {}, setEnabled() {}, isEnabled: () => true, diagnostics: () => ({ clips: 0, enabled: true }) },
    navigate: () => {},
  };
  return { deps, said, child: store.addChild("Bin", "🐯") };
}

beforeEach(() => {
  vi.useFakeTimers();
  plays.length = 0;
  document.body.innerHTML = "";
});
afterEach(() => vi.useRealTimers());

test("card 2: tapping replay early does not get a second automatic replay", async () => {
  const { deps, child } = makeDeps();
  const root = document.createElement("div");
  renderIntro(root, deps, child.id, 2);
  await vi.advanceTimersByTimeAsync(100);
  [...root.querySelectorAll("button")].find((b) => b.textContent?.includes("Xem lại"))!.click();
  await vi.advanceTimersByTimeAsync(3000);
  expect(plays).toHaveLength(1);
});

test("the avatar sheet asks to pick a picture only for a new person", () => {
  const { deps, said, child } = makeDeps();
  openEditPerson(deps, child, () => {});
  expect(said).toEqual([]);
  openEditPerson(deps, child, () => {}, { isNew: true });
  expect(said).toHaveLength(1);
});
