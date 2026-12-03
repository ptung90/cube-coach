import type { Focus } from "../cube/mask";
import type { Goal } from "../cube/pattern";
import type { PieceSelector } from "../cube/pieces";

export type Lesson = { method: string; layers: Layer[] };
export type Layer = { id: string; order: number; title: string; subtitle: string; say: string; steps: Step[] };
export type Step = {
  id: string;
  order: number;
  title: string;
  say: string;
  sideColors: boolean;
  /** Overrides the cube's usual side-colour note for this step ({you} is filled in). */
  sideNote?: string;
  focus: Focus;
  keep: PieceSelector[];
  goal: Goal;
  /** The "🎯 Xong bước này" picture: what the cube looks like once the step is done. */
  goalShow: { setup?: string; focus: Focus; view?: "top" | "bottom" };
  cases: Case[];
  /** Case pictures: a 3D cube (default) or a flat top-down last-layer diagram. */
  thumb?: "3d" | "2d-ll";
  /** One hold for every case of the step (CFOP đủ: the picture is the hold); copied into cases without their own. */
  hold?: string;
};
export type Case = {
  id: string;
  name: string;
  hold: string;
  setup?: string;
  alg: string;
  repeat?: { unit: string; times: number; sayName: string };
  next?: string;
  goal?: Goal;
  keep?: PieceSelector[];
  note?: string;
};
