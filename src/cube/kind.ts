/** Which cube a lesson, screen or 3D view is about. */
export type CubeKind = "3x3" | "2x2";

/**
 * How much larger cubing.js draws each cube than the 3×3, measured on the visible stickers:
 * 3×3 reaches 0.501 from the centre, 2×2 reaches 0.555 (its hidden hint stickers reach 0.805 — not those).
 * Camera distances and mirror placement are multiplied by this so both cubes look the same size.
 */
export const cubeScale = (cube: CubeKind): number => (cube === "2x2" ? 0.555 / 0.501 : 1);

/** The cubing.js puzzle id of each cube. */
export const puzzleId = (cube: CubeKind): "3x3x3" | "2x2x2" => (cube === "2x2" ? "2x2x2" : "3x3x3");

/**
 * How the 3×3 is solved: the beginner method, CFOP with 2-look OLL/PLL ("CFOP dễ"),
 * or full CFOP ("CFOP đủ"). The 2×2 has only its own course.
 */
export type Method = "basic" | "cfop2" | "cfop";
