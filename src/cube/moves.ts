export type Face = "R" | "L" | "U" | "D" | "F" | "B";
export type Move = { face: Face; amount: 1 | -1 | 2; text: string };

const MOVE_RE = /^([RLUDFB])(2'?|')?$/;

export function parseAlg(alg: string): Move[] {
  return alg
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const m = MOVE_RE.exec(tok);
      if (!m) throw new Error(`Unsupported move: ${tok}`);
      const suffix = m[2] ?? "";
      const amount = suffix.startsWith("2") ? 2 : suffix === "'" ? -1 : 1;
      return { face: m[1] as Face, amount, text: tok };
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

export function moveLabelVi(m: Move): string {
  const [cw, ccw] = LABELS[m.face];
  return m.amount === -1 ? ccw : m.amount === 2 ? `${cw}, hai lần` : cw;
}

export function moveArrow(m: Move): string {
  const [cw, ccw] = ARROWS[m.face];
  return m.amount === -1 ? ccw : m.amount === 2 ? `${cw}×2` : cw;
}
