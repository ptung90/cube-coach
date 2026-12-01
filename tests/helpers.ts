/** The same alg performed after turning the whole cube k times like U (front goes left). */
const Y_MAP: Record<string, string> = { F: "R", R: "B", B: "L", L: "F", U: "U", D: "D" };
export function relabelY(alg: string, k: number): string {
  let out = alg;
  for (let i = 0; i < k; i++) out = out.replace(/[FRBLUD]/g, (f) => Y_MAP[f]);
  return out;
}
