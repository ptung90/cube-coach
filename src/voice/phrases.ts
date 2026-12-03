import type { Child } from "../store";
import type { Case, Layer, Step } from "../data/types";
import { youSay } from "../address";
import { getLesson, COURSES } from "../data/lesson";
import type { CubeKind } from "../cube/kind";
import { moveLabelVi, parseAlg, type Move } from "../cube/moves";

/**
 * Every sentence the app speaks is built here, so the full list can be enumerated
 * and pre-recorded as audio clips (iPad Safari mutes its built-in speech).
 * Spoken sentences must not contain free text such as a child's name.
 */

/** {you} is filled with "con" or "bạn" depending on who is learning. */
export const SIDE_COLORS_NOTE = "Màu có thể khác — {you} xem mảnh này trùng màu tâm nào.";
/** The 2×2 has no centres: side colours are matched against the neighbouring corner. */
const SIDE_COLORS_NOTE_2X2 = "Màu có thể khác — {you} xem góc này trùng màu với góc bên cạnh.";
export const sideColorsNote = (cube: CubeKind): string => (cube === "2x2" ? SIDE_COLORS_NOTE_2X2 : SIDE_COLORS_NOTE);
/** The side-colour note of one step: its own, or the cube's usual one. */
export const stepSideNote = (step: Step, cube: CubeKind): string => step.sideNote ?? sideColorsNote(cube);
export const PRAISE = "Giỏi quá!";
export const SOUND_ON = "Đã bật âm thanh";

/** What each "Làm quen" card says when it opens (cards 1..5). */
const INTRO_SAY = [
  "Chạm vào tâm, cạnh, góc để xem từng loại mảnh.",
  "Xoay mấy thì tâm vẫn ở yên. Màu tâm là màu của mặt đó.",
  "Cầm khối cho tâm trắng ở dưới, tâm vàng ở trên. Mặt nhìn vào {you} là mặt trước.",
  "{You} chạm vào nút để thử xoay từng mặt.",
  "Mình giải từng tầng, từ dưới lên. Bắt đầu với tầng một nhé.",
];
/** What each 2×2 "Làm quen" card says (cards 1..4). */
const INTRO_SAY_2X2 = [
  "Khối hai tầng chỉ có tám góc. Mỗi góc có ba màu.",
  "Mình làm mặt trắng ở dưới trước, rồi tới mặt vàng ở trên. Mặt nhìn vào {you} là mặt trước.",
  "{You} chạm vào nút để thử xoay từng mặt.",
  "Mình giải hai tầng, từ dưới lên. Bắt đầu với tầng một nhé.",
];
const INTRO_SAYS: Record<CubeKind, string[]> = { "3x3": INTRO_SAY, "2x2": INTRO_SAY_2X2 };
export const introSay = (card: number, child: Child | undefined, cube: CubeKind = "3x3") =>
  youSay(INTRO_SAYS[cube][card - 1], child);
export const PIECE_SAY = {
  center: "Tâm ở giữa mỗi mặt, chỉ có một màu.",
  edge: "Cạnh có hai màu.",
  corner: "Góc có ba màu.",
} as const;

export const pickAvatar = (child: Child | undefined) => youSay("Chọn một hình cho {you} nhé.", child);
export const layersHello = (child: Child | undefined) => youSay("Chào {you}. {You} học tầng nào?", child);
export const layerIntro = (layer: Layer) => layer.say;
export const stepIntro = (step: Step, child: Child | undefined, cube: CubeKind = "3x3") =>
  step.say + (step.sideColors ? " " + youSay(stepSideNote(step, cube), child) : "");
export const caseHold = (c: Case) => c.hold;
export const caseIntro = (c: Case) => [c.hold, c.note].filter(Boolean).join(". ");
export const moveSay = (m: Move, last: boolean) => (last ? `${moveLabelVi(m)}. Xong rồi!` : moveLabelVi(m));
export const repeatIntro = (rep: NonNullable<Case["repeat"]>) => `${rep.sayName}, ${rep.times} lần`;

/** One child of each form of address. */
const PEOPLE: (Child | undefined)[] = [undefined, { id: "", name: "", avatar: "", birthYear: 1900 }];

/** Courses with recorded voice: CFOP đủ is silent (its picture is the hold). */
export const VOICED_COURSES = COURSES.filter((c) => c.method !== "cfop");

/** Every sentence the app can speak, without duplicates. */
export function allPhrases(): string[] {
  const out = new Set<string>([PRAISE, SOUND_ON, ...Object.values(PIECE_SAY)]);
  for (const p of PEOPLE) out.add(layersHello(p)).add(pickAvatar(p));
  // Intro cards are per cube (CFOP dễ reuses the 3×3 cards); lessons are per course.
  for (const cube of ["3x3", "2x2"] as CubeKind[]) {
    for (const p of PEOPLE) INTRO_SAYS[cube].forEach((_, i) => out.add(introSay(i + 1, p, cube)));
  }
  for (const { cube, method } of VOICED_COURSES) {
    for (const layer of getLesson(cube, method).layers) {
      out.add(layerIntro(layer));
      for (const step of layer.steps) {
        for (const p of PEOPLE) out.add(stepIntro(step, p, cube));
        for (const c of step.cases) {
          out.add(caseHold(c));
          out.add(caseIntro(c));
          if (c.repeat) out.add(repeatIntro(c.repeat));
        }
      }
    }
  }
  for (const m of parseAlg("R R' R2 L L' L2 U U' U2 D D' D2 F F' F2 B B' B2")) {
    out.add(moveSay(m, false));
    out.add(moveSay(m, true));
  }
  return [...out];
}

/** Stable 8-hex-digit id of a sentence (FNV-1a over UTF-8): the clip's file name. */
export function clipId(text: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(text.normalize("NFC"))) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
