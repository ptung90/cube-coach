import { invertAlg } from "./moves";

/** The formula followed by its inverse: played to the end, the cube is back to the case picture. */
export function withReverse(alg: string): string {
  return `${alg.trim()} ${invertAlg(alg)}`.trim();
}

/**
 * How far ▶ plays when the forward row has n moves: inside the reverse row, to its end (2n);
 * anywhere else (start, inside or at the end of the formula, back at the picture), the formula (n).
 */
export function playTarget(index: number, n: number): number {
  return index > n && index < 2 * n ? 2 * n : n;
}
