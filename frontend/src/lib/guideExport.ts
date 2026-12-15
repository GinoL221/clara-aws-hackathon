import { COPY } from "../i18n/copy";
import type { CriticalRequest, Language, PhotoEvidence, RiskLevel, ScamSignalCode } from "../types/guide";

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
  presetId?: string;
  criticalRequest?: CriticalRequest;
  evidence?: Pick<PhotoEvidence, "signalCodes"> & Partial<Pick<PhotoEvidence, "flaggedDomains">>;
}

const VALID_SIGNAL_CODES = new Set<ScamSignalCode>([
  "URL_SHORTENER",
  "SUSPICIOUS_URL",
  "SENSITIVE_DATA_REQUEST",
  "ARTIFICIAL_URGENCY",
  "IMPERSONATION_OR_LURE"
]);
const SIGNAL_PRIORITY: ScamSignalCode[] = [
  "IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST", "URL_SHORTENER", "SUSPICIOUS_URL", "ARTIFICIAL_URGENCY"
];

const SIGNAL_ACTION_STEPS: Record<Language, Record<ScamSignalCode, string>> = {
  es: {
    URL_SHORTENER: "No abras el enlace acortado ni reenvíes el link a otras personas.",
    SUSPICIOUS_URL: "No abras el enlace del mensaje; busca la página oficial por tu cuenta.",
    SENSITIVE_DATA_REQUEST:
      "No compartas claves ni códigos ni des acceso remoto a tu dispositivo. Si te piden mover dinero, verifica primero por un canal conocido.",
    IMPERSONATION_OR_LURE:
      "Si dicen ser un familiar o una entidad, llama primero a su número anterior de confianza.",
    ARTIFICIAL_URGENCY:
      "Ignora el apuro o amenaza de bloqueo: las entidades reales no te obligan a pagar en minutos."
  },
  en: {
    URL_SHORTENER: "Do not open the shortened link or forward it to others.",
    SUSPICIOUS_URL: "Do not open the link in the message; look up the official site on your own.",
    SENSITIVE_DATA_REQUEST:
      "Do not share passwords or codes or give anyone remote access to your device. If asked to move money, verify first through a known channel.",
    IMPERSONATION_OR_LURE:
      "If they claim to be family or an agency, call their previous trusted number first.",
    ARTIFICIAL_URGENCY:
      "Ignore the deadline threat: real organizations do not force you to pay within minutes."
  }
};

const CRITICAL_REQUEST_STEPS: Record<Language, Record<CriticalRequest, string>> = {
  es: {
    remote_control: "No des control remoto de tu dispositivo. Contacta al soporte por un canal conocido.",
    pressured_transfer: "No transfieras dinero por este mensaje. Verifica con tu banco por un canal conocido.",
    credentials: "No compartas la clave ni el código. Verifica por un canal oficial que ya conozcas."
  },
  en: {
    remote_control: "Do not give anyone remote control of your device. Contact support through a known channel.",
    pressured_transfer: "Do not transfer money based on this message. Check with your bank through a known channel.",
    credentials: "Do not share your password or code. Verify through an official channel you already know."
  }
};

function buildStepsSection(
  level: RiskLevel,
  language: Language,
  evidence?: Pick<PhotoEvidence, "signalCodes">,
  presetId?: string,
  criticalRequest?: CriticalRequest
): Section {
  const base = copy[language].stepsByRisk[level];
  const codes = new Set(evidence?.signalCodes ?? []);
  const criticalSteps = CRITICAL_REQUEST_STEPS[language];
  const specific = level === "high" && criticalRequest && Object.prototype.hasOwnProperty.call(criticalSteps, criticalRequest)
    ? criticalSteps[criticalRequest]
    : undefined;
  const priority: readonly ScamSignalCode[] = specific
    ? ["SENSITIVE_DATA_REQUEST", "IMPERSONATION_OR_LURE", "URL_SHORTENER", "SUSPICIOUS_URL", "ARTIFICIAL_URGENCY"]
    : SIGNAL_PRIORITY;
  const extraSteps = priority.filter((code) => codes.has(code)).flatMap((code) => {
    const general = SIGNAL_ACTION_STEPS[language][code];
    // A single refinement selects the priority action, not every request in the message.
    return code === "SENSITIVE_DATA_REQUEST" && specific ? [specific, general] : [general];
  });
  const leadingSpecific = specific && !codes.has("SENSITIVE_DATA_REQUEST") ? [specific] : [];
  const sampleStep = presetId === "sms-cuenta-bloqueada"
    ? [language === "es"
      ? "Si necesitas avisar al banco, toma una captura sin tocar el enlace antes de borrar el SMS."
      : "If you need to report it to your bank, take a screenshot without tapping the link before deleting the SMS."]
    : [];
  return { heading: base.heading, items: [...leadingSpecific, ...extraSteps, ...sampleStep, ...base.items] };
}

function buildSignalsSection(language: Language, evidence?: Pick<PhotoEvidence, "signalCodes">): Section | null {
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
          "Si el mensaje contiene enlaces, evita abrirlos; no hagas pagos antes de verificar."
        ]
      },
      medium: {
        heading: "Qué evitar",
        items: [
          "No compartas contraseñas, códigos ni datos de tarjeta a partir del mensaje.",
          "Si el mensaje contiene enlaces, evita abrirlos; no hagas pagos antes de verificar."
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
          "If the message contains links, avoid opening them; do not make payments before checking."
        ]
      },
      medium: {
        heading: "What to avoid",
        items: [
          "Do not share passwords, codes or card details in response to the message.",
          "If the message contains links, avoid opening them; do not make payments before checking."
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
  const title = source === "paste" ? words.pasteTitle : source === "upload" ? words.photoTitle : words.sampleTitle;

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
    steps: buildStepsSection(level, language, options?.evidence, source === "preset" ? options?.presetId : undefined,
      source === "paste" ? options?.criticalRequest : undefined),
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
