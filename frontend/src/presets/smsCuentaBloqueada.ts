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
    checklistRequirements: [
      "El número oficial impreso al dorso de tu tarjeta bancaria",
      "No borrar todavía si necesitas avisar al banco, o tomar captura sin tocar el enlace"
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
      },
      {
        id: "sms-2",
        kind: "input",
        title: "Cuéntanos si ya interactuaste con el mensaje",
        plainExplanation:
          "Saber si tocaste el enlace o escribiste algún dato nos ayuda a dejarte el paso exacto en tu plan.",
        field: {
          name: "actionTaken",
          label: "¿Llegaste a abrir el enlace o compartir algún dato?",
          inputType: "select",
          example: "Por ejemplo: Todavía no abrí nada",
          options: [
            "Todavía no abrí el enlace ni compartí mi PIN",
            "Abrí el enlace, pero cerré la página sin escribir datos",
            "Ya escribí mi PIN o contraseña en la página"
          ],
          required: true,
          validationHint: "Elige una opción para preparar tu plan de acción."
        }
      }
    ],
    recommendedActions: [
      "No toques el enlace: borra el mensaje cuando termines.",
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
      },
      "sms-2": {
        explanation:
          "Si todavía no tocaste nada, estás a salvo. Si ya escribiste tu PIN, avisar hoy al banco protege tu dinero.",
        example:
          "Elige la opción que mejor describa lo que pasó para incluirla en tu hoja imprimible."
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
      },
      {
        id: "sms-2",
        kind: "input",
        title: "Tell us if you already tapped anything",
        plainExplanation:
          "Knowing whether you opened the link or entered details helps include the right reminder on your plan.",
        field: {
          name: "actionTaken",
          label: "Did you already open the link or share any details?",
          inputType: "select",
          example: "For example: I have not opened anything yet",
          options: [
            "I did not open the link or share my PIN",
            "I opened the link, but closed it without typing anything",
            "I already typed my PIN or password on that page"
          ],
          required: true,
          validationHint: "Please choose one option to continue to your action plan."
        }
      }
    ],
    recommendedActions: [
      "Do not tap the link: delete the text message when you finish.",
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
      },
      "sms-2": {
        explanation:
          "If you have not tapped anything, your account is safe. If you did type your PIN, calling your bank today protects your money.",
        example: "Choose the option that matches what happened so it appears on your printed plan."
      }
    }
  }
};
