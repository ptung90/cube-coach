export type Face = "R" | "L" | "U" | "D" | "F" | "B";
type Wide = "r" | "l" | "u" | "d" | "f" | "b";
type Slice = "M" | "E" | "S";
type Rotation = "x" | "y" | "z";
/** Anything one move can turn: a face, two layers (wide), the middle layer (slice) or the whole cube. */
export type Turn = Face | Wide | Slice | Rotation;
export type Move = { face: Turn; amount: 1 | -1 | 2; text: string };

/** `Rw` is the same move as `r`; `w` only follows an upper-case face letter. */
const MOVE_RE = /^(?:([RLUDFB])w|([RLUDFBrludfbMESxyz]))(2'?|')?$/;

export function parseAlg(alg: string): Move[] {
  return alg
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const m = MOVE_RE.exec(tok);
      if (!m) throw new Error(`Unsupported move: ${tok}`);
      const face = (m[1] ? m[1].toLowerCase() : m[2]) as Turn;
      const suffix = m[3] ?? "";
      const amount = suffix.startsWith("2") ? 2 : suffix === "'" ? -1 : 1;
      return { face, amount, text: tok };
    });
}

const fmt = (m: Move) => m.face + (m.amount === 2 ? "2" : m.amount === -1 ? "'" : "");

export function invertAlg(alg: string): string {
  return parseAlg(alg)
    .reverse()
    .map((m) => fmt({ ...m, amount: m.amount === 2 ? 2 : m.amount === 1 ? -1 : 1 }))
    .join(" ");
}

export function expandRepeat(unit: string, times: number): string {
  return Array(times).fill(unit.trim()).join(" ");
}

const LABELS: Record<Face, [string, string]> = {
  R: ["Phải lên", "Phải xuống"],
  L: ["Trái xuống", "Trái lên"],
  U: ["Trên qua trái", "Trên qua phải"],
  D: ["Dưới qua phải", "Dưới qua trái"],
  F: ["Trước xoay xuôi kim đồng hồ", "Trước xoay ngược kim đồng hồ"],
  B: ["Sau xoay xuôi kim đồng hồ", "Sau xoay ngược kim đồng hồ"],
};

const ARROWS: Record<Face, [string, string]> = {
  R: ["⬆", "⬇"],
  L: ["⬇", "⬆"],
  U: ["⬅", "➡"],
  D: ["➡", "⬅"],
  F: ["↻", "↺"],
  B: ["↺", "↻"],
};

/** Two layers: the face's words with "2 lớp" after the side, e.g. "Phải 2 lớp lên". */
const wide = ([cw, ccw]: [string, string]): [string, string] => [cw, ccw].map((t) => t.replace(" ", " 2 lớp ")) as [string, string];

const TURN_LABELS: Record<Turn, [string, string]> = {
  ...LABELS,
  r: wide(LABELS.R),
  l: wide(LABELS.L),
  u: wide(LABELS.U),
  d: wide(LABELS.D),
  f: wide(LABELS.F),
  b: wide(LABELS.B),
  M: ["Giữa xuống", "Giữa lên"], // turns like L
  E: ["Giữa ngang qua phải", "Giữa ngang qua trái"], // turns like D
  S: ["Giữa đứng xoay xuôi kim đồng hồ", "Giữa đứng xoay ngược kim đồng hồ"], // turns like F
  x: ["Lật cả khối lên", "Lật cả khối xuống"], // turns like R
  y: ["Quay cả khối qua trái", "Quay cả khối qua phải"], // turns like U
  z: ["Nghiêng cả khối xuôi kim đồng hồ", "Nghiêng cả khối ngược kim đồng hồ"], // turns like F
};

/** The face each move turns like, for its arrow. */
const LIKE: Record<Turn, Face> = {
  R: "R", L: "L", U: "U", D: "D", F: "F", B: "B",
  r: "R", l: "L", u: "U", d: "D", f: "F", b: "B",
  M: "L", E: "D", S: "F",
  x: "R", y: "U", z: "F",
};

export const isRotation = (m: Move): boolean => m.face === "x" || m.face === "y" || m.face === "z";

export function moveLabelVi(m: Move): string {
  const [cw, ccw] = TURN_LABELS[m.face];
  return m.amount === -1 ? ccw : m.amount === 2 ? `${cw}, hai lần` : cw;
}

export function moveArrow(m: Move): string {
  const [cw, ccw] = ARROWS[LIKE[m.face]];
  const arrow = m.amount === -1 ? ccw : m.amount === 2 ? `${cw}×2` : cw;
  return isRotation(m) ? `🔄${arrow}` : arrow;
}
