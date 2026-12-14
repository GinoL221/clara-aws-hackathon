import type { Language, RiskLevel } from "./schemas.js";

export type ScamSignalCode =
  | "URL_SHORTENER"
  | "SUSPICIOUS_URL"
  | "SENSITIVE_DATA_REQUEST"
  | "ARTIFICIAL_URGENCY";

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
}

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "ow.ly",
  "is.gd"
]);

const HIGH_RISK_TLDS = new Set(["info", "xyz", "top", "click", "loan", "buzz", "gq", "tk", "ml", "cf", "work"]);

const URL_EXTRACT_RE =
  /(?:https?:\/\/|www\.)[^\s<>"')]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ly|com|net|org|info|xyz|top|click|loan|buzz|gq|tk|ml|cf|work)(?:\/[^\s<>"')]*)?/gi;

const IPV4_HOST_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

const SENSITIVE_DATA_RE =
  /\b(pin|clave|contrasena|password|token|codigo\s+sms|otp|cvv|cbu|alias\s+bancario|security\s+code|bank\s+card|tarjeta\s+de\s+(?:credito|debito)|transferencia\s+urgente)\b/i;

const ARTIFICIAL_URGENCY_RE =
  /\b(en\s+\d+\s+horas?|cuenta\s+bloqueada|ultimo\s+aviso|embargo|suspension\s+inmediata|24\s+horas|pago\s+inmediato|account\s+suspended|act\s+immediately|final\s+notice|avoid\s+penalty|within\s+\d+\s+hours?)\b/i;

function normalizeForMatching(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const RISK_ORDER: Record<RiskLevel, number> = {
  low: 0,
  medium: 1,
  high: 2
};

/**
 * Returns the stricter of two risk levels so AI output can never downgrade deterministic alerts.
 */
export function maxRiskLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  return RISK_ORDER[a] >= RISK_ORDER[b] ? a : b;
}

function extractDomainsAndUrls(text: string): {
  domains: string[];
  httpHosts: string[];
  hasHttpOnly: boolean;
} {
  const matches = text.match(URL_EXTRACT_RE) ?? [];
  const domains = new Set<string>();
  const httpHosts = new Set<string>();
  let hasHttpOnly = false;

  for (const rawMatch of matches) {
    const cleaned = rawMatch.replace(/[.,;:!?)]+$/, "");
    const isHttp = /^http:\/\//i.test(cleaned);
    if (isHttp) {
      hasHttpOnly = true;
    }
    const candidateUrl = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    try {
      const host = new URL(candidateUrl).hostname.toLowerCase().replace(/^www\./, "");
      if (host) {
        domains.add(host);
        if (isHttp) {
          httpHosts.add(host);
        }
      }
    } catch {
      // Ignore malformed tokens that do not parse as hostnames
    }
  }

  return { domains: [...domains].slice(0, 8), httpHosts: [...httpHosts].slice(0, 8), hasHttpOnly };
}

/**
 * Runs pure deterministic anti-scam heuristics over extracted OCR text before calling Bedrock.
 */
export function analyzeScamSignals(text: string): DeterministicScamAnalysis {
  const { domains, httpHosts, hasHttpOnly } = extractDomainsAndUrls(text);
  const normalizedText = normalizeForMatching(text);
  const signals: ScamSignal[] = [];

  const shorteners = domains.filter((host) => URL_SHORTENERS.has(host));
  if (shorteners.length > 0) {
    signals.push({
      code: "URL_SHORTENER",
      severity: "high",
      labelEs: `Enlace acortado oculta el destino real (${shorteners.join(", ")})`,
      labelEn: `Shortened link hides the real destination (${shorteners.join(", ")})`
    });
  }

  const suspiciousHosts = domains.filter((host) => {
    if (URL_SHORTENERS.has(host)) return false;
    if (IPV4_HOST_RE.test(host)) return true;
    const tld = host.split(".").pop() ?? "";
    return HIGH_RISK_TLDS.has(tld);
  });

  if (suspiciousHosts.length > 0 || (hasHttpOnly && domains.length > 0)) {
    const listed = suspiciousHosts.length > 0 ? suspiciousHosts.join(", ") : domains.join(", ");
    signals.push({
      code: "SUSPICIOUS_URL",
      severity: "high",
      labelEs: `Enlace o dominio sospechoso detectado (${listed})`,
      labelEn: `Suspicious link or domain detected (${listed})`
    });
  }

  if (SENSITIVE_DATA_RE.test(normalizedText)) {
    signals.push({
      code: "SENSITIVE_DATA_REQUEST",
      severity: "high",
      labelEs: "Pide claves, códigos SMS, datos de tarjeta o transferencia urgente",
      labelEn: "Asks for passwords, SMS codes, card details, or urgent payment"
    });
  }

  if (ARTIFICIAL_URGENCY_RE.test(normalizedText)) {
    signals.push({
      code: "ARTIFICIAL_URGENCY",
      severity: "medium",
      labelEs: "Presiona con urgencia o amenazas de bloqueo inmediato",
      labelEn: "Pressures with artificial urgency or immediate suspension threats"
    });
  }

  const highCount = signals.filter((s) => s.severity === "high").length;
  const mediumCount = signals.filter((s) => s.severity === "medium").length;

  let baselineRisk: RiskLevel = "low";
  if (highCount > 0 || mediumCount >= 2) {
    baselineRisk = "high";
  } else if (mediumCount === 1) {
    baselineRisk = "medium";
  }

  const flaggedDomains = [
    ...new Set([...shorteners, ...suspiciousHosts, ...(hasHttpOnly ? httpHosts : [])])
  ].slice(0, 8);

  return {
    baselineRisk,
    detectedDomains: domains,
    flaggedDomains,
    signals
  };
}

/**
 * Returns localized deterministic red-flag labels ready to merge into a GuidePlan.
 */
export function formatSignalLabels(signals: ScamSignal[], language: Language): string[] {
  return signals.map((signal) => (language === "es" ? signal.labelEs : signal.labelEn));
}
