import { cubeScale } from "../src/cube/kind";

test("2x2 scale matches the drawn stickers (0.555 vs 0.501 from the centre), not the hidden hint stickers", () => {
  // Measured in the browser: visible sticker half-width 3×3 = 0.501, 2×2 = 0.555.
  // The 2×2's hidden hint stickers reach 0.805; using those made the cube look small and pushed its reflections off the mirrors.
  expect(cubeScale("2x2")).toBeCloseTo(0.555 / 0.501, 2);
  expect(cubeScale("3x3")).toBe(1);
});
