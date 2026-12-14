import type { Language, SpeakRate } from "../types/guide";
import { speakApi } from "./api";

export interface SpeechController {
  playText: (
    text: string,
    language: Language,
    callbacks: {
      onStart: (usedFallback: boolean) => void;
      onEnd: () => void;
    },
    rate?: SpeakRate
  ) => Promise<void>;
  stop: () => void;
}

const PREFERRED_VOICE_RE =
  /natural|neural|google|microsoft|samantha|monica|paulina|lupe|elena|helena|sabina/i;
const SYNTHETIC_VOICE_RE = /espeak|festival|mbrola|speech-dispatcher/i;
const PREFERRED_LANG_TAGS: Record<Language, Set<string>> = {
  es: new Set(["es-ar", "es-419", "es-us", "es-mx", "es-es"]),
  en: new Set(["en-us", "en-gb"])
};

/**
 * Picks the clearest available browser voice for the requested language, avoiding
 * robotic speech-dispatcher/eSpeak voices whenever natural voices exist.
 */
export function selectBestBrowserVoice(
  voices: readonly SpeechSynthesisVoice[],
  language: Language
): SpeechSynthesisVoice | null {
  const matching = voices.filter((voice) => voice.lang.toLowerCase().startsWith(language));
  if (matching.length === 0) return null;

  let best = matching[0]!;
  let bestScore = -Infinity;

  for (const voice of matching) {
    let score = 0;
    if (PREFERRED_VOICE_RE.test(voice.name)) score += 40;
    if (SYNTHETIC_VOICE_RE.test(voice.name)) score -= 30;
    if (PREFERRED_LANG_TAGS[language].has(voice.lang.toLowerCase())) score += 15;
    if (voice.default) score += 5;

    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best;
}

/**
 * Manages read-aloud playback via Amazon Polly (/api/speak) with automatic,
 * fallback to browser Web Speech API when Polly or network is unavailable (RF-10).
 * The chosen voice speed applies to both Polly and the fallback (RF-11).
 */
export function createSpeechController(): SpeechController {
  let currentAudio: HTMLAudioElement | null = null;
  let currentObjectUrl: string | null = null;
  let activeToken = 0;

  const stop = (): void => {
    activeToken += 1;
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.src = "";
      currentAudio = null;
    }
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors in restricted browsers
      }
    }
  };

  const speakWithWebSpeech = (
    text: string,
    language: Language,
    token: number,
    callbacks: { onStart: (usedFallback: boolean) => void; onEnd: () => void },
    rate: SpeakRate
  ): void => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof window.SpeechSynthesisUtterance === "undefined"
    ) {
      callbacks.onEnd();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      const voices =
        typeof window.speechSynthesis.getVoices === "function"
          ? window.speechSynthesis.getVoices()
          : [];
      const bestVoice = selectBestBrowserVoice(voices, language);
      if (bestVoice) {
        utterance.voice = bestVoice;
        utterance.lang = bestVoice.lang || (language === "es" ? "es-ES" : "en-US");
      } else {
        utterance.lang = language === "es" ? "es-ES" : "en-US";
      }
      utterance.pitch = 1;
      utterance.rate = rate;
      utterance.onend = () => {
        if (activeToken === token) {
          callbacks.onEnd();
        }
      };
      utterance.onerror = () => {
        if (activeToken === token) {
          callbacks.onEnd();
        }
      };
      callbacks.onStart(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      callbacks.onEnd();
    }
  };

  const playText: SpeechController["playText"] = async (text, language, callbacks, rate = 1) => {
    stop();
    const token = activeToken;

    try {
      const { audioBase64, mimeType } = await speakApi({ text, language, rate });
      if (activeToken !== token) return;

      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }

      const blob = new Blob([bytes], { type: mimeType || "audio/mpeg" });
      const objectUrl = URL.createObjectURL(blob);
      const audio = new Audio(objectUrl);

      currentAudio = audio;
      currentObjectUrl = objectUrl;

      audio.onended = () => {
        if (activeToken === token) {
          stop();
          callbacks.onEnd();
        }
      };
      audio.onerror = () => {
        if (activeToken === token) {
          stop();
          speakWithWebSpeech(text, language, token, callbacks, rate);
        }
      };

      callbacks.onStart(false);
      await audio.play();
    } catch {
      if (activeToken === token) {
        speakWithWebSpeech(text, language, token, callbacks, rate);
      }
    }
  };

  return { playText, stop };
}
