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
