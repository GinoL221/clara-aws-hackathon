import type { GuidePlan, Language } from "../types/guide";

export const PAQUETE_RETENIDO: Record<Language, GuidePlan> = {
  es: {
    id: "aviso-paquete-retenido",
    sourceType: "preset",
    language: "es",
    title: "Aviso de paquete retenido",
    summary:
      "Este aviso pide un pago pequeño para liberar un envío desde un sitio que no es el correo oficial.",
    cardSummary: "Pide un pago pequeño para liberar un envío.",
    cardIcon: "box",
    riskLevel: "medium",
    riskSummary:
      "Revisar con cuidado: el enlace no pertenece a un correo oficial y pide datos de tarjeta por un monto bajo.",
    redFlags: [
      "Enlace no oficial (envio-rapido.info) en lugar del correo habitual.",
      "Pide un pago pequeño con tarjeta para liberar el envío."
    ],
    signalDetails: [
      {
        title: "Enlace que no coincide",
        detail: "La dirección termina en .info y no es la del correo oficial.",
        icon: "link"
      },
      {
        title: "Pago con tarjeta",
        detail: "Pide datos bancarios por un monto chico para que confíes.",
        icon: "card"
      }
    ],
    detectedDomains: ["envio-rapido.info"],
    detectedEvidence: {
      signalCodes: ["SUSPICIOUS_URL", "SENSITIVE_DATA_REQUEST"],
      flaggedDomains: ["envio-rapido.info"]
    },
    checklistRequirements: [
      "El número de seguimiento de la tienda donde compraste (si esperas algo)",
      "El sitio o aplicación oficial donde hiciste la compra"
    ],
    sampleMessage: {
      text: "Su paquete está retenido por falta de tasa aduanera (USD 1,90). Abone hoy en envio-rapido.info/pagar para reprogramar la entrega.",
      sender: "Remitente: +54 9 11 0000-0000 · Ejemplo ficticio",
      highlights: [
        { phrase: "USD 1,90", signalIndex: 2 },
        { phrase: "envio-rapido.info/pagar", signalIndex: 1 }
      ]
    },
    steps: [
      {
        id: "pkg-1",
        kind: "info",
        title: "Por qué este aviso merece cuidado",
        plainExplanation:
          "Muchas estafas inventan un envío retenido y piden un monto muy bajo para conseguir los números de tu tarjeta.",
        alertText: "No pagues desde el enlace del mensaje sin revisar primero donde compraste."
      }
    ],
    recommendedActions: [
      "No ingreses tu tarjeta en envio-rapido.info/pagar.",
      "Si esperas una compra, entra directamente al sitio o app de la tienda, nunca desde el SMS.",
      "Si no esperas ningún paquete, borra el mensaje y bloquea el número."
    ],
    offlineStepHelp: {
      "pkg-1": {
        explanation:
          "Piden poco dinero a propósito para que no sospeches, pero el objetivo suele ser copiar los datos de tu tarjeta.",
        example:
          "Un correo oficial nunca usa direcciones inventadas como envio-rapido.info para cobrar tasas."
      }
    }
  },
  en: {
    id: "aviso-paquete-retenido",
    sourceType: "preset",
    language: "en",
    title: "Held parcel notice",
    summary:
      "This notice asks for a small fee to release a delivery using a link that is not an official postal service.",
    cardSummary: "Asks for a small payment to release a delivery.",
    cardIcon: "box",
    riskLevel: "medium",
    riskSummary:
      "Check carefully: the link does not match an official postal carrier and asks for card details.",
    redFlags: [
      "Unofficial domain (fast-parcel.info) instead of your real postal carrier.",
      "Asks for a small card payment to release a package."
    ],
    signalDetails: [
      {
        title: "Unfamiliar web address",
        detail: "Uses .info instead of an official postal website.",
        icon: "link"
      },
      {
        title: "Small card payment",
        detail: "Uses a tiny fee so you feel safe entering your card.",
        icon: "card"
      }
    ],
    detectedDomains: ["fast-parcel.info"],
    detectedEvidence: {
      signalCodes: ["SUSPICIOUS_URL", "SENSITIVE_DATA_REQUEST"],
      flaggedDomains: ["fast-parcel.info"]
    },
    checklistRequirements: [
      "Your real tracking number from the store where you shopped",
      "The official store website or app"
    ],
    sampleMessage: {
      text: "Your parcel is held for a customs fee ($1.90). Pay today at fast-parcel.info/pay to reschedule delivery.",
      sender: "Sender: +1 555 0100 · Fictional example",
      highlights: [
        { phrase: "$1.90", signalIndex: 2 },
        { phrase: "fast-parcel.info/pay", signalIndex: 1 }
      ]
    },
    steps: [
      {
        id: "pkg-1",
        kind: "info",
        title: "Why this notice needs a careful check",
        plainExplanation:
          "Scammers often invent a held delivery with a very small fee just to collect your bank card numbers.",
        alertText: "Do not pay from the text link before checking where you actually ordered."
      }
    ],
    recommendedActions: [
      "Do not enter your card details on fast-parcel.info/pay.",
      "If you ordered something, open the store app or website directly instead of tapping the SMS link.",
      "If you are not expecting a parcel, delete the text and block the sender."
    ],
    offlineStepHelp: {
      "pkg-1": {
        explanation:
          "They ask for a very small amount so you drop your guard, but their real goal is getting your card details.",
        example:
          "Official carriers use their real website domain, not random .info links sent by text."
      }
    }
  }
};
