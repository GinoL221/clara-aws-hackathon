import {
  analyzeScamCore,
  normalizeForMatching,
  type CoreSignal
} from "../../../shared/scamCore";
import { COPY } from "../i18n/copy";
import { pastedTextExcess } from "./pastedText";
import type {
  GuidePlan,
  Language,
  SampleHighlight,
  SignalDetail
} from "../types/guide";

function mapNormalizedSpanToOriginal(cleanText: string, start: number, phraseLength: number): string {
  const prefix = [...cleanText].reduce(
    (state, char) => {
      if (state.normalized < start) state.original += char.length;
      state.normalized += normalizeForMatching(char).length;
      return state;
    },
    { normalized: 0, original: 0 }
  ).original;

  let normalizedLength = 0;
  let end = prefix;
  while (end < cleanText.length && normalizedLength < phraseLength) {
    const char = String.fromCodePoint(cleanText.codePointAt(end)!);
    normalizedLength += normalizeForMatching(char).length;
    end += char.length;
  }
  return cleanText.slice(prefix, end);
}

function buildFrontendSignal(
  signal: CoreSignal,
  language: Language,
  cleanText: string,
  core: ReturnType<typeof analyzeScamCore>
): { detail: SignalDetail; highlightPhrase?: string } {
  const isEs = language === "es";

  switch (signal.code) {
    case "URL_SHORTENER": {
      const list = core.shorteners.join(", ");
      const label = isEs
        ? `Enlace acortado oculta el destino real (${list})`
        : `Shortened link hides the real destination (${list})`;
      return {
        detail: {
          title: isEs ? "Enlace acortado" : "Shortened link",
          detail: label,
          icon: "link"
        },
        highlightPhrase: core.shortenerUrls[0]
      };
    }
    case "SUSPICIOUS_URL": {
      const listed =
        core.suspiciousHosts.length > 0
          ? core.suspiciousHosts.join(", ")
          : core.detectedDomains.join(", ");
      const label = isEs
        ? `Enlace o dominio sospechoso detectado (${listed})`
        : `Suspicious link or domain detected (${listed})`;
      return {
        detail: {
          title: isEs ? "Enlace que merece cuidado" : "Suspicious link",
          detail: label,
          icon: "link"
        },
        highlightPhrase: core.otherUrls[0]
      };
    }
    case "SENSITIVE_DATA_REQUEST": {
      const isHigh = signal.severity === "high";
      const label = isHigh
        ? isEs
          ? "Pide claves, códigos SMS, datos de tarjeta o transferencia urgente"
          : "Asks for passwords, SMS codes, card details, or urgent transfer"
        : isEs
          ? "Pide dinero; conviene verificar por un canal conocido"
          : "Asks for money; verify through a known channel";
      const highlightPhrase = core.sensitiveMatch
        ? mapNormalizedSpanToOriginal(cleanText, core.sensitiveMatch.index, core.sensitiveMatch.text.length)
        : undefined;
      return {
        detail: {
          title: isHigh
            ? isEs
              ? "Pedido de datos sensibles"
              : "Sensitive data request"
            : isEs
              ? "Pedido de dinero"
              : "Money request",
          detail: label,
          icon: "pin"
        },
        highlightPhrase
      };
    }
    case "ARTIFICIAL_URGENCY": {
      const label = isEs
        ? "Presiona con urgencia o amenazas de bloqueo inmediato"
        : "Pressures with artificial urgency or immediate suspension threats";
      return {
        detail: {
          title: isEs ? "Apuro o amenaza" : "Urgency pressure",
          detail: label,
          icon: "clock"
        },
        highlightPhrase: core.urgencyMatch
      };
    }
    case "IMPERSONATION_OR_LURE": {
      const label = isEs
        ? "Usa un pretexto frecuente en estafas (cambio de número, premio, reintegro o código por error)"
        : "Uses a frequent scam pretext (new phone number, prize, refund, or code sent by mistake)";
      return {
        detail: {
          title: isEs ? "Suplantación o engaño frecuente" : "Common impersonation or lure",
          detail: label,
          icon: "look"
        },
        highlightPhrase: core.impersonationMatch
      };
    }
  }
}

/**
 * Analyzes pasted message text locally using the shared deterministic anti-scam core.
 */
export function buildPlanFromPastedText(rawText: string, language: Language): GuidePlan {
  if (pastedTextExcess(rawText) > 0) {
    throw new RangeError("Pasted text exceeds the 4000 character limit");
  }

  const cleanText = rawText.trim();
  const core = analyzeScamCore(cleanText);

  const redFlags: string[] = [];
  const signalDetails: SignalDetail[] = [];
  const signalCodes = core.signals.map((signal) => signal.code);
  const highlights: SampleHighlight[] = [];

  core.signals.forEach((signal, index) => {
    const signalIndex = index + 1;
    const { detail, highlightPhrase } = buildFrontendSignal(
      signal,
      language,
      cleanText,
      core
    );
    redFlags.push(detail.detail);
    signalDetails.push(detail);
    if (highlightPhrase) {
      highlights.push({ phrase: highlightPhrase, signalIndex });
    }
  });

  const riskLevel = core.baselineRisk;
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
            "Verifica por el teléfono o sitio oficial que ya conoces, fuera del mensaje.",
            "Si tienes dudas, pide ayuda a una persona de confianza."
          ]
        : [
            "Verify through the official phone number or website you already know, independently of the message.",
            "If you are unsure, ask someone you trust for help."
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
    detectedDomains: core.detectedDomains,
    recommendedActions,
    checklistRequirements:
      core.detectedDomains.length > 0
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
    detectedEvidence: { signalCodes, flaggedDomains: core.flaggedDomains },
    ...(core.criticalRequest ? { criticalRequest: core.criticalRequest } : {}),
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
