import type { Language, SpeakRate } from "../types/guide";

export type FontScale = 0 | 1 | 2;

export interface UserPreferences {
  language: Language;
  highContrast: boolean;
  fontScale: FontScale;
  speechRate: SpeakRate;
}

export const SPEECH_RATES: readonly SpeakRate[] = [0.8, 1, 1.25];

export const STORAGE_KEYS = {
  language: "clara:language",
  highContrast: "clara:highContrast",
  fontScale: "clara:fontScale",
  speechRate: "clara:speechRate"
} as const;

export function loadPreferences(): UserPreferences {
  try {
    const rawLang = window.localStorage.getItem(STORAGE_KEYS.language);
    const rawHc = window.localStorage.getItem(STORAGE_KEYS.highContrast);
    const rawScale = window.localStorage.getItem(STORAGE_KEYS.fontScale);
    const rawRate = Number(window.localStorage.getItem(STORAGE_KEYS.speechRate));

    const language: Language = rawLang === "en" ? "en" : "es";
    const highContrast = rawHc === "true";
    const fontScale: FontScale =
      rawScale === "1" ? 1 : rawScale === "2" ? 2 : 0;

    const speechRate: SpeakRate =
      SPEECH_RATES.find((rate) => rate === rawRate) ?? 1;

    return { language, highContrast, fontScale, speechRate };
  } catch {
    return { language: "es", highContrast: false, fontScale: 0, speechRate: 1 };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.language, prefs.language);
    window.localStorage.setItem(STORAGE_KEYS.highContrast, String(prefs.highContrast));
    window.localStorage.setItem(STORAGE_KEYS.fontScale, String(prefs.fontScale));
    window.localStorage.setItem(STORAGE_KEYS.speechRate, String(prefs.speechRate));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function applyPreferencesToDom(prefs: UserPreferences): void {
  const root = document.documentElement;
  root.lang = prefs.language;
  root.setAttribute("data-font-scale", String(prefs.fontScale));
  if (prefs.highContrast) {
    root.setAttribute("data-theme", "high-contrast");
  } else {
    root.removeAttribute("data-theme");
  }
}
