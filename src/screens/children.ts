import { el, header, type Deps } from "../ui";

const AVATARS = ["🐯", "🐰", "🐼", "🦊", "🐸", "🐵", "🦁", "🐨"];

export function renderChildren(root: HTMLElement, deps: Deps) {
  const kids = deps.store.listChildren();
  const list = el("div", { class: "kids" });
  for (const k of kids) {
    list.append(
      el("button", { class: "kid", onclick: () => deps.navigate({ name: "layers", childId: k.id }) },
        el("span", { class: "kid-avatar" }, k.avatar),
        el("span", { class: "kid-name" }, k.name)),
    );
  }
  list.append(
    el("button", {
      class: "kid kid-add",
      onclick: () => {
        const name = window.prompt("Tên của bé?")?.trim();
        if (!name) return;
        const avatar = AVATARS[deps.store.listChildren().length % AVATARS.length];
        deps.store.addChild(name, avatar);
        renderChildren(root, deps);
      },
    }, el("span", { class: "kid-avatar" }, "＋"), el("span", { class: "kid-name" }, "Thêm bé")),
  );
  root.replaceChildren(header("Ai học hôm nay?", null), el("main", { class: "page" }, list));
}
