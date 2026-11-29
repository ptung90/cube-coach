/** Which cube a lesson, screen or 3D view is about. */
export type CubeKind = "3x3" | "2x2";

/** The cubing.js puzzle id of each cube. */
/**
 * How much larger cubing.js draws each cube than the 3×3 (measured: 3×3 is 1.002 wide, 2×2 is 1.610).
 * Camera distances and mirror placement are multiplied by this so both cubes look the same size.
 */
export const cubeScale = (cube: CubeKind): number => (cube === "2x2" ? 1.607 : 1);

export const puzzleId = (cube: CubeKind): "3x3x3" | "2x2x2" => (cube === "2x2" ? "2x2x2" : "3x3x3");
