import { applyFromStart, meets } from "../src/cube/pattern";
import { invertAlg, expandRepeat } from "../src/cube/moves";

const ALL = ["white-edges", "white-corners", "middle-edges", "yellow-edges", "yellow-corners"];

test("solved cube meets every solved goal", async () => {
  expect(await meets(await applyFromStart(""), { kind: "solved", pieces: ALL })).toBe(true);
});

test("R breaks yellow and middle edges", async () => {
  const p = await applyFromStart("R");
  expect(await meets(p, { kind: "solved", pieces: ["yellow-edges"] })).toBe(false);
  expect(await meets(p, { kind: "solved", pieces: ["middle-edges"] })).toBe(false);
});

test("U only disturbs the top layer, and allowAUF forgives it", async () => {
  const p = await applyFromStart("U");
  expect(await meets(p, { kind: "solved", pieces: ["white-edges", "white-corners", "middle-edges"] })).toBe(true);
  expect(await meets(p, { kind: "solved", pieces: ["yellow-edges"] })).toBe(false);
  expect(await meets(p, { kind: "solved", pieces: ["yellow-edges"], allowAUF: true })).toBe(true);
});

test("permuted ignores orientation", async () => {
  // Sune twists corners in place but keeps them in position up to AUF
  const p = await applyFromStart("R U R' U R U2 R'");
  expect(await meets(p, { kind: "solved", pieces: ["yellow-corners"], allowAUF: true })).toBe(false);
  expect(await meets(p, { kind: "permuted", pieces: ["yellow-corners"], allowAUF: true })).toBe(true);
});

test("topOriented for the yellow cross", async () => {
  const alg = "F R U R' U' F'";
  expect(await meets(await applyFromStart(invertAlg(alg)), { kind: "topOriented", pieces: ["yellow-edges"] })).toBe(false);
  expect(await meets(await applyFromStart(invertAlg(alg) + " " + alg), { kind: "topOriented", pieces: ["yellow-edges"] })).toBe(true);
});

test("topOriented detects the daisy", async () => {
  expect(await meets(await applyFromStart(""), { kind: "topOriented", pieces: ["white-edges"] })).toBe(false);
  expect(await meets(await applyFromStart("F2 R2 B2 L2"), { kind: "topOriented", pieces: ["white-edges"] })).toBe(true);
});

test("six sexy moves return to solved", async () => {
  expect(await meets(await applyFromStart(expandRepeat("R U R' U'", 6)), { kind: "solved", pieces: ALL })).toBe(true);
});
