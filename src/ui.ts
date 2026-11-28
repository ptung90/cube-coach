import type { Route } from "./router";
import type { Store } from "./store";
import type { Speech } from "./speech";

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

export function header(title: string, back: (() => void) | null, extra?: Node): HTMLElement {
  return el(
    "header",
    { class: "bar" },
    back ? el("button", { class: "back", ariaLabel: "Quay lại", onclick: back }, "‹") : el("span", { class: "back-spacer" }),
    el("h1", {}, title),
    extra ?? el("span", { class: "back-spacer" }),
  );
}

export const stars = (n: number, total: number) => el("span", { class: "stars" }, `⭐ ${n}/${total}`);
