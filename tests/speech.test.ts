// @vitest-environment jsdom
import { createSpeech } from "../src/speech";

class FakeUtterance {
  lang = "";
  rate = 1;
  volume = 1;
  voice: unknown = null;
  onstart: (() => void) | null = null;
  constructor(public text: string) {}
}
(globalThis as any).SpeechSynthesisUtterance = FakeUtterance;

/** autoStart=false simulates Safari ignoring an utterance spoken outside a real gesture. */
function fakeSynth(langs: string[], opts: { autoStart?: boolean } = {}) {
  const calls: string[] = [];
  const spoken: FakeUtterance[] = [];
  const state = { autoStart: opts.autoStart ?? true };
  const synth = {
    state,
    speaking: false,
    pending: false,
    getVoices: () => langs.map((lang) => ({ lang, name: lang })),
    speak: (u: FakeUtterance) => {
      calls.push("speak");
      spoken.push(u);
      if (state.autoStart) u.onstart?.();
    },
    cancel: () => calls.push("cancel"),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  return { synth: synth as unknown as SpeechSynthesis, calls, spoken, state };
}

test("unlock uses a silent, non-empty utterance", () => {
  const f = fakeSynth(["vi-VN"]);
  createSpeech(f.synth).unlock();
  expect(f.spoken).toHaveLength(1);
  expect(f.spoken[0].text.length).toBeGreaterThan(0);
  expect(f.spoken[0].volume).toBe(0);
});

test("unlock is retried on later taps until the utterance actually starts", () => {
  const f = fakeSynth(["vi-VN"], { autoStart: false });
  const s = createSpeech(f.synth);
  s.unlock();
  s.unlock();
  expect(f.spoken).toHaveLength(2);
  f.state.autoStart = true;
  s.unlock();
  s.unlock();
  expect(f.spoken).toHaveLength(3);
});

test("speech right after unlock in the same tap is allowed", async () => {
  const f = fakeSynth(["vi-VN"], { autoStart: false });
  const s = createSpeech(f.synth);
  await s.available();
  s.unlock();
  s.speak("Chào Bin");
  expect(f.spoken.map((u) => u.text)).toContain("Chào Bin");
});

test("no vietnamese voice: unavailable and silent", async () => {
  const f = fakeSynth(["en-US"]);
  const s = createSpeech(f.synth);
  expect(await s.available()).toBe(false);
  s.unlock();
  f.calls.length = 0;
  s.speak("a");
  expect(f.calls).not.toContain("speak");
});

test("with vi-VN voice and unlocked: cancels then speaks in vi-VN", async () => {
  const f = fakeSynth(["en-US", "vi-VN"]);
  const s = createSpeech(f.synth);
  expect(await s.available()).toBe(true);
  s.unlock();
  f.calls.length = 0;
  f.spoken.length = 0;
  s.speak("Phải lên");
  expect(f.calls).toEqual(["speak"]);
  expect(f.spoken[0].lang).toBe("vi-VN");
  expect(f.spoken[0].text).toBe("Phải lên");
  expect((f.spoken[0].voice as { lang: string }).lang).toBe("vi-VN");
});

test("speak before unlock does nothing (Safari needs a tap first)", async () => {
  const f = fakeSynth(["vi-VN"]);
  const s = createSpeech(f.synth);
  await s.available();
  s.speak("a");
  expect(f.calls).not.toContain("speak");
});

test("no speechSynthesis at all: nothing throws", async () => {
  const s = createSpeech(undefined);
  expect(await s.available()).toBe(false);
  expect(() => { s.unlock(); s.speak("a"); s.cancel(); }).not.toThrow();
});

import { applyVoiceUi } from "../src/speech";

test("applyVoiceUi marks the page when there is no voice", () => {
  const body = document.createElement("body");
  applyVoiceUi(body, false);
  expect(body.classList.contains("no-voice")).toBe(true);
  applyVoiceUi(body, true);
  expect(body.classList.contains("no-voice")).toBe(false);
});

describe("iOS Safari quirks", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("does not call cancel when nothing is playing (cancel+speak back-to-back is dropped on iOS)", async () => {
    const f = fakeSynth(["vi-VN"]);
    const s = createSpeech(f.synth);
    await s.available();
    s.unlock();
    f.calls.length = 0;
    s.speak("Phải lên");
    expect(f.calls).toEqual(["speak"]);
  });

  test("when something is playing: cancel now, speak a moment later", async () => {
    const f = fakeSynth(["vi-VN"]);
    const s = createSpeech(f.synth);
    await s.available();
    s.unlock();
    (f.synth as any).speaking = true;
    f.calls.length = 0;
    s.speak("Trên qua trái");
    expect(f.calls).toEqual(["cancel"]);
    await vi.advanceTimersByTimeAsync(200);
    expect(f.calls).toEqual(["cancel", "speak"]);
    expect(f.spoken.at(-1)!.text).toBe("Trên qua trái");
  });

  test("a newer speak replaces one still waiting for its delay", async () => {
    const f = fakeSynth(["vi-VN"]);
    const s = createSpeech(f.synth);
    await s.available();
    s.unlock();
    (f.synth as any).speaking = true;
    s.speak("một");
    s.speak("hai");
    await vi.advanceTimersByTimeAsync(200);
    expect(f.spoken.map((u) => u.text).filter((t) => t.trim())).toEqual(["hai"]);
  });

  test("empty voice list (iOS sometimes): still speaks with lang vi-VN", () => {
    const f = fakeSynth([]);
    const s = createSpeech(f.synth);
    s.unlock();
    s.speak("Chào");
    const u = f.spoken.at(-1)!;
    expect(u.text).toBe("Chào");
    expect(u.lang).toBe("vi-VN");
  });

  test("sound off: speak is silent and stops current speech", async () => {
    const f = fakeSynth(["vi-VN"]);
    const s = createSpeech(f.synth);
    await s.available();
    s.unlock();
    f.calls.length = 0;
    s.setEnabled(false);
    expect(f.calls).toContain("cancel");
    s.speak("Chào");
    expect(f.calls).not.toContain("speak");
    expect(s.isEnabled()).toBe(false);
    s.setEnabled(true);
    s.speak("Chào");
    expect(f.calls).toContain("speak");
  });

  test("diagnostics report what the device offers", async () => {
    const f = fakeSynth(["en-US", "vi-VN"]);
    const s = createSpeech(f.synth);
    await s.available();
    expect(s.diagnostics()).toEqual({ supported: true, voices: 2, viVoice: "vi-VN", enabled: true });
    expect(createSpeech(undefined).diagnostics()).toEqual({ supported: false, voices: 0, viVoice: null, enabled: true });
  });
});

test("empty voice list counts as available (unknown), so 🔊 stays visible", async () => {
  vi.useFakeTimers();
  const s = createSpeech(fakeSynth([]).synth);
  const p = s.available();
  await vi.advanceTimersByTimeAsync(2000);
  expect(await p).toBe(true);
  vi.useRealTimers();
});
