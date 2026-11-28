import { cube3x3x3 } from "cubing/puzzles";

test("3x3 kpuzzle orbits", async () => {
  const kp = await cube3x3x3.kpuzzle();
  const p = kp.defaultPattern();
  expect(Object.keys(p.patternData).sort()).toEqual(["CENTERS", "CORNERS", "EDGES"]);
  expect(p.patternData.EDGES.pieces.length).toBe(12);
  expect(p.patternData.CORNERS.pieces.length).toBe(8);
});
