import type { Child } from "../store";
import type { Case, Layer, Step } from "../data/types";
import { youSay } from "../address";
import { getLesson } from "../data/lesson";
import { moveLabelVi, parseAlg, type Move } from "../cube/moves";

/**
 * Every sentence the app speaks is built here, so the full list can be enumerated
 * and pre-recorded as audio clips (iPad Safari mutes its built-in speech).
 * Spoken sentences must not contain free text such as a child's name.
 */

/** {you} is filled with "con" or "bạn" depending on who is learning. */
export const SIDE_COLORS_NOTE = "Màu có thể khác — {you} xem mảnh này trùng màu tâm nào.";
export const PRAISE = "Giỏi quá!";
export const SOUND_ON = "Đã bật âm thanh";

export const pickAvatar = (child: Child | undefined) => youSay("Chọn một hình cho {you} nhé.", child);
export const layersHello = (child: Child | undefined) => youSay("Chào {you}. {You} học tầng nào?", child);
export const layerIntro = (layer: Layer) => layer.say;
export const stepIntro = (step: Step, child: Child | undefined) =>
  step.say + (step.sideColors ? " " + youSay(SIDE_COLORS_NOTE, child) : "");
export const caseHold = (c: Case) => c.hold;
export const caseIntro = (c: Case) => [c.hold, c.note].filter(Boolean).join(". ");
export const moveSay = (m: Move, last: boolean) => (last ? `${moveLabelVi(m)}. Xong rồi!` : moveLabelVi(m));
export const repeatIntro = (rep: NonNullable<Case["repeat"]>) => `${rep.sayName}, ${rep.times} lần`;

/** One child of each form of address. */
const PEOPLE: (Child | undefined)[] = [undefined, { id: "", name: "", avatar: "", birthYear: 1900 }];

/** Every sentence the app can speak, without duplicates. */
export function allPhrases(): string[] {
  const out = new Set<string>([PRAISE, SOUND_ON]);
  for (const p of PEOPLE) out.add(layersHello(p)).add(pickAvatar(p));
  for (const layer of getLesson().layers) {
    out.add(layerIntro(layer));
    for (const step of layer.steps) {
      for (const p of PEOPLE) out.add(stepIntro(step, p));
      for (const c of step.cases) {
        out.add(caseHold(c));
        out.add(caseIntro(c));
        if (c.repeat) out.add(repeatIntro(c.repeat));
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
