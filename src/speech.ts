export type Speech = {
  available(): Promise<boolean>;
  unlock(): void;
  speak(text: string): void;
  cancel(): void;
};

const isVi = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith("vi");

export function createSpeech(synth: SpeechSynthesis | undefined): Speech {
  let unlocked = false;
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
    unlock() {
      if (!synth || unlocked) return;
      unlocked = true;
      try {
        synth.speak(new SpeechSynthesisUtterance(""));
      } catch {
        // ignore
      }
    },
    speak(text) {
      if (!synth || !unlocked) return;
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
