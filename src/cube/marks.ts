import { buildMask, type Focus, type StickeringMask } from "./mask";
import { applyFromStart, locate, TOP_POSITIONS, type Goal } from "./pattern";
import { resolvePieces, type PieceRef } from "./pieces";
import type { CubeKind } from "./kind";

export const samePiece = (a: PieceRef, b: PieceRef) => a.orbit === b.orbit && a.index === b.index;

/**
 * The step's mask with every piece except the marked ones dimmed. Marking means "not dimmed":
 * a marked piece keeps its look (top-only stays top-only), except a grey one, which shows in full.
 */
export function markedMask(focus: Focus, marked: PieceRef[], cube: CubeKind = "3x3"): StickeringMask {
  const mask = buildMask(focus, cube);
  if (marked.length === 0) return mask;
  for (const [orbit, data] of Object.entries(mask.orbits) as [PieceRef["orbit"], { pieces: { facelets: string[] }[] }][]) {
    data.pieces.forEach((piece, index) => {
      const f = piece.facelets;
      if (marked.some((m) => samePiece(m, { orbit, index }))) {
        if (f.every((x) => x === "ignored")) piece.facelets = f.map(() => "regular");
      } else piece.facelets = f.map((x) => (x === "regular" ? "dim" : x));
    });
  }
  return mask;
}

const ORBIT_ORDER = { EDGES: 0, CORNERS: 1, CENTERS: 2 };

/** The goal's pieces that the case picture (`setup` from the start) does not have right yet. */
export async function suggestPieces(setup: string, goal: Goal, cube: CubeKind = "3x3"): Promise<PieceRef[]> {
  const p = await applyFromStart(setup, cube);
  const refs = resolvePieces(goal.pieces, cube).filter((r) => r.orbit !== "CENTERS");
  let wrong: PieceRef[];
  if (goal.kind === "topOriented") {
    wrong = refs.filter((r) => {
      const { pos, ori } = locate(p, r);
      return !(TOP_POSITIONS.includes(pos) && ori === 0);
    });
  } else {
    const home = await applyFromStart("", cube);
    const withOri = goal.kind === "solved";
    const aufs = goal.allowAUF ? ["", "U", "U2", "U'"] : [""];
    const options = aufs.map((auf) => {
      const q = auf ? p.applyAlg(auf) : p;
      return refs.filter((r) => {
        const a = locate(q, r);
        const b = locate(home, r);
        return a.pos !== b.pos || (withOri && a.ori !== b.ori);
      });
    });
    wrong = options.reduce((best, o) => (o.length < best.length ? o : best));
  }
  return [...wrong].sort((a, b) => ORBIT_ORDER[a.orbit] - ORBIT_ORDER[b.orbit] || a.index - b.index);
}
