import { el, type Deps } from "../ui";
import type { Child } from "../store";
import { youSay } from "../address";
import { pickAvatar } from "../voice/phrases";

export const AVATARS = [
  "🐯", "🐰", "🐼", "🦊", "🐸", "🐵", "🦁", "🐨",
  "🐶", "🐱", "🐻", "🐷", "🐮", "🐔", "🐧", "🐙",
  "🦄", "🐲", "🦖", "🐳", "🦋", "🐝", "🐢", "🦉",
  "🚀", "⚽", "🎸", "🌈", "⭐", "🍓", "🍉", "🤖",
];

/** Full-screen sheet to pick an avatar and fix name / birth year. */
export function openEditPerson(deps: Deps, child: Child, onDone: () => void): void {
  let avatar = child.avatar;
  const preview = el("span", { class: "edit-preview" }, avatar);

  const grid = el("div", { class: "avatar-grid" });
  const paintGrid = () => {
    for (const b of grid.children) (b as HTMLElement).classList.toggle("picked", b.textContent === avatar);
  };
  for (const a of AVATARS) {
    grid.append(
      el("button", {
        class: "avatar-pick",
        ariaLabel: `Chọn ${a}`,
        onclick: () => {
          avatar = a;
          preview.textContent = a;
          paintGrid();
        },
      }, a),
    );
  }
  paintGrid();

  const name = el("input", { class: "edit-input", value: child.name, ariaLabel: "Tên" });
  const year = el("input", {
    class: "edit-input",
    value: child.birthYear ? String(child.birthYear) : "",
    inputMode: "numeric",
    placeholder: "ví dụ 2019",
    ariaLabel: "Năm sinh",
  });

  const close = () => {
    overlay.remove();
    onDone();
  };
  const save = () => {
    const now = new Date().getFullYear();
    const y = Number(year.value.trim());
    deps.store.updateChild(child.id, {
      avatar,
      name: name.value.trim() || child.name,
      birthYear: Number.isInteger(y) && y >= 1900 && y <= now ? y : undefined,
    });
    close();
  };

  const overlay = el(
    "div",
    { class: "sheet-backdrop" },
    el(
      "div",
      { class: "sheet", role: "dialog", ariaLabel: `Sửa ${child.name}` },
      el("div", { class: "sheet-head" }, preview, el("strong", {}, youSay("Chọn hình của {you}", child))),
      grid,
      el("label", { class: "edit-row" }, el("span", {}, "Tên"), name),
      el("label", { class: "edit-row" }, el("span", {}, "Năm sinh"), year),
      el(
        "div",
        { class: "sheet-actions" },
        el("button", { class: "pill", onclick: close }, "Huỷ"),
        el("button", { class: "pill pill-main", onclick: save }, "Lưu"),
      ),
    ),
  );
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.body.append(overlay);
  deps.speech.speak(pickAvatar(child));
}
