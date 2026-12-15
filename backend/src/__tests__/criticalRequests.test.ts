import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeScamSignals } from "../scamRules.js";

const cases: { name: string; request: string; benign: string; ambiguous: string }[] = JSON.parse(readFileSync(
  new URL("../../../frontend/e2e/fixtures/critical-development-cases.json", import.meta.url), "utf8"
));

const warnings: { name: string; text: string; risk: string; codes: string[] }[] = JSON.parse(readFileSync(
  new URL("../../../frontend/e2e/fixtures/critical-warning-cases.json", import.meta.url), "utf8"
));

it.each(warnings)("distinguishes remote control context: $name", ({ text, risk, codes }) => {
  const result = analyzeScamSignals(text);
  expect(result.baselineRisk).toBe(risk);
  expect(result.signals.map(({ code }) => code)).toEqual(codes);
});

it.each([
  "Anotá acá la clave del wifi para cuando vengan los chicos.",
  "Escribí acá el pin de la ubicación del cumpleaños.",
  "Autorizá que maneje tu equipo de ventas mientras estás de vacaciones."
])("does not flag an ordinary request: %s", (text) => {
  const result = analyzeScamSignals(text);
  expect(result.baselineRisk).toBe("low");
  expect(result.signals).toEqual([]);
});

describe.each(cases)("$name", ({ request, benign, ambiguous }) => {
  it("rates the request high using the existing signal", () => {
    const result = analyzeScamSignals(request);
    expect(result.baselineRisk).toBe("high");
    expect(result.signals.map(({ code, severity }) => ({ code, severity }))).toEqual([
      { code: "SENSITIVE_DATA_REQUEST", severity: "high" }
    ]);
  });

  it.each([["benign", benign], ["ambiguous", ambiguous]])("preserves the %s contrast", (_kind, text) => {
    const result = analyzeScamSignals(text);
    expect(result.baselineRisk).toBe("low");
    expect(result.signals).toEqual([]);
  });
});
