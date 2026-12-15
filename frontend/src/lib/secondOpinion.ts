import { COPY } from "../i18n/copy";
import type {
  GuidePlan,
  Language,
  RiskLevel,
  ScamSignalCode,
  SignalDetail,
  TextSecondOpinionResponse
} from "../types/guide";

const RISK_ORDER: Record<RiskLevel, number> = {
  low: 0,
  medium: 1,
  high: 2
};

const SIGNAL_ICON: Record<ScamSignalCode, SignalDetail["icon"]> = {
  URL_SHORTENER: "link",
  SUSPICIOUS_URL: "link",
  SENSITIVE_DATA_REQUEST: "pin",
  ARTIFICIAL_URGENCY: "clock",
  IMPERSONATION_OR_LURE: "look"
};

/**
 * Merges a closed-enum AI second opinion into a local pasted-text plan while strictly preserving the deterministic floor.
 */
export function applyAiSecondOpinion(
  localPlan: GuidePlan,
  response: TextSecondOpinionResponse,
  language: Language
): GuidePlan {
  const isEs = language === "es";
  const mergedRisk: RiskLevel =
    RISK_ORDER[localPlan.riskLevel] >= RISK_ORDER[response.riskLevel]
      ? localPlan.riskLevel
      : response.riskLevel;

  const existingCodes = localPlan.detectedEvidence?.signalCodes ?? [];
  const mergedCodes = [...new Set([...existingCodes, ...response.signalCodes])].slice(0, 5);
  const existingSet = new Set(existingCodes);
  const catalog = COPY[language].result.photoSignals;

  const addedDetails: SignalDetail[] = mergedCodes
    .filter((code) => !existingSet.has(code))
    .map((code) => ({
      title: catalog[code].title,
      detail: catalog[code].detail,
      icon: SIGNAL_ICON[code]
    }));

  const mergedDetails = [...(localPlan.signalDetails ?? []), ...addedDetails];
  const mergedRedFlags = [
    ...localPlan.redFlags,
    ...addedDetails.map((item) => item.detail)
  ].slice(0, 8);

  const mergedCritical =
    localPlan.criticalRequest ??
    (response.criticalRequest !== "none" ? response.criticalRequest : undefined);

  const riskSummary =
    mergedRisk === "high"
      ? isEs
        ? "Encontramos señales claras de posible estafa. No toques enlaces ni entregues claves."
        : "We found clear warning signs of a possible scam. Do not tap links or share passwords."
      : mergedRisk === "medium"
        ? isEs
          ? "Este mensaje tiene una señal que conviene verificar por un canal oficial antes de actuar."
          : "This message has a warning sign worth checking through an official channel before acting."
        : COPY[language].lowRiskNuance;

  return {
    ...localPlan,
    riskLevel: mergedRisk,
    riskSummary,
    redFlags: mergedRedFlags,
    signalDetails: mergedDetails,
    detectedEvidence: {
      signalCodes: mergedCodes,
      flaggedDomains: localPlan.detectedEvidence?.flaggedDomains ?? []
    },
    ...(mergedCritical ? { criticalRequest: mergedCritical } : {})
  };
}
