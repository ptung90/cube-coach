import { el, header, type Deps } from "../ui";

/**
 * Voice check page (#/debug): shows what the device reports and lets the parent try
 * several ways of speaking, each inside a real tap, logging start/end/error events.
 */
export function renderDebug(root: HTMLElement, deps: Deps) {
  const synth: SpeechSynthesis | undefined = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  const log = el("ol", { class: "debug-log" });
  const add = (msg: string) => {
    const t = new Date().toLocaleTimeString("vi-VN");
    log.prepend(el("li", {}, `${t} — ${msg}`));
  };

  const info = el("pre", { class: "debug-info" });
  const paintInfo = () => {
    const voices = synth?.getVoices() ?? [];
    const vi = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("vi"));
    const nav = navigator as Navigator & { standalone?: boolean };
    info.textContent = [
      `Trình duyệt: ${navigator.userAgent}`,
      `Mở từ màn hình chính: ${nav.standalone ? "có" : "không"}`,
      `speechSynthesis: ${synth ? "có" : "KHÔNG"}`,
      synth ? `Trạng thái: speaking=${synth.speaking} pending=${synth.pending} paused=${synth.paused}` : "",
      `Số giọng: ${voices.length}`,
      `Giọng Việt: ${vi.length ? vi.map((v) => `${v.name} (${v.lang}${v.localService ? ", trên máy" : ""})`).join("; ") : "không có"}`,
      `Âm thanh trong app: ${deps.store.soundOn() ? "bật" : "TẮT"}`,
    ].filter(Boolean).join("\n");
  };
  paintInfo();
  synth?.addEventListener("voiceschanged", () => {
    add("voiceschanged");
    paintInfo();
  });

  const tryIt = (label: string, text: string, setup: (u: SpeechSynthesisUtterance) => void, before?: () => void) =>
    el("button", {
      class: "pill debug-btn",
      onclick: () => {
        if (!synth) return add(`${label}: không có speechSynthesis`);
        try {
          before?.();
          const u = new SpeechSynthesisUtterance(text);
          setup(u);
          u.onstart = () => add(`${label}: BẮT ĐẦU đọc`);
          u.onend = () => add(`${label}: đọc xong`);
          u.onerror = (e) => add(`${label}: LỖI "${(e as SpeechSynthesisErrorEvent).error}"`);
          synth.speak(u);
          add(`${label}: đã gửi lệnh đọc`);
        } catch (e) {
          add(`${label}: ngoại lệ ${String(e)}`);
        }
        setTimeout(paintInfo, 300);
      },
    }, label);

  const viVoice = () => synth?.getVoices().find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("vi")) ?? null;

  root.replaceChildren(
    header("Kiểm tra giọng đọc", () => deps.navigate({ name: "children" })),
    el(
      "main",
      { class: "page debug-page" },
      el("p", { class: "hint" }, "Bấm lần lượt từng nút, rồi chụp màn hình gửi lại."),
      el(
        "div",
        { class: "debug-btns" },
        tryIt("1. Giọng Việt", "Xin chào, đây là thử nghiệm số một", (u) => {
          u.lang = "vi-VN";
          const v = viVoice();
          if (v) u.voice = v;
        }),
        tryIt("2. Chỉ đặt vi-VN", "Xin chào, thử nghiệm số hai", (u) => {
          u.lang = "vi-VN";
        }),
        tryIt("3. Tiếng Anh mặc định", "Hello, this is test three", () => {}),
        tryIt("4. Resume rồi đọc", "Thử nghiệm số bốn", (u) => {
          u.lang = "vi-VN";
        }, () => {
          synth?.cancel();
          synth?.resume();
        }),
      ),
      info,
      log,
    ),
  );
}
