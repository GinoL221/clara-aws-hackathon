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
    expect(plan.steps.some((s) => s.kind === "input")).toBe(false);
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
  it("persists and restores language, high contrast, font scale, and voice speed", () => {
    const prefs = {
      language: "en" as const,
      highContrast: true,
      fontScale: 2 as const,
      speechRate: 1.25 as const
    };
    savePreferences(prefs);
    applyPreferencesToDom(prefs);

    expect(loadPreferences()).toEqual(prefs);
    expect(document.documentElement.getAttribute("data-theme")).toBe("high-contrast");
    expect(document.documentElement.getAttribute("data-font-scale")).toBe("2");
    expect(document.documentElement.lang).toBe("en");
  });
});

describe("voice speed preference (RF-11)", () => {
  it("defaults to 1x when nothing or an unsupported value is stored", () => {
    expect(loadPreferences().speechRate).toBe(1);
    window.localStorage.setItem("clara:speechRate", "3");
    expect(loadPreferences().speechRate).toBe(1);
    window.localStorage.setItem("clara:speechRate", "0.8");
    expect(loadPreferences().speechRate).toBe(0.8);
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
  it("provides all 3 bilingual presets with info steps only and no forbidden input fields", () => {
    for (const lang of ["es", "en"] as const) {
      const presets = getPresets(lang);
      expect(presets).toHaveLength(3);
      for (const preset of presets) {
        expect(preset.steps.some((s) => s.kind === "info")).toBe(true);
        expect(preset.steps.some((s) => s.kind === "input")).toBe(false);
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

  it("sends the chosen voice speed to Polly and applies it to the Web Speech fallback (RF-11)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network down"));
    const speakMock = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak: speakMock, cancel: vi.fn() }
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
    await controller.playText("Hola Clara", "es", { onStart: vi.fn(), onEnd: vi.fn() }, 1.25);

    const [, init] = fetchSpy.mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body));
    expect(body.rate).toBe(1.25);
    expect(speakMock.mock.calls[0]?.[0].rate).toBe(1.25);
  });
});
