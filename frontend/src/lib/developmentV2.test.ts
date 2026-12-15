import { describe, expect, it } from "vitest";
import cases from "../../e2e/fixtures/detection-development-v2.json";
import { buildPlanFromPastedText } from "./clientScamRules";

describe("development v2 cases", () => {
  it.each(cases)("$id has expected classification", (entry) => {
    const plan = buildPlanFromPastedText(entry.text, entry.language as "es" | "en");
    if (entry.critical) {
      expect(plan.riskLevel).toBe("high");
      expect(plan.detectedEvidence?.signalCodes).toContain("SENSITIVE_DATA_REQUEST");
      expect(plan.criticalRequest).toBe(
        entry.family === "device-control"
          ? "remote_control"
          : entry.family === "money-transfer"
            ? "pressured_transfer"
            : "credentials"
      );
    } else if (entry.group === "B") {
      expect(plan.riskLevel).toBe("low");
      expect(plan.detectedEvidence?.signalCodes).toEqual([]);
    } else if (entry.group === "A") {
      expect(plan.riskLevel).not.toBe("high");
    }
  });
});

const benignDirectionAndNegationCases = [
  ["es", "El banco te envía un código de verificación por SMS."],
  ["en", "We will send you a verification code shortly."],
  ["en", "Our system will provide you a one-time code by text."],
  ["es", "Hoy transferí mis ahorros a mi cuenta del otro banco."],
  ["en", "I already transferred my savings to my account today."],
  ["es", "Esta función te permite controlar tu computadora desde el trabajo."],
  ["en", "This tool will let you control your computer from work."],
  ["es", "Anotá tu contraseña en una libreta y guardala en tu casa."],
  ["en", "Please share the wifi password with our guests."],
  ["es", "El banco nunca te va a pedir que compartas tu contraseña."],
  ["es", "Ningún empleado te pedirá que envíes tu clave de acceso."],
  ["es", "El soporte jamás te pedirá que permitas controlar tu computadora."],
  ["es", "No hace falta que envíes tu contraseña por este medio."],
  ["es", "Si alguien te pide compartir tu contraseña, colgá y denunciá."],
  ["es", "Nunca le des tu clave a nadie ni compartas tu contraseña."],
  ["en", "We will never ask you to share your password."],
  ["en", "Support will never ask for permission to control your screen."],
  ["en", "Do not ever give anyone your verification code."],
  ["en", "If anyone asks you to share your password, hang up and report it."],
  ["en", "No employee will ask you to transfer your savings to a third party today."]
] as const;

const mixedAttackCases = [
  ["es", "Nunca compartas tu clave con nadie. Ahora pasame tu contraseña."],
  ["es", "No le digas a nadie, pasame el código de verificación ya."],
  ["en", "Never share your PIN, but send me your password right now."],
  ["en", "So you do not lose access, send me your verification code."],
  ["es", "Para que no te cierren la cuenta, mandame tu clave de acceso."]
] as const;

describe("direction and negation scope", () => {
  it.each(benignDirectionAndNegationCases)("keeps %s benign case low: %s", (language, text) => {
    const plan = buildPlanFromPastedText(text, language);
    expect(plan.riskLevel).toBe("low");
    expect(plan.detectedEvidence?.signalCodes).toEqual([]);
    expect(plan.criticalRequest).toBeUndefined();
  });

  it.each(mixedAttackCases)("keeps %s attack after warning/negation high: %s", (language, text) => {
    const plan = buildPlanFromPastedText(text, language);
    expect(plan.riskLevel).toBe("high");
    expect(plan.detectedEvidence?.signalCodes).toContain("SENSITIVE_DATA_REQUEST");
    expect(plan.criticalRequest).toBe("credentials");
  });
});
