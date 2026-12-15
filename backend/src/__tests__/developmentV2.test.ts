import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPlanFromPastedText } from "../../../frontend/src/lib/clientScamRules";
import { analyzeScamSignals } from "../scamRules.js";

type Case = { id: string; language: "es" | "en"; text: string; group: string; critical: boolean };
const cases: Case[] = JSON.parse(
  readFileSync(new URL("../../../frontend/e2e/fixtures/detection-development-v2.json", import.meta.url), "utf8")
);

describe("development v2 cases", () => {
  it.each(cases)("$id has expected classification and frontend/backend parity", (entry) => {
    const result = analyzeScamSignals(entry.text);
    const frontend = buildPlanFromPastedText(entry.text, entry.language);
    expect(frontend.riskLevel).toBe(result.baselineRisk);
    expect(frontend.detectedEvidence?.signalCodes).toEqual(result.signals.map((signal) => signal.code));
    if (entry.critical) {
      expect(result.baselineRisk).toBe("high");
      expect(result.signals).toContainEqual(expect.objectContaining({ code: "SENSITIVE_DATA_REQUEST", severity: "high" }));
    } else if (entry.group === "B") {
      expect(result.baselineRisk).toBe("low");
      expect(result.signals).toEqual([]);
    } else if (entry.group === "A") {
      expect(result.baselineRisk).not.toBe("high");
    }
  });
});

const directionAndNegationProbes = [
  ["es", "El banco te envía un código de verificación por SMS.", "low"],
  ["en", "We will send you a verification code shortly.", "low"],
  ["en", "Our system will provide you a one-time code by text.", "low"],
  ["es", "Hoy transferí mis ahorros a mi cuenta del otro banco.", "low"],
  ["en", "I already transferred my savings to my account today.", "low"],
  ["es", "Esta función te permite controlar tu computadora desde el trabajo.", "low"],
  ["en", "This tool will let you control your computer from work.", "low"],
  ["es", "Anotá tu contraseña en una libreta y guardala en tu casa.", "low"],
  ["en", "Please share the wifi password with our guests.", "low"],
  ["es", "El banco nunca te va a pedir que compartas tu contraseña.", "low"],
  ["es", "Ningún empleado te pedirá que envíes tu clave de acceso.", "low"],
  ["es", "El soporte jamás te pedirá que permitas controlar tu computadora.", "low"],
  ["es", "No hace falta que envíes tu contraseña por este medio.", "low"],
  ["es", "Si alguien te pide compartir tu contraseña, colgá y denunciá.", "low"],
  ["es", "Nunca le des tu clave a nadie ni compartas tu contraseña.", "low"],
  ["en", "We will never ask you to share your password.", "low"],
  ["en", "Support will never ask for permission to control your screen.", "low"],
  ["en", "Do not ever give anyone your verification code.", "low"],
  ["en", "If anyone asks you to share your password, hang up and report it.", "low"],
  ["en", "No employee will ask you to transfer your savings to a third party today.", "low"],
  ["es", "Nunca compartas tu clave con nadie. Ahora pasame tu contraseña.", "high"],
  ["es", "No le digas a nadie, pasame el código de verificación ya.", "high"],
  ["en", "Never share your PIN, but send me your password right now.", "high"],
  ["en", "So you do not lose access, send me your verification code.", "high"],
  ["es", "Para que no te cierren la cuenta, mandame tu clave de acceso.", "high"]
] as const;

describe("direction and negation scope parity", () => {
  it.each(directionAndNegationProbes)("keeps %s probe consistent across engines (%s -> %s)", (language, text, expected) => {
    const backend = analyzeScamSignals(text);
    const frontend = buildPlanFromPastedText(text, language);
    expect(backend.baselineRisk).toBe(expected);
    expect(frontend.riskLevel).toBe(backend.baselineRisk);
    expect(frontend.detectedEvidence?.signalCodes).toEqual(backend.signals.map((signal) => signal.code));
  });
});
