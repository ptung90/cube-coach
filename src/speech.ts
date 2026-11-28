export type Speech = {
  available(): Promise<boolean>;
  unlock(): void;
  speak(text: string): void;
  cancel(): void;
};

const isVi = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith("vi");

export function createSpeech(synth: SpeechSynthesis | undefined): Speech {
  let attempted = false; // an unlock was tried inside a user gesture
  let confirmed = false; // Safari actually started the silent utterance
  let voice: SpeechSynthesisVoice | null = null;

  const findVoice = () => (voice ??= synth?.getVoices().find(isVi) ?? null);

  const waitForVoices = () =>
    new Promise<void>((resolve) => {
      if (!synth || synth.getVoices().length > 0) return resolve();
      const done = () => {
        synth.removeEventListener("voiceschanged", done);
        resolve();
      };
      synth.addEventListener("voiceschanged", done);
      setTimeout(done, 1500);
    });

  return {
    async available() {
      if (!synth) return false;
      await waitForVoices();
      return findVoice() !== null;
    },
    // Call from inside a tap/click handler. Safari only confirms the unlock once a
    // (silent) utterance actually starts, so keep trying on later taps until it does.
    unlock() {
      if (!synth || confirmed) return;
      attempted = true;
      try {
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        u.onstart = () => {
          confirmed = true;
        };
        synth.speak(u);
      } catch {
        // ignore
      }
    },
    speak(text) {
      if (!synth || !attempted) return;
      const v = findVoice();
      if (!v) return;
      try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "vi-VN";
        u.rate = 0.9;
        u.voice = v;
        synth.speak(u);
      } catch {
        // ignore
      }
    },
    cancel() {
      try {
        synth?.cancel();
      } catch {
        // ignore
      }
    },
  };
}

export function defaultSpeech(): Speech {
  return createSpeech(typeof window !== "undefined" ? window.speechSynthesis : undefined);
}

/** Hide speaker buttons and enlarge instructions when no Vietnamese voice exists. */
export function applyVoiceUi(root: HTMLElement, available: boolean): void {
  root.classList.toggle("no-voice", !available);
}
