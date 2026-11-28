import { createSpeech, SILENT_WAV } from "../src/speech";
import { clipId, PRAISE, SOUND_ON } from "../src/voice/phrases";

/** A stand-in for one HTMLAudioElement; `allow` decides whether play() is permitted. */
function fakeAudio(allow = true) {
  const played: string[] = [];
  const a = {
    allow,
    src: "",
    paused: true,
    play: () => {
      if (!a.allow) return Promise.reject(new Error("NotAllowedError"));
      played.push(a.src);
      a.paused = false;
      return Promise.resolve();
    },
    pause: () => {
      a.paused = true;
    },
  };
  return { audio: a, played };
}

const known = new Set([clipId(PRAISE), clipId(SOUND_ON)]);
const make = (allow = true) => {
  const f = fakeAudio(allow);
  return { ...f, s: createSpeech({ audio: f.audio as unknown as HTMLAudioElement, base: "./", known }) };
};

test("speaks a known sentence by playing its recorded clip", () => {
  const { s, played } = make();
  s.speak(PRAISE);
  expect(played).toEqual([`./voice/${clipId(PRAISE)}.mp3`]);
});

test("a sentence without a clip stays silent", () => {
  const { s, played } = make();
  s.speak("Chào Bin");
  expect(played).toEqual([]);
});

test("a new sentence replaces the one playing", () => {
  const { s, played } = make();
  s.speak(PRAISE);
  s.speak(SOUND_ON);
  expect(played.at(-1)).toBe(`./voice/${clipId(SOUND_ON)}.mp3`);
});

test("turned off: silent, and turning off stops the clip", () => {
  const { s, audio, played } = make();
  s.speak(PRAISE);
  s.setEnabled(false);
  expect(audio.paused).toBe(true);
  s.speak(SOUND_ON);
  expect(played).toHaveLength(1);
  expect(s.isEnabled()).toBe(false);
});

test("cancel stops the clip", () => {
  const { s, audio } = make();
  s.speak(PRAISE);
  s.cancel();
  expect(audio.paused).toBe(true);
});

test("unlock plays silence inside the tap, and stops once it worked", async () => {
  const { s, played } = make();
  s.unlock();
  await Promise.resolve();
  s.unlock();
  expect(played).toEqual([SILENT_WAV]);
});

test("unlock is retried on later taps while the browser refuses", async () => {
  const { s, audio, played } = make(false);
  s.unlock();
  await Promise.resolve();
  audio.allow = true;
  s.unlock();
  expect(played).toEqual([SILENT_WAV]);
});

test("refused playback does not throw", async () => {
  const { s } = make(false);
  expect(() => s.speak(PRAISE)).not.toThrow();
  await Promise.resolve();
});
