import { describe, expect, it, vi } from "vitest";
import { buildPlanFromPastedText } from "../lib/clientScamRules";
import { isSupportedImageFile } from "../lib/imageResize";
import { applyPreferencesToDom, loadPreferences, savePreferences } from "../lib/preferences";
import { createSpeechController } from "../lib/speech";
import { getPresets } from "../presets";

describe("clientScamRules", () => {
  it("flags shortened URLs, urgency, and PIN requests as high risk", () => {
    const plan = buildPlanFromPastedText(
      "Su cuenta fue bloqueada. Ingrese a bit.ly/c-banco antes de 2 horas y confirme su PIN.",
      "es"
    );

    expect(plan.riskLevel).toBe("high");
    expect(plan.detectedDomains).toContain("bit.ly");
    expect(plan.redFlags.length).toBeGreaterThanOrEqual(2);
    expect(plan.steps.some((s) => s.kind === "info")).toBe(true);
    expect(plan.steps.some((s) => s.kind === "input")).toBe(true);
  });

  it("includes official channel nuance on low-risk pasted text", () => {
    const plan = buildPlanFromPastedText(
      "Turnos: recordar consulta el jueves 10:00 hs en consultorio 4 con documento.",
      "es"
    );

    expect(plan.riskLevel).toBe("low");
    expect(plan.redFlags).toEqual([]);
    expect(plan.riskSummary).toContain(
      "No encontramos señales de alerta en este mensaje. Si tienes dudas, verifica por un canal oficial."
    );
  });
});

describe("preferences persistence", () => {
  it("persists and restores language, high contrast, and font scale", () => {
    const prefs = {
      language: "en" as const,
      highContrast: true,
      fontScale: 2 as const
    };
    savePreferences(prefs);
    applyPreferencesToDom(prefs);

    expect(loadPreferences()).toEqual(prefs);
    expect(document.documentElement.getAttribute("data-theme")).toBe("high-contrast");
    expect(document.documentElement.getAttribute("data-font-scale")).toBe("2");
    expect(document.documentElement.lang).toBe("en");
  });
});

describe("imageResize validation", () => {
  it("accepts JPEG and PNG and rejects unsupported types", () => {
    expect(isSupportedImageFile(new File(["a"], "doc.jpg", { type: "image/jpeg" }))).toBe(true);
    expect(isSupportedImageFile(new File(["a"], "doc.png", { type: "image/png" }))).toBe(true);
    expect(isSupportedImageFile(new File(["a"], "doc.pdf", { type: "application/pdf" }))).toBe(
      false
    );
  });
});

describe("presets integrity", () => {
  it("provides all 3 bilingual presets with info and input steps", () => {
    for (const lang of ["es", "en"] as const) {
      const presets = getPresets(lang);
      expect(presets).toHaveLength(3);
      for (const preset of presets) {
        expect(preset.steps.some((s) => s.kind === "info")).toBe(true);
        expect(preset.steps.some((s) => s.kind === "input")).toBe(true);
        expect(preset.recommendedActions.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe("speech fallback", () => {
  it("falls back silently to Web Speech API when /api/speak fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network down"));
    const speakMock = vi.fn();
    const cancelMock = vi.fn();

    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak: speakMock, cancel: cancelMock }
    });
    class MockUtterance {
      text: string;
      lang = "";
      rate = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: MockUtterance
    });

    const controller = createSpeechController();
    const onStart = vi.fn();
    const onEnd = vi.fn();
    await controller.playText("Hola Clara", "es", { onStart, onEnd });

    expect(onStart).toHaveBeenCalledWith(true);
    expect(speakMock).toHaveBeenCalledTimes(1);
  });
});
