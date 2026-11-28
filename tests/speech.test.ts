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
  expect(f.calls).toEqual(["cancel", "speak"]);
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
