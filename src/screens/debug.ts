import { el, header, type Deps } from "../ui";

/** 0.2 s of silence as a WAV data URL (8 kHz, 8-bit mono). */
function silentWavUrl(): string {
  const n = 1600;
  const bytes = new Uint8Array(44 + n);
  const dv = new DataView(bytes.buffer);
  const str = (o: number, s: string) => [...s].forEach((ch, i) => (bytes[o + i] = ch.charCodeAt(0)));
  str(0, "RIFF"); dv.setUint32(4, 36 + n, true); str(8, "WAVE");
  str(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  str(36, "data"); dv.setUint32(40, n, true);
  bytes.fill(128, 44); // 8-bit PCM silence
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return `data:audio/wav;base64,${btoa(bin)}`;
}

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
      el("p", { class: "hint" }, "Bấm lần lượt từng nút. Ghi lại nút nào NGHE ĐƯỢC tiếng, rồi chụp màn hình gửi lại."),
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
        // 5–8 isolate how the app speaks: after a delay (outside the tap), and after a silent unlock.
        el("button", {
          class: "pill debug-btn",
          onclick: () => {
            add("5. Đọc sau 1 giây: chờ…");
            setTimeout(() => {
              const u = new SpeechSynthesisUtterance("Thử nghiệm số năm, đọc sau một giây");
              u.lang = "vi-VN";
              u.onstart = () => add("5: BẮT ĐẦU đọc");
              u.onend = () => add("5: đọc xong");
              u.onerror = (e) => add(`5: LỖI "${(e as SpeechSynthesisErrorEvent).error}"`);
              synth?.speak(u);
            }, 1000);
          },
        }, "5. Đọc sau 1 giây"),
        el("button", {
          class: "pill debug-btn",
          onclick: () => {
            if (!synth) return;
            const silent = new SpeechSynthesisUtterance(" ");
            silent.volume = 0;
            synth.speak(silent);
            const u = new SpeechSynthesisUtterance("Thử nghiệm số sáu, sau câu im lặng");
            u.lang = "vi-VN";
            u.onstart = () => add("6: BẮT ĐẦU đọc");
            u.onend = () => add("6: đọc xong");
            u.onerror = (e) => add(`6: LỖI "${(e as SpeechSynthesisErrorEvent).error}"`);
            synth.speak(u);
            add("6. Im lặng rồi đọc: đã gửi");
          },
        }, "6. Im lặng rồi đọc"),
        el("button", {
          class: "pill debug-btn",
          onclick: () => {
            deps.speech.unlock();
            deps.speech.speak("Thử nghiệm số bảy, đọc giống trong app");
            add("7. Giống app: đã gửi");
          },
        }, "7. Giống app"),
        el("button", {
          class: "pill debug-btn",
          onclick: () => {
            deps.speech.unlock();
            add("8. Giống app, sau 1 giây: chờ…");
            setTimeout(() => deps.speech.speak("Thử nghiệm số tám, giống app sau một giây"), 1000);
          },
        }, "8. Giống app, sau 1 giây"),
        // 9–10: try to get past the iPad silent mode (media-style audio session).
        tryIt("9. Bỏ qua chế độ im lặng (audioSession)", "Thử nghiệm số chín", (u) => {
          u.lang = "vi-VN";
        }, () => {
          const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
          add(`9: navigator.audioSession ${s ? `có (đang là "${s.type}")` : "KHÔNG có"}`);
          if (s) s.type = "playback";
        }),
        tryIt("10. Phát âm thanh rỗng rồi đọc", "Thử nghiệm số mười", (u) => {
          u.lang = "vi-VN";
        }, () => {
          const a = new Audio(silentWavUrl());
          a.play().then(() => add("10: phát âm thanh rỗng OK"), (e) => add(`10: không phát được âm thanh rỗng: ${String(e)}`));
        }),
      ),
      info,
      log,
    ),
  );
}
