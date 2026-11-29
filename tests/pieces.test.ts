import { resolvePieces } from "../src/cube/pieces";

test("white-edges resolves to the 4 edges containing white", () => {
  const r = resolvePieces(["white-edges"]);
  expect(r).toHaveLength(4);
  expect(r.every((p) => p.orbit === "EDGES")).toBe(true);
  expect(r.map((p) => p.index).sort()).toEqual([0, 1, 2, 3]);
});

test("single piece by colours is order independent", () => {
  expect(resolvePieces(["W-G"])).toEqual(resolvePieces(["G-W"]));
  expect(resolvePieces(["W-G"])).toEqual([{ orbit: "EDGES", index: 0 }]);
  expect(resolvePieces(["G-R-W"])).toEqual([{ orbit: "CORNERS", index: 0 }]);
});

test("middle-edges are the 4 edges with neither white nor yellow", () => {
  expect(resolvePieces(["middle-edges"]).map((p) => p.index).sort((a, b) => a - b)).toEqual([8, 9, 10, 11]);
});

test("yellow groups and centers", () => {
  expect(resolvePieces(["yellow-corners"]).map((p) => p.index).sort()).toEqual([4, 5, 6, 7]);
  expect(resolvePieces(["centers"])).toHaveLength(6);
});

test("impossible piece throws", () => {
  expect(() => resolvePieces(["W-Y"])).toThrow();
  expect(() => resolvePieces(["nonsense"])).toThrow();
});

test("duplicates are removed", () => {
  expect(resolvePieces(["white-edges", "W-G"])).toHaveLength(4);
});

test("2x2 accepts corner selectors and rejects edges/centres", () => {
  expect(resolvePieces(["white-corners"], "2x2")).toHaveLength(4);
  expect(resolvePieces(["W-G-R"], "2x2")).toEqual([{ orbit: "CORNERS", index: 0 }]);
  for (const s of ["white-edges", "centers", "W-G"]) expect(() => resolvePieces([s], "2x2")).toThrow();
});
