/** Which cube a lesson, screen or 3D view is about. */
export type CubeKind = "3x3" | "2x2";

/** The cubing.js puzzle id of each cube. */
export const puzzleId = (cube: CubeKind): "3x3x3" | "2x2x2" => (cube === "2x2" ? "2x2x2" : "3x3x3");
