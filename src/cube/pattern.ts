import { cube3x3x3 } from "cubing/puzzles";
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { ORIENT } from "./orient";
import { resolvePieces, type PieceSelector, type PieceRef } from "./pieces";

export type Goal =
  | { kind: "solved" | "permuted"; pieces: PieceSelector[]; allowAUF?: boolean }
  | { kind: "topOriented"; pieces: PieceSelector[] };

let kpuzzle: Promise<KPuzzle> | null = null;
const getKPuzzle = () => (kpuzzle ??= cube3x3x3.kpuzzle());

let reference: Promise<KPattern> | null = null;
const getReference = () => (reference ??= applyFromStart(""));

/** Solved cube, then ORIENT, then `alg`. */
export async function applyFromStart(alg: string): Promise<KPattern> {
  const kp = await getKPuzzle();
  return kp.defaultPattern().applyAlg(`${ORIENT} ${alg}`.trim());
}

const TOP_POSITIONS = [0, 1, 2, 3]; // U-layer positions for EDGES and CORNERS

function locate(p: KPattern, ref: PieceRef) {
  const d = p.patternData[ref.orbit];
  const pos = d.pieces.indexOf(ref.index);
  return { pos, ori: d.orientation[pos] };
}

function samePlace(p: KPattern, r: KPattern, refs: PieceRef[], withOrientation: boolean) {
  return refs.every((ref) => {
    const a = locate(p, ref);
    const b = locate(r, ref);
    return a.pos === b.pos && (!withOrientation || a.ori === b.ori);
  });
}

export async function meets(p: KPattern, goal: Goal): Promise<boolean> {
  const refs = resolvePieces(goal.pieces);
  if (goal.kind === "topOriented") {
    return refs.every((ref) => {
      const { pos, ori } = locate(p, ref);
      return ref.orbit !== "CENTERS" && TOP_POSITIONS.includes(pos) && ori === 0;
    });
  }
  const r = await getReference();
  const withOri = goal.kind === "solved";
  const aufs = goal.allowAUF ? ["", "U", "U2", "U'"] : [""];
  return aufs.some((auf) => samePlace(auf ? p.applyAlg(auf) : p, r, refs, withOri));
}
