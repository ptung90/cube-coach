import { clipId } from "./voice/phrases";
import recorded from "./voice/phrases.json";

/**
 * Spoken guidance from pre-recorded clips (public/voice/<clipId>.mp3), played through
 * one reused <audio> element. iPad Safari can mute its built-in speechSynthesis
 * while still playing media, so clips are the reliable path.
 */
export type Speech = {
  available(): Promise<boolean>;
  unlock(): void;
  speak(text: string): void;
  cancel(): void;
  setEnabled(on: boolean): void;
  isEnabled(): boolean;
  diagnostics(): { clips: number; enabled: boolean };
};

/** 0.2 s of silence as a WAV data URL (8 kHz, 8-bit mono). */
function silentWav(): string {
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
export const SILENT_WAV = silentWav();

export function createSpeech(opts: { audio: HTMLAudioElement | null; base: string; known: Set<string> }): Speech {
  const { audio, base, known } = opts;
  let enabled = true;
  let unlocked = false; // the browser has let this element play once

  const play = (src: string) => {
    if (!audio) return;
    try {
      audio.pause();
      audio.src = src;
      void audio.play().then(
        () => {
          unlocked = true;
        },
        () => {}, // refused (no tap yet) or interrupted by the next sentence
      );
    } catch {
      // ignore
    }
  };

  const stop = () => {
    try {
      audio?.pause();
    } catch {
      // ignore
    }
  };

  return {
    available: async () => !!audio && known.size > 0,

    // Call from inside a tap: playing (silent) media there lets later clips play on their own.
    unlock() {
      if (!unlocked) play(SILENT_WAV);
    },

    speak(text) {
      if (!enabled) return;
      const id = clipId(text);
      if (!known.has(id)) {
        console.warn(`No recorded clip for "${text}" (run npm run voice)`);
        return;
      }
      play(`${base}voice/${id}.mp3`);
    },

    cancel: stop,

    setEnabled(on) {
      enabled = on;
      if (!on) stop();
    },
    isEnabled: () => enabled,

    diagnostics: () => ({ clips: known.size, enabled }),
  };
}

export function defaultSpeech(): Speech {
  const audio = typeof Audio !== "undefined" ? new Audio() : null;
  if (audio) audio.preload = "auto";
  return createSpeech({ audio, base: import.meta.env.BASE_URL, known: new Set(Object.keys(recorded)) });
}

/** Hide speaker buttons and enlarge instructions when the voice cannot play. */
export function applyVoiceUi(root: HTMLElement, available: boolean): void {
  root.classList.toggle("no-voice", !available);
}
