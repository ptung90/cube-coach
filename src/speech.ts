export type SpeechDiagnostics = { supported: boolean; voices: number; viVoice: string | null; enabled: boolean };

export type Speech = {
  available(): Promise<boolean>;
  unlock(): void;
  speak(text: string): void;
  cancel(): void;
  setEnabled(on: boolean): void;
  isEnabled(): boolean;
  diagnostics(): SpeechDiagnostics;
};

const isVi = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-").startsWith("vi");

/** Delay between cancel() and the next speak(): iOS drops a speak issued right after cancel. */
const AFTER_CANCEL_MS = 80;

export function createSpeech(synth: SpeechSynthesis | undefined): Speech {
  let attempted = false; // an unlock was tried inside a user gesture
  let confirmed = false; // Safari actually started an utterance
  let enabled = true;
  let voice: SpeechSynthesisVoice | null = null;
  let pendingTimer: ReturnType<typeof setTimeout> | null = null;

  const voices = () => {
    try {
      return synth?.getVoices() ?? [];
    } catch {
      return [];
    }
  };
  const findVoice = () => (voice ??= voices().find(isVi) ?? null);

  const waitForVoices = () =>
    new Promise<void>((resolve) => {
      if (!synth || voices().length > 0) return resolve();
      const done = () => {
        synth.removeEventListener("voiceschanged", done);
        resolve();
      };
      synth.addEventListener("voiceschanged", done);
      setTimeout(done, 1500);
    });

  const clearPending = () => {
    if (pendingTimer) clearTimeout(pendingTimer);
    pendingTimer = null;
  };

  const stop = () => {
    clearPending();
    try {
      synth?.cancel();
    } catch {
      // ignore
    }
  };

  return {
    async available() {
      if (!synth) return false;
      await waitForVoices();
      // No list at all = unknown (iOS sometimes): assume speech may work.
      return voices().length === 0 || findVoice() !== null;
    },

    // Call from inside a tap/click handler. Safari only confirms the unlock once an
    // utterance actually starts, so keep trying on later taps until it does.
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
      if (!synth || !attempted || !enabled) return;
      const list = voices();
      const v = findVoice();
      // A listed device with no Vietnamese voice would read with a foreign voice: stay quiet.
      // An empty list (iOS sometimes) means "unknown": let the system pick from lang.
      if (list.length > 0 && !v) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "vi-VN";
      u.rate = 0.9;
      if (v) u.voice = v;
      u.onstart = () => {
        confirmed = true;
      };
      clearPending();
      try {
        if (synth.speaking || synth.pending) {
          synth.cancel();
          pendingTimer = setTimeout(() => {
            pendingTimer = null;
            try {
              synth.speak(u);
            } catch {
              // ignore
            }
          }, AFTER_CANCEL_MS);
        } else {
          synth.speak(u);
        }
      } catch {
        // ignore
      }
    },

    cancel: stop,

    setEnabled(on) {
      enabled = on;
      if (!on) stop();
    },
    isEnabled: () => enabled,

    diagnostics: () => ({
      supported: !!synth,
      voices: voices().length,
      viVoice: findVoice()?.lang ?? null,
      enabled,
    }),
  };
}

export function defaultSpeech(): Speech {
  return createSpeech(typeof window !== "undefined" ? window.speechSynthesis : undefined);
}

/** Hide speaker buttons and enlarge instructions when no Vietnamese voice exists. */
export function applyVoiceUi(root: HTMLElement, available: boolean): void {
  root.classList.toggle("no-voice", !available);
}
