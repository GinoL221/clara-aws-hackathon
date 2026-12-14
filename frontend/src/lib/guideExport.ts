import type { Language, RiskLevel } from "../types/guide";

type Section = { heading: string; items: readonly string[] };
export interface GuideExport {
  language: Language;
  title: string;
  date: string;
  scope: string;
  risk: string;
  reason: string;
  avoid: Section;
  recovery: Section | null;
  steps: Section;
  footer: string;
}

const copy = {
  es: {
    title: "Guía de prueba", date: "Guía generada el", scope: "Orientación general; no reemplaza al canal oficial ni el asesoramiento legal o médico.",
    levels: {
      high: ["Peligro", "El mensaje presenta señales que requieren mucha precaución. No actúes sin verificar."],
      medium: ["Cuidado", "El mensaje presenta señales que conviene verificar antes de actuar."],
      low: ["Trámite habitual", "No se identificaron señales de alerta importantes; esto no garantiza que sea seguro."]
    },
    avoid: { heading: "Qué evitar", items: ["No compartas contraseñas, códigos ni datos de tarjeta a partir del mensaje.", "No abras enlaces ni hagas pagos antes de verificar."] },
    recovery: { heading: "Si ya abriste el enlace, diste datos o pagaste", items: ["Solo abrí el enlace: No ingreses más datos ni descargues nada.", "Compartí una contraseña: Cambia la contraseña desde la aplicación o web oficial.", "Pagué o compartí datos de tarjeta: Contacta a tu banco por un número oficial y consulta cómo proteger tu tarjeta."] },
    steps: { heading: "Qué hacer ahora", items: ["Verifica el mensaje por un canal oficial que ya conozcas.", "Si tienes dudas, pide ayuda a una persona de confianza."] },
    footer: "Clara orienta; no paga, no responde ni abre enlaces por ti."
  },
  en: {
    title: "Practice guide", date: "Guide generated on", scope: "General guidance; it does not replace an official channel or legal or medical advice.",
    levels: {
      high: ["Danger", "The message has signs that call for great caution. Do not act without checking."],
      medium: ["Caution", "The message has signs worth checking before you act."],
      low: ["Routine matter", "No major warning signs were identified; this does not guarantee safety."]
    },
    avoid: { heading: "What to avoid", items: ["Do not share passwords, codes or card details in response to the message.", "Do not open links or make payments before checking."] },
    recovery: { heading: "If you opened the link, shared information, or paid", items: ["I only opened the link: Do not enter more information or download anything.", "I shared a password: Change your password using the official app or website.", "I paid or shared card details: Contact your bank using an official number and ask how to protect your card."] },
    steps: { heading: "What to do now", items: ["Check the message through an official channel you already know.", "If you are unsure, ask someone you trust for help."] },
    footer: "Clara provides guidance; it does not pay, reply or open links for you."
  }
} as const;

export function createGuideExport(level: RiskLevel, language: Language, dateLabel: string): GuideExport {
  const words = copy[language];
  return { language, title: words.title, date: `${words.date} ${dateLabel}`, scope: words.scope, risk: words.levels[level][0], reason: words.levels[level][1], avoid: words.avoid, recovery: level === "low" ? null : words.recovery, steps: words.steps, footer: words.footer };
}

export function formatGuideExport(data: GuideExport): string {
  const section = (value: Section) => [value.heading, ...value.items.map(item => `- ${item}`)];
  return [data.title, data.date, data.scope, data.risk, data.reason, ...section(data.avoid), ...(data.recovery ? section(data.recovery) : []), ...section(data.steps), data.footer].join("\n");
}
