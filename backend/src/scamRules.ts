import {
  analyzeScamCore,
  maxRiskLevel,
  type CriticalRequest,
  type ScamSignalCode
} from "../../shared/scamCore.js";
import type { Language, RiskLevel } from "./schemas.js";

export type { ScamSignalCode };
export { maxRiskLevel };

export interface ScamSignal {
  code: ScamSignalCode;
  severity: "medium" | "high";
  labelEs: string;
  labelEn: string;
}

export interface DeterministicScamAnalysis {
  baselineRisk: RiskLevel;
  detectedDomains: string[];
  flaggedDomains: string[];
  signals: ScamSignal[];
  criticalRequest?: CriticalRequest;
}

function buildBackendSignal(
  code: ScamSignalCode,
  severity: "medium" | "high",
  core: ReturnType<typeof analyzeScamCore>
): ScamSignal {
  switch (code) {
    case "URL_SHORTENER": {
      const list = core.shorteners.join(", ");
      return {
        code,
        severity,
        labelEs: `Enlace acortado oculta el destino real (${list})`,
        labelEn: `Shortened link hides the real destination (${list})`
      };
    }
    case "SUSPICIOUS_URL": {
      const listed =
        core.suspiciousHosts.length > 0
          ? core.suspiciousHosts.join(", ")
          : core.detectedDomains.join(", ");
      return {
        code,
        severity,
        labelEs: `Enlace o dominio sospechoso detectado (${listed})`,
        labelEn: `Suspicious link or domain detected (${listed})`
      };
    }
    case "SENSITIVE_DATA_REQUEST":
      return {
        code,
        severity,
        labelEs:
          severity === "high"
            ? "Pide claves, códigos SMS, datos de tarjeta o transferencia urgente"
            : "Pide dinero; conviene verificar por un canal conocido",
        labelEn:
          severity === "high"
            ? "Asks for passwords, SMS codes, card details, or urgent payment"
            : "Asks for money; verify through a known channel"
      };
    case "ARTIFICIAL_URGENCY":
      return {
        code,
        severity,
        labelEs: "Presiona con urgencia o amenazas de bloqueo inmediato",
        labelEn: "Pressures with artificial urgency or immediate suspension threats"
      };
    case "IMPERSONATION_OR_LURE":
      return {
        code,
        severity,
        labelEs:
          "Usa un pretexto frecuente en estafas (cambio de número, premio, reintegro o código por error)",
        labelEn:
          "Uses a frequent scam pretext (new phone number, prize, refund, or code sent by mistake)"
      };
  }
}

/**
 * Runs pure deterministic anti-scam heuristics over extracted OCR text before calling Bedrock.
 */
export function analyzeScamSignals(text: string): DeterministicScamAnalysis {
  const core = analyzeScamCore(text);
  const signals = core.signals.map((signal) =>
    buildBackendSignal(signal.code, signal.severity, core)
  );

  return {
    baselineRisk: core.baselineRisk,
    detectedDomains: core.detectedDomains,
    flaggedDomains: core.flaggedDomains,
    signals,
    ...(core.criticalRequest ? { criticalRequest: core.criticalRequest } : {})
  };
}

/**
 * Returns localized deterministic red-flag labels ready to merge into a GuidePlan.
 */
export function formatSignalLabels(signals: ScamSignal[], language: Language): string[] {
  return signals.map((signal) => (language === "es" ? signal.labelEs : signal.labelEn));
}
