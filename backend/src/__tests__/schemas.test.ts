import { describe, expect, it } from "vitest";
import {
  AnalyzedGuidePlanSchema,
  AnalyzeTextRequestSchema,
  AnalyzeTextResponseSchema,
  decodeBase64Image,
  GuideStepSchema
} from "../schemas.js";

describe("GuideStep & AnalyzedGuidePlan schemas", () => {
  it("requires a field definition when kind is input", () => {
    const res = GuideStepSchema.safeParse({
      id: "step-1",
      kind: "input",
      title: "Fecha de nacimiento",
      plainExplanation: "Escribe tu fecha de nacimiento."
    });
    expect(res.success).toBe(false);
  });

  it("requires options when inputType is select", () => {
    const res = GuideStepSchema.safeParse({
      id: "step-1",
      kind: "input",
      title: "Horario preferido",
      plainExplanation: "Elige un turno.",
      field: {
        name: "shift",
        label: "Turno",
        inputType: "select",
        required: true
      }
    });
    expect(res.success).toBe(false);
  });

  it("accepts analyzed plans with only information steps", () => {
    const onlyInfo = AnalyzedGuidePlanSchema.safeParse({
      id: "upload-1",
      sourceType: "upload",
      language: "es",
      title: "Boleta",
      summary: "Resumen simple.",
      riskLevel: "low",
      riskSummary: "Sin señales de alerta evidentes.",
      redFlags: [],
      detectedDomains: [],
      recommendedActions: ["Revisar vencimiento"],
      checklistRequirements: ["DNI"],
      steps: [
        {
          id: "s1",
          kind: "info",
          title: "Qué es",
          plainExplanation: "Es una boleta de prueba."
        }
      ]
    });
    expect(onlyInfo.success).toBe(true);
  });

  it("rejects analyzed plans with more than 12 steps", () => {
    const steps = Array.from({ length: 13 }, (_, idx) => ({
      id: `s${idx}`,
      kind: idx === 0 ? ("info" as const) : ("input" as const),
      title: `Paso ${idx + 1}`,
      plainExplanation: "Explicación clara.",
      ...(idx > 0
        ? {
            field: {
              name: `f${idx}`,
              label: `Campo ${idx}`,
              inputType: "text" as const,
              required: true
            }
          }
        : {})
    }));

    const res = AnalyzedGuidePlanSchema.safeParse({
      id: "upload-2",
      sourceType: "upload",
      language: "es",
      title: "Trámite largo",
      summary: "Resumen",
      riskLevel: "low",
      riskSummary: "Sin señales.",
      redFlags: [],
      detectedDomains: [],
      recommendedActions: ["Continuar"],
      checklistRequirements: [],
      steps
    });
    expect(res.success).toBe(false);
  });

  it("decodes valid base64 and rejects malformed strings", () => {
    const valid = decodeBase64Image(Buffer.from("hello-png").toString("base64"));
    expect(valid?.toString("utf8")).toBe("hello-png");
    expect(decodeBase64Image("not valid base64 !!!")).toBeNull();
  });
});

describe("AnalyzeText schemas", () => {
  it("accepts non-empty text up to 4000 characters and rejects empty or oversized input", () => {
    expect(AnalyzeTextRequestSchema.safeParse({ text: "Hola", language: "es" }).success).toBe(true);
    expect(AnalyzeTextRequestSchema.safeParse({ text: "a".repeat(4000), language: "en" }).success).toBe(true);
    expect(AnalyzeTextRequestSchema.safeParse({ text: "   ", language: "es" }).success).toBe(false);
    expect(AnalyzeTextRequestSchema.safeParse({ text: "a".repeat(4001), language: "en" }).success).toBe(false);
  });

  it("enforces strict closed-enum AnalyzeTextResponse without extra prose fields", () => {
    expect(
      AnalyzeTextResponseSchema.safeParse({
        riskLevel: "high",
        signalCodes: ["SENSITIVE_DATA_REQUEST"],
        criticalRequest: "credentials"
      }).success
    ).toBe(true);
    expect(
      AnalyzeTextResponseSchema.safeParse({
        riskLevel: "low",
        signalCodes: [],
        criticalRequest: "none",
        prose: "not allowed"
      }).success
    ).toBe(false);
    expect(
      AnalyzeTextResponseSchema.safeParse({
        riskLevel: "high",
        signalCodes: ["UNKNOWN_CODE"],
        criticalRequest: "none"
      }).success
    ).toBe(false);
  });
});
