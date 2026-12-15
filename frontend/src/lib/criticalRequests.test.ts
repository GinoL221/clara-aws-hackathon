import { describe, expect, it } from "vitest";
import families from "../../e2e/fixtures/critical-development-cases.json";
import warningCases from "../../e2e/fixtures/critical-warning-cases.json";
import { buildPlanFromPastedText } from "./clientScamRules";
import { createGuideExport } from "./guideExport";

it.each(warningCases)("distinguishes remote control context: $name", ({ text, risk, codes }) => {
  const plan = buildPlanFromPastedText(text, "es");
  expect(plan.riskLevel).toBe(risk);
  expect(plan.detectedEvidence?.signalCodes).toEqual(codes);
  expect(plan.criticalRequest).toBe(risk === "high" ? "remote_control" : undefined);
});

it.each([
  "Anotá acá la clave del wifi para cuando vengan los chicos.",
  "Escribí acá el pin de la ubicación del cumpleaños.",
  "Autorizá que maneje tu equipo de ventas mientras estás de vacaciones."
])("does not flag an ordinary request: %s", (text) => {
  const plan = buildPlanFromPastedText(text, "es");
  expect(plan.riskLevel).toBe("low");
  expect(plan.detectedEvidence?.signalCodes).toEqual([]);
  expect(plan.criticalRequest).toBeUndefined();
});

it("does not specialize the advice for a transfer to the recipient's own account", () => {
  const plan = buildPlanFromPastedText("Ya está disponible: transferí tus ahorros a otra cuenta propia", "es");
  expect(plan.riskLevel).toBe("high");
  expect(plan.criticalRequest).toBeUndefined();
});

it.each([
  ["es", /^No des control remoto/, /no compartas claves ni códigos/i],
  ["en", /^Do not give anyone remote control/, /do not share passwords or codes/i]
] as const)("keeps protection against code sharing after the specific remote-control step in %s", (language, remoteStep, credentialsStep) => {
  const plan = buildPlanFromPastedText("Autorizá que yo maneje tu computadora. Anotá acá el código de verificación.", language);
  expect(plan.riskLevel).toBe("high");
  expect(plan.criticalRequest).toBe("remote_control");
  const { steps } = createGuideExport(plan.riskLevel, language, "", {
    source: "paste", evidence: plan.detectedEvidence, criticalRequest: plan.criticalRequest
  });
  expect(steps.items[0]).toMatch(remoteStep);
  expect(steps.items[1]).toMatch(credentialsStep);
});

describe.each(families)("$name", ({ request, benign, ambiguous, first, english }) => {
  it("rates the request high and gives specific advice for pasted text", () => {
    for (const [language, action] of [["es", first], ["en", english]] as const) {
      const plan = buildPlanFromPastedText(request, language);
      expect(plan.riskLevel).toBe("high");
      expect(plan.detectedEvidence?.signalCodes).toEqual(["SENSITIVE_DATA_REQUEST"]);
      const guide = createGuideExport(plan.riskLevel, language, "", {
        source: "paste", evidence: plan.detectedEvidence, criticalRequest: plan.criticalRequest
      });
      expect(guide.steps.items[0]).toBe(action);
    }
  });

  it.each([["benign", benign], ["ambiguous", ambiguous]])("preserves the %s contrast", (_kind, text) => {
    const plan = buildPlanFromPastedText(text, "es");
    expect(plan.riskLevel).toBe("low");
    expect(plan.detectedEvidence?.signalCodes).toEqual([]);
    expect(plan.criticalRequest).toBeUndefined();
    const guide = createGuideExport(plan.riskLevel, "es", "", { source: "paste", evidence: plan.detectedEvidence });
    expect(guide.steps.items[0]).toBe("Verifica el mensaje por un canal oficial que ya conozcas, fuera del mensaje.");
  });
});
