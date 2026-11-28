import { el, header, rightSide, type Deps } from "../ui";
import { pronoun } from "../address";
import { AVATARS, openEditPerson } from "./edit-person";

/** Ask for a 4-digit birth year; empty or invalid → undefined (treated as a child). */
function askBirthYear(name: string): number | undefined {
  const now = new Date().getFullYear();
  const raw = window.prompt(`${name} sinh năm nào? (ví dụ 2019)`)?.trim();
  const y = raw ? Number(raw) : NaN;
  return Number.isInteger(y) && y >= 1900 && y <= now ? y : undefined;
}

export function renderChildren(root: HTMLElement, deps: Deps) {
  const rerender = () => renderChildren(root, deps);
  const kids = deps.store.listChildren();
  const list = el("div", { class: "kids" });
  for (const k of kids) {
    list.append(
      el(
        "div",
        { class: "kid-wrap" },
        el(
          "button",
          { class: "kid", onclick: () => deps.navigate({ name: "layers", childId: k.id }) },
          el("span", { class: "kid-avatar" }, k.avatar),
          el("span", { class: "kid-name" }, k.name),
          el("span", { class: "kid-year" }, k.birthYear ? `${k.birthYear} · gọi là “${pronoun(k)}”` : "gọi là “con”"),
        ),
        el("button", { class: "kid-edit", ariaLabel: `Đổi hình của ${k.name}`, onclick: () => openEditPerson(deps, k, rerender) }, "✏️"),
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
          const child = deps.store.addChild(name, avatar, birthYear);
          rerender();
          openEditPerson(deps, child, rerender); // let the new person pick their own picture
        },
      },
      el("span", { class: "kid-avatar" }, "＋"),
      el("span", { class: "kid-name" }, "Thêm người"),
    ),
  );
  // Small status line so a silent device can be diagnosed at a glance.
  const voiceInfo = el("p", { class: "voice-info" });
  void deps.speech.available().then(() => {
    const d = deps.speech.diagnostics();
    voiceInfo.textContent = !d.supported
      ? "Trình duyệt này không hỗ trợ giọng đọc."
      : d.viVoice
        ? `Giọng đọc: ${d.viVoice} ✓${d.enabled ? "" : " (đang tắt 🔇)"}. Không nghe thấy? Kiểm tra iPad có đang ở chế độ im lặng không.`
        : d.voices === 0
          ? "Giọng đọc: chưa thấy danh sách giọng, sẽ thử đọc tiếng Việt."
          : `Máy này chưa có giọng tiếng Việt (${d.voices} giọng khác).`;
    voiceInfo.append(" ", el("a", { href: "#/debug" }, "Kiểm tra giọng đọc ›"));
  });
  root.replaceChildren(header("Ai học hôm nay?", null, rightSide(deps)), el("main", { class: "page" }, list, voiceInfo));
}
