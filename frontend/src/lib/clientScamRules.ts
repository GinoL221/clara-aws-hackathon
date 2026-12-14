import { COPY } from "../i18n/copy";
import type {
  GuidePlan,
  Language,
  RiskLevel,
  SampleHighlight,
  ScamSignalCode,
  SignalDetail
} from "../types/guide";

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "ow.ly",
  "is.gd",
  "rebrand.ly",
  "tiny.cc"
]);

const HIGH_RISK_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "loan",
  "buzz",
  "gq",
  "tk",
  "ml",
  "cf",
  "work",
  "info",
  "vip",
  "icu",
  "cc"
]);

const URL_EXTRACT_RE =
  /(?:https?:\/\/|www\.)[^\s<>"')]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ly|cc|com|net|org|info|xyz|top|click|loan|buzz|gq|tk|ml|cf|work|vip|icu)(?:\/[^\s<>"')]*)?/gi;

const IPV4_HOST_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

const SENSITIVE_DATA_RE =
  /\b(pin|clave|contrasena|password|token|codigo\s+sms|codigo\s+de\s+verificacion|codigo\s+de\s+6\s+digitos|verification\s+code|6-?digit\s+code|otp|cvv|cbu|cvu|alias\s+bancario|security\s+code|bank\s+card|tarjeta\s+de\s+(?:credito|debito)|datos\s+de\s+(?:tu\s+)?tarjeta|transferencia\s+urgente|anydesk|teamviewer|acceso\s+remoto|remote\s+access)\b/i;

const ARTIFICIAL_URGENCY_RE =
  /\b(en\s+\d+\s+horas?|cuenta\s+bloqueada|bloqueo\s+preventivo|ultimo\s+aviso|embargo|suspension\s+inmediata|cierre\s+definitivo|24\s+horas|pago\s+inmediato|hoy\s+mismo|account\s+suspended|account\s+locked|act\s+immediately|final\s+notice|avoid\s+penalty|within\s+\d+\s+hours?)\b/i;

const IMPERSONATION_OR_LURE_RE =
  /\b(cambie\s+de\s+numero|se\s+me\s+rompio\s+el\s+celular|nuevo\s+numero\s+de\s+whatsapp|got\s+a\s+new\s+number|new\s+phone\s+number|ganaste\s+un\s+premio|premio\s+ganado|you\s+won\s+a\s+prize|reintegro\s+pendiente|reembolso\s+pendiente|tax\s+refund|prestamo\s+preaprobado|pre-?approved\s+loan|tarjeta\s+de\s+regalo|gift\s+card|te\s+mande\s+un\s+codigo\s+por\s+error|sent\s+you\s+a\s+code\s+by\s+mistake)\b/i;

function normalizeForMatching(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Analyzes pasted message text locally using the same anti-scam heuristics as the backend.
 */
export function buildPlanFromPastedText(rawText: string, language: Language): GuidePlan {
  const cleanText = rawText.trim().slice(0, 4000);
  const normalized = normalizeForMatching(cleanText);
  const matches = cleanText.match(URL_EXTRACT_RE) ?? [];

  const domains = new Set<string>();
  const httpHosts = new Set<string>();
  const shortenerUrls: string[] = [];
  const otherUrls: string[] = [];
  let hasHttpOnly = false;

  for (const match of matches) {
    const cleaned = match.replace(/[.,;:!?)]+$/, "");
    const isHttp = /^http:\/\//i.test(cleaned);
    if (isHttp) {
      hasHttpOnly = true;
    }
    const candidate = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    try {
      const host = new URL(candidate).hostname.toLowerCase().replace(/^www\./, "");
      if (host) {
        domains.add(host);
        if (isHttp) {
          httpHosts.add(host);
        }
        if (URL_SHORTENERS.has(host)) {
          shortenerUrls.push(cleaned);
        } else {
          otherUrls.push(cleaned);
        }
      }
    } catch {
      // Ignore unparseable URL-like tokens
    }
  }

  const detectedDomains = [...domains].slice(0, 8);
  const shorteners = detectedDomains.filter((host) => URL_SHORTENERS.has(host));
  const suspiciousHosts = detectedDomains.filter((host) => {
    if (URL_SHORTENERS.has(host)) return false;
    if (IPV4_HOST_RE.test(host)) return true;
    const tld = host.split(".").pop() ?? "";
    return HIGH_RISK_TLDS.has(tld);
  });
  const flaggedDomains = [...new Set([...shorteners, ...suspiciousHosts, ...httpHosts])].slice(0, 8);

  const redFlags: string[] = [];
  const signalDetails: SignalDetail[] = [];
  const signalCodes: ScamSignalCode[] = [];
  const highlights: SampleHighlight[] = [];
  let highCount = 0;
  let mediumCount = 0;

  if (shorteners.length > 0) {
    highCount += 1;
    signalCodes.push("URL_SHORTENER");
    const idx = signalDetails.length + 1;
    const label =
      language === "es"
        ? `Enlace acortado oculta el destino real (${shorteners.join(", ")})`
        : `Shortened link hides the real destination (${shorteners.join(", ")})`;
    redFlags.push(label);
    signalDetails.push({
      title: language === "es" ? "Enlace acortado" : "Shortened link",
      detail: label,
      icon: "link"
    });
    if (shortenerUrls[0]) {
      highlights.push({ phrase: shortenerUrls[0], signalIndex: idx });
    }
  }

  if (suspiciousHosts.length > 0 || (hasHttpOnly && detectedDomains.length > 0)) {
    highCount += 1;
    signalCodes.push("SUSPICIOUS_URL");
    const idx = signalDetails.length + 1;
    const listed =
      suspiciousHosts.length > 0 ? suspiciousHosts.join(", ") : detectedDomains.join(", ");
    const label =
      language === "es"
        ? `Enlace o dominio sospechoso detectado (${listed})`
        : `Suspicious link or domain detected (${listed})`;
    redFlags.push(label);
    signalDetails.push({
      title: language === "es" ? "Enlace que merece cuidado" : "Suspicious link",
      detail: label,
      icon: "link"
    });
    if (otherUrls[0]) {
      highlights.push({ phrase: otherUrls[0], signalIndex: idx });
    }
  }

  const sensitiveMatch = normalized.match(SENSITIVE_DATA_RE);
  if (sensitiveMatch) {
    highCount += 1;
    signalCodes.push("SENSITIVE_DATA_REQUEST");
    const idx = signalDetails.length + 1;
    const label =
      language === "es"
        ? "Pide claves, códigos SMS, datos de tarjeta o transferencia urgente"
        : "Asks for passwords, SMS codes, card details, or urgent transfer";
    redFlags.push(label);
    signalDetails.push({
      title: language === "es" ? "Pedido de datos sensibles" : "Sensitive data request",
      detail: label,
      icon: "pin"
    });
    highlights.push({ phrase: sensitiveMatch[0], signalIndex: idx });
  }

  const urgencyMatch = normalized.match(ARTIFICIAL_URGENCY_RE);
  if (urgencyMatch) {
    mediumCount += 1;
    signalCodes.push("ARTIFICIAL_URGENCY");
    const idx = signalDetails.length + 1;
    const label =
      language === "es"
        ? "Presiona con urgencia o amenazas de bloqueo inmediato"
        : "Pressures with artificial urgency or immediate suspension threats";
    redFlags.push(label);
    signalDetails.push({
      title: language === "es" ? "Apuro o amenaza" : "Urgency pressure",
      detail: label,
      icon: "clock"
    });
    highlights.push({ phrase: urgencyMatch[0], signalIndex: idx });
  }

  const impersonationMatch = normalized.match(IMPERSONATION_OR_LURE_RE);
  if (impersonationMatch) {
    mediumCount += 1;
    signalCodes.push("IMPERSONATION_OR_LURE");
    const idx = signalDetails.length + 1;
    const label =
      language === "es"
        ? "Usa un pretexto frecuente en estafas (cambio de número, premio, reintegro o código por error)"
        : "Uses a frequent scam pretext (new phone number, prize, refund, or code sent by mistake)";
    redFlags.push(label);
    signalDetails.push({
      title:
        language === "es"
          ? "Suplantación o engaño frecuente"
          : "Common impersonation or lure",
      detail: label,
      icon: "look"
    });
    highlights.push({ phrase: impersonationMatch[0], signalIndex: idx });
  }

  let riskLevel: RiskLevel = "low";
  if (highCount > 0 || mediumCount >= 2) {
    riskLevel = "high";
  } else if (mediumCount === 1) {
    riskLevel = "medium";
  }

  const isEs = language === "es";

  const riskSummary =
    riskLevel === "high"
      ? isEs
        ? "Encontramos señales claras de posible estafa. No toques enlaces ni entregues claves."
        : "We found clear warning signs of a possible scam. Do not tap links or share passwords."
      : riskLevel === "medium"
        ? isEs
          ? "Este mensaje tiene una señal que conviene verificar por un canal oficial antes de actuar."
          : "This message has a warning sign worth checking through an official channel before acting."
        : COPY[language].lowRiskNuance;

  const recommendedActions =
    riskLevel === "low"
      ? isEs
        ? [
            "Si tienes dudas, confirma por el teléfono o sitio oficial que ya conoces.",
            "Guarda una copia o captura si se trata de un turno o trámite que vas a realizar."
          ]
        : [
            "If you have any doubts, confirm through the official phone number or website you already know.",
            "Keep a copy if this is an appointment or procedure you plan to complete."
          ]
      : isEs
        ? [
            "No abras los enlaces ni descargues archivos desde este mensaje.",
            "No compartas PIN, contraseñas, códigos SMS ni datos de tarjeta.",
            "Verifica entrando directamente al sitio o teléfono oficial de la empresa u organismo."
          ]
        : [
            "Do not open links or download files from this message.",
            "Do not share PINs, passwords, SMS codes, or card details.",
            "Verify directly through the official website or phone number you already trust."
          ];

  return {
    id: `pasted-${Date.now()}`,
    sourceType: "upload",
    language,
    title: isEs ? "Mensaje pegado para revisar" : "Pasted message check",
    summary:
      riskLevel === "low"
        ? isEs
          ? "Revisamos el texto que pegaste y no detectamos pedidos de claves, apuro ni enlaces sospechosos."
          : "We checked the text you pasted and found no password requests, artificial urgency, or suspicious links."
        : isEs
          ? `Revisamos el texto que pegaste y encontramos ${redFlags.length} señal${redFlags.length === 1 ? "" : "es"} para tener en cuenta antes de actuar.`
          : `We checked the text you pasted and found ${redFlags.length} warning sign${redFlags.length === 1 ? "" : "s"} to check before acting.`,
    riskLevel,
    riskSummary,
    redFlags,
    detectedDomains,
    recommendedActions,
    checklistRequirements:
      detectedDomains.length > 0
        ? [
            isEs
              ? "El sitio o teléfono oficial de la entidad (no el del mensaje)"
              : "The official website or phone number of the organization (not from the message)"
          ]
        : [
            isEs
              ? "Teléfono o canal oficial por si quieres confirmar algún dato"
              : "Official phone number or channel in case you want to confirm details"
          ],
    signalDetails,
    detectedEvidence: { signalCodes, flaggedDomains },
    sampleMessage: {
      text: cleanText,
      sender: isEs ? "Texto pegado por ti" : "Text pasted by you",
      highlights
    },
    steps: [
      {
        id: "paste-1",
        kind: "info",
        title: isEs ? "Qué dice el mensaje en palabras simples" : "What the message says in plain words",
        plainExplanation:
          riskLevel === "low"
            ? isEs
              ? "El texto no muestra señales automáticas de estafa. Aun así, recuerda confirmar por un canal oficial si algo no te cierra."
              : "The text shows no automatic scam signals. Still, remember to confirm through an official channel if anything feels off."
            : isEs
              ? "El mensaje intenta que actúes rápido o uses un enlace o dato sensible. Verifica siempre por fuera del mensaje."
              : "The message pushes you to act quickly or asks for a link or sensitive detail. Always verify outside the message.",
        alertText:
          riskLevel === "low"
            ? undefined
            : isEs
              ? "No respondas ni toques enlaces hasta confirmar por tu cuenta."
              : "Do not reply or tap links until you verify independently."
      }
    ],
    offlineStepHelp: {
      "paste-1": {
        explanation:
          riskLevel === "low"
            ? isEs
              ? "No encontramos enlaces acortados ni pedidos de PIN, pero ningún detector automático reemplaza verificar por un canal oficial."
              : "We found no shortened links or PIN requests, but no automatic check replaces verifying through an official channel."
            : isEs
              ? "Cuando un mensaje mete apuro, pide códigos o usa enlaces extraños, la regla segura es frenar y consultar por un número oficial."
              : "When a message rushes you, asks for codes, or uses unfamiliar links, the safe rule is to pause and check via an official number.",
        example: isEs
          ? "Busca el teléfono en tu factura, tarjeta o sitio oficial que ya conoces."
          : "Look up the phone number on your card, bill, or official site you already know."
      }
    }
  };
}
