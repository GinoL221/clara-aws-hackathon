import { describe, expect, it } from "vitest";
import { analyzeScamSignals, formatSignalLabels, maxRiskLevel } from "../scamRules.js";

describe("scamRules deterministic detection", () => {
  it("marks legitimate medical appointment notices as low risk with zero signals", () => {
    const result = analyzeScamSignals(
      "Hospital Central: Turno médico confirmado para el lunes 14 a las 10:00 hs. Traer orden médica y credencial."
    );
    expect(result.baselineRisk).toBe("low");
    expect(result.signals).toEqual([]);
    expect(result.detectedDomains).toEqual([]);
  });

  it("detects URL shorteners, artificial urgency, and sensitive data requests in fake bank SMS", () => {
    const result = analyzeScamSignals(
      "AVISO: Su cuenta bloqueada en 2 horas. Ingrese su clave y token SMS en https://bit.ly/banco-ok"
    );
    expect(result.baselineRisk).toBe("high");
    expect(result.detectedDomains).toContain("bit.ly");
    expect(result.signals.map((s) => s.code)).toEqual(
      expect.arrayContaining(["URL_SHORTENER", "SENSITIVE_DATA_REQUEST", "ARTIFICIAL_URGENCY"])
    );
    const esLabels = formatSignalLabels(result.signals, "es");
    expect(esLabels.some((label) => label.includes("bit.ly"))).toBe(true);
  });

  it("detects high-risk TLDs and raw HTTP links", () => {
    const result = analyzeScamSignals("Valida tu envio en http://correo-aviso.xyz/pago");
    expect(result.baselineRisk).toBe("high");
    expect(result.detectedDomains).toContain("correo-aviso.xyz");
    expect(result.signals.some((s) => s.code === "SUSPICIOUS_URL")).toBe(true);
  });

  it("flags single artificial urgency phrase as at least medium risk", () => {
    const result = analyzeScamSignals("Último aviso de vencimiento de factura. Evite recargos.");
    expect(result.baselineRisk).toBe("medium");
    expect(result.signals.map((s) => s.code)).toEqual(["ARTIFICIAL_URGENCY"]);
  });

  it("never downgrades risk level via maxRiskLevel", () => {
    expect(maxRiskLevel("low", "high")).toBe("high");
    expect(maxRiskLevel("medium", "low")).toBe("medium");
    expect(maxRiskLevel("high", "medium")).toBe("high");
  });

  it("flags held-parcel fee phishing with .info domain as high risk", () => {
    const result = analyzeScamSignals(
      "Su paquete #AR-4029 está retenido en depósito por falta de tasa aduanera de USD 1,90. Abone hoy en envio-rapido.info/pagar para liberar el envío."
    );
    expect(result.baselineRisk).toBe("high");
    expect(result.detectedDomains).toContain("envio-rapido.info");
    expect(result.signals.map((s) => s.code)).toContain("SUSPICIOUS_URL");
    expect(result.flaggedDomains).toEqual(["envio-rapido.info"]);
  });

  it("exposes only flagged bare domains and excludes benign HTTPS domains", () => {
    const result = analyzeScamSignals(
      "Consulte https://hospitalcentral.org/turno o abra bit.ly/ruta?token=privado"
    );
    expect(result.detectedDomains).toEqual(["hospitalcentral.org", "bit.ly"]);
    expect(result.flaggedDomains).toEqual(["bit.ly"]);
  });
});

describe("official-typology synthetic benchmark (INCIBE, FTC, NCSC, BCRA/UFECI)", () => {
  const cases = [
    {
      name: "BCRA/UFECI WhatsApp 6-digit hijack",
      text: "Hola, te mandé un código por error, ¿me pasás el código de 6 dígitos?",
      expectedRisk: "high",
      expectedCodes: ["SENSITIVE_DATA_REQUEST", "IMPERSONATION_OR_LURE"],
      expectedFlagged: []
    },
    {
      name: "INCIBE family emergency impersonation with transfer",
      text: "Hola mamá, se me rompió el celular y cambié de número, ¿me hacés una transferencia urgente?",
      expectedRisk: "high",
      expectedCodes: ["IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST"],
      expectedFlagged: []
    },
    {
      name: "INCIBE new-number lure alone",
      text: "Hola papá, cambié de número, agendame este.",
      expectedRisk: "medium",
      expectedCodes: ["IMPERSONATION_OR_LURE"],
      expectedFlagged: []
    },
    {
      name: "FTC tech support remote access tool",
      text: "Detectamos un problema en su cuenta, instale AnyDesk para soporte técnico.",
      expectedRisk: "high",
      expectedCodes: ["SENSITIVE_DATA_REQUEST"],
      expectedFlagged: []
    },
    {
      name: "FTC tax refund + gift card + urgency (EN)",
      text: "You have a pending tax refund. Act immediately and confirm with a gift card.",
      expectedRisk: "high",
      expectedCodes: ["IMPERSONATION_OR_LURE", "ARTIFICIAL_URGENCY"],
      expectedFlagged: []
    },
    {
      name: "BCRA fake refund + CVU + urgency",
      text: "Tenés un reintegro pendiente de tu banco, confirmá tu CVU hoy mismo.",
      expectedRisk: "high",
      expectedCodes: ["IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST", "ARTIFICIAL_URGENCY"],
      expectedFlagged: []
    },
    {
      name: "NCSC UK held parcel smishing (EN)",
      text: "Final notice: your parcel is held at royal-track.xyz. Pay within 24 hours.",
      expectedRisk: "high",
      expectedCodes: ["SUSPICIOUS_URL", "ARTIFICIAL_URGENCY"],
      expectedFlagged: ["royal-track.xyz"]
    },
    {
      name: "FTC pre-approved loan lure (EN)",
      text: "Congratulations, you have a pre-approved loan waiting today.",
      expectedRisk: "medium",
      expectedCodes: ["IMPERSONATION_OR_LURE"],
      expectedFlagged: []
    },
    {
      name: "Negative control 1: benign utility notice",
      text: "Factura de luz disponible para consulta en el sitio oficial. Vencimiento 20/12.",
      expectedRisk: "low",
      expectedCodes: [],
      expectedFlagged: []
    },
    {
      name: "Negative control 2: benign family message",
      text: "Hola abuela, ¿venís a almorzar el domingo a las 13?",
      expectedRisk: "low",
      expectedCodes: [],
      expectedFlagged: []
    }
  ] as const;

  it.each(cases)("$name", ({ text, expectedRisk, expectedCodes, expectedFlagged }) => {
    const result = analyzeScamSignals(text);
    expect(result.baselineRisk).toBe(expectedRisk);
    expect(result.signals.map((s) => s.code)).toEqual(expect.arrayContaining([...expectedCodes]));
    expect(result.signals).toHaveLength(expectedCodes.length);
    expect(result.flaggedDomains).toEqual([...expectedFlagged]);
  });
});
