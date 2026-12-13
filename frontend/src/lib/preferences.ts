import type { Language } from "../types/guide";

export type FontScale = 0 | 1 | 2;

export interface UserPreferences {
  language: Language;
  highContrast: boolean;
  fontScale: FontScale;
}

export const STORAGE_KEYS = {
  language: "clara:language",
  highContrast: "clara:highContrast",
  fontScale: "clara:fontScale"
} as const;

export function loadPreferences(): UserPreferences {
  try {
    const rawLang = window.localStorage.getItem(STORAGE_KEYS.language);
    const rawHc = window.localStorage.getItem(STORAGE_KEYS.highContrast);
    const rawScale = window.localStorage.getItem(STORAGE_KEYS.fontScale);

    const language: Language = rawLang === "en" ? "en" : "es";
    const highContrast = rawHc === "true";
    const fontScale: FontScale =
      rawScale === "1" ? 1 : rawScale === "2" ? 2 : 0;

    return { language, highContrast, fontScale };
  } catch {
    return { language: "es", highContrast: false, fontScale: 0 };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.language, prefs.language);
    window.localStorage.setItem(STORAGE_KEYS.highContrast, String(prefs.highContrast));
    window.localStorage.setItem(STORAGE_KEYS.fontScale, String(prefs.fontScale));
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
