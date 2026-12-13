import type { Language } from "../types/guide";
import { speakApi } from "./api";

export interface SpeechController {
  playText: (
    text: string,
    language: Language,
    callbacks: {
      onStart: (usedFallback: boolean) => void;
      onEnd: () => void;
    }
  ) => Promise<void>;
  stop: () => void;
}

/**
 * Manages read-aloud playback via Amazon Polly (/api/speak) with automatic,
 * silent fallback to browser Web Speech API when Polly or network is unavailable (RF-10).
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
    callbacks: { onStart: (usedFallback: boolean) => void; onEnd: () => void }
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
      utterance.lang = language === "es" ? "es-ES" : "en-US";
      utterance.rate = 0.98;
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

  const playText: SpeechController["playText"] = async (text, language, callbacks) => {
    stop();
    const token = activeToken;

    try {
      const { audioBase64, mimeType } = await speakApi({ text, language, rate: 1 });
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
          speakWithWebSpeech(text, language, token, callbacks);
        }
      };

      callbacks.onStart(false);
      await audio.play();
    } catch {
      if (activeToken === token) {
        speakWithWebSpeech(text, language, token, callbacks);
      }
    }
  };

  return { playText, stop };
}
