import { withReverse, playTarget } from "../src/cube/reverse";

test("withReverse appends the inverse formula", () => {
  expect(withReverse("R U R' U'")).toBe("R U R' U' U R U' R'");
  expect(withReverse("M2 U x")).toBe("M2 U x x' U' M2");
});

test("playTarget: rest of the reverse row inside it, otherwise the forward row", () => {
  expect([0, 2, 4, 5, 7, 8].map((i) => playTarget(i, 4))).toEqual([4, 4, 4, 8, 8, 4]);
});
