import type { CubeKind } from "./kind";

export type Orbit = "EDGES" | "CORNERS" | "CENTERS";
export type PieceRef = { orbit: Orbit; index: number };
export type PieceSelector =
  | "white-edges"
  | "white-corners"
  | "middle-edges"
  | "yellow-edges"
  | "yellow-corners"
  | "centers"
  | (string & {});

// Colours of each piece by its solved-position index in the library's
// default frame (U white, F green, R red, D yellow, L orange, B blue).
// Order confirmed in docs/spike-notes.md.
const EDGE_COLORS = ["WG", "WR", "WB", "WO", "YG", "YR", "YB", "YO", "GR", "GO", "BR", "BO"];
const CORNER_COLORS = ["WGR", "WRB", "WBO", "WOG", "YRG", "YGO", "YOB", "YBR"];

const sortKey = (s: string) => [...s].sort().join("");
const EDGE_KEYS = EDGE_COLORS.map(sortKey);
const CORNER_KEYS = CORNER_COLORS.map(sortKey);

const range = (orbit: Orbit, idx: number[]): PieceRef[] => idx.map((index) => ({ orbit, index }));
const where = (colors: string[], pred: (c: string) => boolean) =>
  colors.flatMap((c, i) => (pred(c) ? [i] : []));

const GROUPS: Record<string, () => PieceRef[]> = {
  "white-edges": () => range("EDGES", where(EDGE_COLORS, (c) => c.includes("W"))),
  "white-corners": () => range("CORNERS", where(CORNER_COLORS, (c) => c.includes("W"))),
  "middle-edges": () => range("EDGES", where(EDGE_COLORS, (c) => !c.includes("W") && !c.includes("Y"))),
  "yellow-edges": () => range("EDGES", where(EDGE_COLORS, (c) => c.includes("Y"))),
  "yellow-corners": () => range("CORNERS", where(CORNER_COLORS, (c) => c.includes("Y"))),
  centers: () => range("CENTERS", [0, 1, 2, 3, 4, 5]),
};

function resolveOne(sel: string): PieceRef[] {
  const group = GROUPS[sel];
  if (group) return group();
  const parts = sel.split("-");
  if (!parts.every((p) => /^[WYGBRO]$/.test(p))) throw new Error(`Bad piece selector: ${sel}`);
  const key = sortKey(parts.join(""));
  if (parts.length === 2 && EDGE_KEYS.includes(key)) return [{ orbit: "EDGES", index: EDGE_KEYS.indexOf(key) }];
  if (parts.length === 3 && CORNER_KEYS.includes(key)) return [{ orbit: "CORNERS", index: CORNER_KEYS.indexOf(key) }];
  throw new Error(`No such piece: ${sel}`);
}

/** The 2×2 has only corners: selecting an edge or centre there is a mistake in the data. */
export function resolvePieces(sel: PieceSelector[], cube: CubeKind = "3x3"): PieceRef[] {
  const seen = new Set<string>();
  const out: PieceRef[] = [];
  for (const s of sel) {
    for (const r of resolveOne(s)) {
      if (cube === "2x2" && r.orbit !== "CORNERS") throw new Error(`No such piece on a 2x2: ${s}`);
      const k = `${r.orbit}:${r.index}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(r);
      }
    }
  }
  return out;
}
