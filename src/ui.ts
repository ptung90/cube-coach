import type { Route } from "./router";
import type { Child, Store } from "./store";
import type { Speech } from "./speech";
import { SOUND_ON } from "./voice/phrases";

export type Deps = { store: Store; speech: Speech; navigate(r: Route): void };
/** A screen renders into root and may return a cleanup function. */
export type Cleanup = (() => void) | void;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {},
  ...children: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  const { class: cls, ...rest } = props;
  if (cls) e.className = cls;
  Object.assign(e, rest);
  for (const c of children) if (c != null) e.append(c);
  return e;
}

/** "<standard> · <gloss>": the gloss gets its own span so narrow screens can drop it (CSS). */
function titleParts(title: string): (string | HTMLElement)[] {
  const i = title.indexOf(" · ");
  return i < 0 ? [title] : [title.slice(0, i), el("span", { class: "gloss" }, title.slice(i))];
}

export function header(title: string, back: (() => void) | null, extra?: Node): HTMLElement {
  return el(
    "header",
    { class: "bar" },
    back ? el("button", { class: "back", ariaLabel: "Quay lại", onclick: back }, "‹") : el("span", { class: "back-spacer" }),
    el("h1", {}, ...titleParts(title)),
    extra ?? el("span", { class: "back-spacer" }),
  );
}

export const stars = (n: number, total: number) => el("span", { class: "stars" }, `⭐ ${n}/${total}`);

export const findChild = (deps: Deps, childId: string): Child | undefined =>
  deps.store.listChildren().find((c) => c.id === childId);

/** 🔊/🔇 toggle for the spoken guidance; remembered on this device. */
export function soundToggle(deps: Deps): HTMLElement {
  const b = el("button", { class: "sound-toggle" });
  const paint = () => {
    const on = deps.store.soundOn();
    b.textContent = on ? "🔊" : "🔇";
    b.ariaLabel = on ? "Tắt giọng hướng dẫn" : "Bật giọng hướng dẫn";
    b.classList.toggle("off", !on);
  };
  b.onclick = () => {
    const on = !deps.store.soundOn();
    deps.store.setSoundOn(on);
    deps.speech.setEnabled(on);
    if (on) {
      deps.speech.unlock(); // we are inside a tap: best moment for Safari
      deps.speech.speak(SOUND_ON);
    }
    paint();
  };
  paint();
  return b;
}

/** Right side of the top bar: sound toggle, plus who is using the app when known. */
export function rightSide(deps: Deps, childId?: string): HTMLElement {
  return el("div", { class: "bar-right" }, soundToggle(deps), childId ? whoBadge(deps, childId) : null);
}

/** Top-right badge showing who is using the app; tap to switch person. */
export function whoBadge(deps: Deps, childId: string): HTMLElement {
  const c = findChild(deps, childId);
  return el(
    "button",
    { class: "who", ariaLabel: `Đang dùng: ${c?.name ?? ""}. Chạm để đổi người`, onclick: () => deps.navigate({ name: "children" }) },
    el("span", { class: "who-avatar" }, c?.avatar ?? "?"),
    el("span", { class: "who-name" }, c?.name ?? ""),
  );
}
