// @vitest-environment jsdom
export {};
const captured: { tempoScale?: number }[] = [];
vi.mock("cubing/twisty", () => ({
  TwistyPlayer: class {
    constructor(o: { tempoScale?: number }) {
      captured.push(o);
      const d = document.createElement("div") as unknown as Record<string, unknown>;
      d.experimentalCurrentThreeJSPuzzleObject = () => new Promise(() => {});
      d.experimentalCurrentVantages = () => new Promise(() => {});
      return d;
    }
  },
}));

const { mountCasePlayer } = await import("../src/cube/player");
const { TEMPO, moveMs } = await import("../src/cube/controller");

test("the 3D player turns at the tempo the move timings (and busy) assume", () => {
  mountCasePlayer(document.createElement("div"), { setup: "", alg: "R U2", focus: { regular: [] }, mirror: false });
  expect(TEMPO).toBeGreaterThan(0);
  expect(captured[0].tempoScale).toBe(TEMPO);
  expect(moveMs({ face: "R", amount: 1, text: "R" })).toBe(1000 / TEMPO);
});
