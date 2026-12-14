import type { GuidePlan, Language } from "../types/guide";

export const SMS_CUENTA_BLOQUEADA: Record<Language, GuidePlan> = {
  es: {
    id: "sms-cuenta-bloqueada",
    sourceType: "preset",
    language: "es",
    title: "SMS de cuenta bloqueada",
    summary:
      "Este mensaje tiene tres señales que suelen aparecer en estafas. No toques el enlace ni compartas tu PIN.",
    cardSummary: "Enlace acortado, urgencia de 2 horas y pedido de PIN.",
    cardIcon: "msg",
    riskLevel: "high",
    riskSummary:
      "Riesgo alto: un banco nunca pide tu PIN ni claves por mensaje con enlaces acortados y apuro.",
    redFlags: [
      "Enlace acortado: no deja ver a qué página te lleva.",
      "Urgencia de 2 horas: te apura para que no lo pienses.",
      "Pedido de PIN: un banco nunca te lo pide por mensaje."
    ],
    signalDetails: [
      {
        title: "Enlace acortado",
        detail: "No deja ver a qué página te lleva.",
        icon: "link"
      },
      {
        title: "Urgencia de 2 horas",
        detail: "Te apura para que no lo pienses.",
        icon: "clock"
      },
      {
        title: "Pedido de PIN",
        detail: "Un banco nunca te lo pide por mensaje.",
        icon: "pin"
      }
    ],
    detectedDomains: ["bit.ly"],
    detectedEvidence: {
      signalCodes: ["URL_SHORTENER", "ARTIFICIAL_URGENCY", "SENSITIVE_DATA_REQUEST"],
      flaggedDomains: ["bit.ly"]
    },
    checklistRequirements: [
      "El número oficial impreso al dorso de tu tarjeta bancaria",
      "Una captura del mensaje si necesitas avisar al banco; guárdala antes de borrar el SMS y sin tocar el enlace"
    ],
    sampleMessage: {
      text: "Su cuenta fue bloqueada. Ingrese a bit.ly/c-banco antes de 2 horas y confirme su PIN para evitar la suspensión.",
      sender: "Remitente: número desconocido · Ejemplo ficticio",
      highlights: [
        { phrase: "bit.ly/c-banco", signalIndex: 1 },
        { phrase: "antes de 2 horas", signalIndex: 2 },
        { phrase: "confirme su PIN", signalIndex: 3 }
      ]
    },
    steps: [
      {
        id: "sms-1",
        kind: "info",
        title: "Qué significa este mensaje",
        plainExplanation:
          "El texto dice que tu cuenta fue bloqueada y que debes entrar a un enlace en 2 horas. En realidad parece una estafa: alguien se hace pasar por tu banco para obtener tu PIN.",
        alertText: "No abras el enlace, no respondas y no compartas tu PIN ni tus claves."
      }
    ],
    recommendedActions: [
      "Si crees que podrías necesitar avisar al banco, toma una captura del mensaje sin tocar el enlace antes de borrarlo.",
      "No compartas tu PIN ni tus claves: nadie del banco te los va a pedir.",
      "Llama a tu banco usando el número que figura en tu tarjeta, no el del mensaje.",
      "Si ya escribiste tu PIN, avisa hoy: pide que bloqueen la tarjeta y cambia tus claves."
    ],
    offlineStepHelp: {
      "sms-1": {
        explanation:
          "Tu banco nunca te pide el PIN por mensaje. Si alguien te apura con un enlace raro, no es tu banco.",
        example:
          "Si tienes dudas, cierra el mensaje y llama al teléfono que aparece detrás de tu tarjeta."
      }
    }
  },
  en: {
    id: "sms-cuenta-bloqueada",
    sourceType: "preset",
    language: "en",
    title: "Blocked account SMS",
    summary:
      "This message has three warning signs common in scams. Do not tap the link or share your PIN.",
    cardSummary: "Shortened link, 2-hour deadline, and a PIN request.",
    cardIcon: "msg",
    riskLevel: "high",
    riskSummary:
      "High risk: a real bank never asks for your PIN or passwords by text message with shortened links.",
    redFlags: [
      "Shortened link: hides the real website address.",
      "2-hour urgency: rushes you so you do not stop to think.",
      "PIN request: a bank never asks for your PIN over text."
    ],
    signalDetails: [
      {
        title: "Shortened link",
        detail: "Hides which website it opens.",
        icon: "link"
      },
      {
        title: "2-hour urgency",
        detail: "Pressures you to act fast.",
        icon: "clock"
      },
      {
        title: "PIN request",
        detail: "Your bank never asks for it by SMS.",
        icon: "pin"
      }
    ],
    detectedDomains: ["bit.ly"],
    detectedEvidence: {
      signalCodes: ["URL_SHORTENER", "ARTIFICIAL_URGENCY", "SENSITIVE_DATA_REQUEST"],
      flaggedDomains: ["bit.ly"]
    },
    checklistRequirements: [
      "The official phone number printed on the back of your bank card",
      "Do not tap any links in the message"
    ],
    sampleMessage: {
      text: "Your account was locked. Open bit.ly/c-bank within 2 hours and confirm your PIN to avoid suspension.",
      sender: "Sender: unknown number · Fictional example",
      highlights: [
        { phrase: "bit.ly/c-bank", signalIndex: 1 },
        { phrase: "within 2 hours", signalIndex: 2 },
        { phrase: "confirm your PIN", signalIndex: 3 }
      ]
    },
    steps: [
      {
        id: "sms-1",
        kind: "info",
        title: "What this message means",
        plainExplanation:
          "The text claims your account is locked and tells you to open a link within 2 hours. It looks like a scam: someone is pretending to be your bank to steal your PIN.",
        alertText: "Do not open the link, do not reply, and never share your PIN or passwords."
      }
    ],
    recommendedActions: [
      "If you may need to report it to your bank, take a screenshot of the message without tapping the link before deleting it.",
      "Do not share your PIN or passwords: nobody at your bank will ask for them.",
      "Call your bank using the phone number on the back of your card, not the message.",
      "If you already typed your PIN, call your bank today to lock the card and change passwords."
    ],
    offlineStepHelp: {
      "sms-1": {
        explanation:
          "Your bank never asks for your PIN by text. Anyone rushing you with a strange link is not your bank.",
        example:
          "If you are worried, ignore the text and call the phone number printed on your bank card."
      }
    }
  }
};
