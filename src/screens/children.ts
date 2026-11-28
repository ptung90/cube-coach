import { el, header, type Deps } from "../ui";
import { pronoun } from "../address";

const AVATARS = ["🐯", "🐰", "🐼", "🦊", "🐸", "🐵", "🦁", "🐨"];

/** Ask for a 4-digit birth year; empty or invalid → undefined (treated as a child). */
function askBirthYear(name: string): number | undefined {
  const now = new Date().getFullYear();
  const raw = window.prompt(`${name} sinh năm nào? (ví dụ 2019)`)?.trim();
  const y = raw ? Number(raw) : NaN;
  return Number.isInteger(y) && y >= 1900 && y <= now ? y : undefined;
}

export function renderChildren(root: HTMLElement, deps: Deps) {
  const kids = deps.store.listChildren();
  const list = el("div", { class: "kids" });
  for (const k of kids) {
    list.append(
      el(
        "button",
        { class: "kid", onclick: () => deps.navigate({ name: "layers", childId: k.id }) },
        el("span", { class: "kid-avatar" }, k.avatar),
        el("span", { class: "kid-name" }, k.name),
        el("span", { class: "kid-year" }, k.birthYear ? `${k.birthYear} · gọi là “${pronoun(k)}”` : "gọi là “con”"),
      ),
    );
  }
  list.append(
    el(
      "button",
      {
        class: "kid kid-add",
        onclick: () => {
          const name = window.prompt("Tên người học?")?.trim();
          if (!name) return;
          const birthYear = askBirthYear(name);
          const avatar = AVATARS[deps.store.listChildren().length % AVATARS.length];
          deps.store.addChild(name, avatar, birthYear);
          renderChildren(root, deps);
        },
      },
      el("span", { class: "kid-avatar" }, "＋"),
      el("span", { class: "kid-name" }, "Thêm người"),
    ),
  );
  root.replaceChildren(header("Ai học hôm nay?", null), el("main", { class: "page" }, list));
}
