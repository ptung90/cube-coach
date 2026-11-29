import { resolvePieces, type Orbit, type PieceSelector } from "./pieces";
import type { CubeKind } from "./kind";

export type FaceletMask = "regular" | "dim" | "ignored";
export type StickeringMask = {
  orbits: Partial<Record<Orbit, { pieces: { facelets: FaceletMask[] }[] }>>;
};

/** Which pieces to colour. `topOnly` shows only the white/yellow sticker. */
export type Focus = { regular: PieceSelector[]; topOnly?: PieceSelector[]; dim?: PieceSelector[] };

const SHAPE: Record<Orbit, { count: number; facelets: number }> = {
  EDGES: { count: 12, facelets: 2 },
  CORNERS: { count: 8, facelets: 3 },
  CENTERS: { count: 6, facelets: 1 },
};

/** Orbits of each cube: the 2×2 has only corners. */
const ORBITS: Record<CubeKind, Orbit[]> = { "3x3": ["EDGES", "CORNERS", "CENTERS"], "2x2": ["CORNERS"] };

export function buildMask(f: Focus, cube: CubeKind = "3x3"): StickeringMask {
  const orbits: Partial<Record<Orbit, { pieces: { facelets: FaceletMask[] }[] }>> = {};
  for (const orbit of ORBITS[cube]) {
    const { count, facelets } = SHAPE[orbit];
    const fill = orbit === "CENTERS" ? "regular" : "ignored";
    orbits[orbit] = { pieces: Array.from({ length: count }, () => ({ facelets: Array(facelets).fill(fill) })) };
  }
  const paint = (sel: PieceSelector[] | undefined, make: (n: number) => FaceletMask[]) => {
    for (const { orbit, index } of resolvePieces(sel ?? [], cube)) {
      orbits[orbit]!.pieces[index].facelets = make(SHAPE[orbit].facelets);
    }
  };
  // Lowest priority first so higher ones overwrite.
  paint(f.dim, (n) => Array(n).fill("dim"));
  paint(f.topOnly, (n) => ["regular", ...Array(n - 1).fill("ignored")]);
  paint(f.regular, (n) => Array(n).fill("regular"));
  return { orbits };
}
