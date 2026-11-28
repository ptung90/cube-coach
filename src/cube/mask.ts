import { resolvePieces, type Orbit, type PieceSelector } from "./pieces";

export type FaceletMask = "regular" | "dim" | "ignored";
export type StickeringMask = {
  orbits: Record<Orbit, { pieces: { facelets: FaceletMask[] }[] }>;
};

/** Which pieces to colour. `topOnly` shows only the white/yellow sticker. */
export type Focus = { regular: PieceSelector[]; topOnly?: PieceSelector[]; dim?: PieceSelector[] };

const SHAPE: Record<Orbit, { count: number; facelets: number }> = {
  EDGES: { count: 12, facelets: 2 },
  CORNERS: { count: 8, facelets: 3 },
  CENTERS: { count: 6, facelets: 1 },
};

export function buildMask(f: Focus): StickeringMask {
  const orbits = {} as StickeringMask["orbits"];
  for (const orbit of Object.keys(SHAPE) as Orbit[]) {
    const { count, facelets } = SHAPE[orbit];
    const fill = orbit === "CENTERS" ? "regular" : "ignored";
    orbits[orbit] = { pieces: Array.from({ length: count }, () => ({ facelets: Array(facelets).fill(fill) })) };
  }
  const paint = (sel: PieceSelector[] | undefined, make: (n: number) => FaceletMask[]) => {
    for (const { orbit, index } of resolvePieces(sel ?? [])) {
      orbits[orbit].pieces[index].facelets = make(SHAPE[orbit].facelets);
    }
  };
  // Lowest priority first so higher ones overwrite.
  paint(f.dim, (n) => Array(n).fill("dim"));
  paint(f.topOnly, (n) => ["regular", ...Array(n - 1).fill("ignored")]);
  paint(f.regular, (n) => Array(n).fill("regular"));
  return { orbits };
}
