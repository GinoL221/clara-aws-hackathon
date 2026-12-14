import { COPY } from "../i18n/copy";
import type { Language, PhotoEvidence, RiskLevel, ScamSignalCode } from "../types/guide";

type Section = { heading: string; items: readonly string[] };
export type ExportSource = "preset" | "paste" | "upload";

export interface GuideExport {
  language: Language;
  level: RiskLevel;
  isSample: boolean;
  sampleTag: string;
  title: string;
  date: string;
  scope: string;
  risk: string;
  reason: string;
  signals: Section | null;
  avoid: Section;
  recovery: Section | null;
  steps: Section;
  footer: string;
}

export interface CreateGuideExportOptions {
  source?: ExportSource;
  presetTitle?: string;
  evidence?: PhotoEvidence;
}

const VALID_SIGNAL_CODES = new Set<ScamSignalCode>([
  "URL_SHORTENER",
  "SUSPICIOUS_URL",
  "SENSITIVE_DATA_REQUEST",
  "ARTIFICIAL_URGENCY",
  "IMPERSONATION_OR_LURE"
]);
const BARE_DOMAIN_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;

function sanitizeFlaggedDomain(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const host = new URL(candidate).hostname.toLowerCase().replace(/^www\./, "");
    return BARE_DOMAIN_RE.test(host) ? host : null;
  } catch {
    return null;
  }
}

const SIGNAL_ACTION_STEPS: Record<Language, Record<ScamSignalCode, string>> = {
  es: {
    URL_SHORTENER: "No abras el enlace acortado ni reenvíes el link a otras personas.",
    SUSPICIOUS_URL: "No abras el enlace del mensaje; busca la página oficial por tu cuenta.",
    SENSITIVE_DATA_REQUEST:
      "No entregues claves, códigos de 6 dígitos ni instales aplicaciones de acceso remoto.",
    IMPERSONATION_OR_LURE:
      "Si dicen ser un familiar o una entidad, llama primero a su número anterior de confianza.",
    ARTIFICIAL_URGENCY:
      "Ignora el apuro o amenaza de bloqueo: las entidades reales no te obligan a pagar en minutos."
  },
  en: {
    URL_SHORTENER: "Do not open the shortened link or forward it to others.",
    SUSPICIOUS_URL: "Do not open the link in the message; look up the official site on your own.",
    SENSITIVE_DATA_REQUEST:
      "Never share passwords, 6-digit codes, or install remote-access apps.",
    IMPERSONATION_OR_LURE:
      "If they claim to be family or an agency, call their previous trusted number first.",
    ARTIFICIAL_URGENCY:
      "Ignore the deadline threat: real organizations do not force you to pay within minutes."
  }
};

function buildStepsSection(
  level: RiskLevel,
  language: Language,
  evidence?: PhotoEvidence
): Section {
  const base = copy[language].stepsByRisk[level];
  if (!evidence || evidence.signalCodes.length === 0) {
    return base;
  }

  const extraSteps: string[] = [];
  const seen = new Set<string>();
  for (const code of evidence.signalCodes) {
    if (!VALID_SIGNAL_CODES.has(code)) continue;
    const step = SIGNAL_ACTION_STEPS[language][code];
    if (!seen.has(step)) {
      seen.add(step);
      extraSteps.push(step);
      if (extraSteps.length >= 2) break;
    }
  }

  return {
    heading: base.heading,
    items: [...extraSteps, ...base.items]
  };
}

function buildSignalsSection(language: Language, evidence?: PhotoEvidence): Section | null {
  if (!evidence) return null;
  const catalog = COPY[language].result.photoSignals;
  const items: string[] = [];
  const seenCodes = new Set<ScamSignalCode>();

  for (const code of evidence.signalCodes) {
    if (!VALID_SIGNAL_CODES.has(code) || seenCodes.has(code)) continue;
    seenCodes.add(code);
    const entry = catalog[code];
    items.push(`${entry.title}: ${entry.detail}`);
  }

  const safeDomains = [
    ...new Set(
      evidence.flaggedDomains
        .map(sanitizeFlaggedDomain)
        .filter((domain): domain is string => domain !== null)
    )
  ].slice(0, 8);

  if (safeDomains.length > 0) {
    items.push(`${COPY[language].result.photoDomainsLabel}: ${safeDomains.join(", ")}`);
  }

  if (items.length === 0) return null;
  return {
    heading: language === "es" ? "Señales detectadas" : "Detected warning signs",
    items
  };
}

const copy = {
  es: {
    sampleTitle: "Guía de prueba",
    sampleTag: "Guía de prueba",
    pasteTitle: "Guía para revisar un mensaje",
    photoTitle: "Guía para revisar una foto",
    date: "Guía generada el",
    scope: "Orientación general; no reemplaza al canal oficial ni el asesoramiento legal o médico.",
    levels: {
      high: ["Peligro", "El mensaje presenta señales que requieren mucha precaución. No actúes sin verificar."],
      medium: ["Cuidado", "El mensaje presenta señales que conviene verificar antes de actuar."],
      low: ["Sin señales claras", "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje."]
    },
    avoidByRisk: {
      high: {
        heading: "Qué evitar",
        items: [
          "No compartas contraseñas, códigos ni datos de tarjeta a partir del mensaje.",
          "No abras enlaces ni hagas pagos antes de verificar."
        ]
      },
      medium: {
        heading: "Qué evitar",
        items: [
          "No compartas contraseñas, códigos ni datos de tarjeta a partir del mensaje.",
          "No abras enlaces ni hagas pagos antes de verificar."
        ]
      },
      low: {
        heading: "Qué evitar",
        items: [
          "No entregues claves ni hagas pagos si algo no coincide con lo habitual.",
          "Si no reconoces al remitente, evita usar los enlaces del mensaje."
        ]
      }
    },
    recovery: {
      heading: "Si ya abriste el enlace, diste datos o pagaste",
      items: [
        "Solo abrí el enlace: No ingreses más datos ni descargues nada.",
        "Compartí una contraseña: Cambia la contraseña desde la aplicación o web oficial.",
        "Pagué o compartí datos de tarjeta: Contacta a tu banco por un número oficial y consulta cómo proteger tu tarjeta."
      ]
    },
    stepsByRisk: {
      high: {
        heading: "Qué hacer ahora",
        items: [
          "Verifica el mensaje por un canal oficial que ya conozcas.",
          "Si tienes dudas, pide ayuda a una persona de confianza."
        ]
      },
      medium: {
        heading: "Qué hacer ahora",
        items: [
          "Verifica el mensaje por un canal oficial que ya conozcas.",
          "Si tienes dudas, pide ayuda a una persona de confianza."
        ]
      },
      low: {
        heading: "Qué hacer ahora",
        items: [
          "Verifica el mensaje por un canal oficial que ya conozcas, fuera del mensaje.",
          "Si tienes dudas, pide ayuda a una persona de confianza."
        ]
      }
    },
    footer: "Clara orienta; no paga, no responde ni abre enlaces por ti."
  },
  en: {
    sampleTitle: "Practice guide",
    sampleTag: "Practice guide",
    pasteTitle: "Message check guide",
    photoTitle: "Photo check guide",
    date: "Guide generated on",
    scope: "General guidance; it does not replace an official channel or legal or medical advice.",
    levels: {
      high: ["Danger", "The message has signs that call for great caution. Do not act without checking."],
      medium: ["Caution", "The message has signs worth checking before you act."],
      low: ["No clear warning signs", "This does not confirm authenticity. Verify through an official channel you already know, independently of the message."]
    },
    avoidByRisk: {
      high: {
        heading: "What to avoid",
        items: [
          "Do not share passwords, codes or card details in response to the message.",
          "Do not open links or make payments before checking."
        ]
      },
      medium: {
        heading: "What to avoid",
        items: [
          "Do not share passwords, codes or card details in response to the message.",
          "Do not open links or make payments before checking."
        ]
      },
      low: {
        heading: "What to avoid",
        items: [
          "Do not share passwords or make payments if anything feels unexpected.",
          "If you do not recognize the sender, avoid opening links in the message."
        ]
      }
    },
    recovery: {
      heading: "If you opened the link, shared information, or paid",
      items: [
        "I only opened the link: Do not enter more information or download anything.",
        "I shared a password: Change your password using the official app or website.",
        "I paid or shared card details: Contact your bank using an official number and ask how to protect your card."
      ]
    },
    stepsByRisk: {
      high: {
        heading: "What to do now",
        items: [
          "Check the message through an official channel you already know.",
          "If you are unsure, ask someone you trust for help."
        ]
      },
      medium: {
        heading: "What to do now",
        items: [
          "Check the message through an official channel you already know.",
          "If you are unsure, ask someone you trust for help."
        ]
      },
      low: {
        heading: "What to do now",
        items: [
          "Verify the message through an official channel you already know, independently of the message.",
          "If you are unsure, ask someone you trust for help."
        ]
      }
    },
    footer: "Clara provides guidance; it does not pay, reply or open links for you."
  }
} as const;

export function createGuideExport(
  level: RiskLevel,
  language: Language,
  dateLabel: string,
  options?: CreateGuideExportOptions
): GuideExport {
  const words = copy[language];
  const source = options?.source;
  const isSample = source === "preset" || !source;
  const title =
    source === "preset" && options?.presetTitle
      ? options.presetTitle
      : source === "paste"
        ? words.pasteTitle
        : source === "upload"
          ? words.photoTitle
          : words.sampleTitle;

  return {
    language,
    level,
    isSample,
    sampleTag: words.sampleTag,
    title,
    date: `${words.date} ${dateLabel}`,
    scope: words.scope,
    risk: words.levels[level][0],
    reason: words.levels[level][1],
    signals: buildSignalsSection(language, options?.evidence),
    avoid: words.avoidByRisk[level],
    recovery: level === "low" ? null : words.recovery,
    steps: buildStepsSection(level, language, options?.evidence),
    footer: words.footer
  };
}

export function formatGuideExport(data: GuideExport): string {
  const section = (value: Section) => [value.heading, ...value.items.map((item) => `- ${item}`)];
  return [
    data.title,
    data.date,
    data.scope,
    data.risk,
    data.reason,
    ...(data.signals ? section(data.signals) : []),
    ...(data.recovery ? section(data.recovery) : []),
    ...section(data.steps),
    ...section(data.avoid),
    data.footer
  ].join("\n");
}
