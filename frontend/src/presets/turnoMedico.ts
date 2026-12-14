import type { GuidePlan, Language } from "../types/guide";

export const TURNO_MEDICO_PRUEBA: Record<Language, GuidePlan> = {
  es: {
    id: "turno-medico-prueba",
    sourceType: "preset",
    language: "es",
    title: "Turno médico de prueba",
    summary:
      "Recordatorio de turno para control de oftalmología con fecha, dirección y lista de documentos para llevar.",
    cardSummary: "Fecha, lugar y qué documentos llevar.",
    cardIcon: "cal",
    riskLevel: "low",
    riskSummary:
      "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje.",
    redFlags: [],
    detectedDomains: [],
    detectedEvidence: { signalCodes: [], flaggedDomains: [] },
    checklistRequirements: [
      "Documento de identidad",
      "Orden médica o derivación impresa",
      "Credencial de tu obra social o cobertura (si tienes)"
    ],
    sampleMessage: {
      text: "Centro de Salud Norte (ejemplo): recordamos su turno de oftalmología para el martes 22 a las 09:30 hs en Av. Central 450, piso 2. Presentarse 15 minutos antes con documento y orden médica.",
      sender: "Remitente: Centro de Salud Norte · Ejemplo ficticio"
    },
    steps: [
      {
        id: "med-1",
        kind: "info",
        title: "Qué informa este aviso",
        plainExplanation:
          "Es un recordatorio habitual de consulta médica en Av. Central 450, piso 2, a las 09:30 hs. No pide pagos, claves ni enlaces externos."
      }
    ],
    recommendedActions: [
      "Llega 15 minutos antes a Av. Central 450, piso 2.",
      "Lleva documento de identidad y orden médica impresa.",
      "Si necesitas cambiar o confirmar el horario, llama al teléfono habitual de tu centro de salud."
    ],
    offlineStepHelp: {
      "med-1": {
        explanation:
          "El aviso solo recuerda fecha, hora, dirección y documentos para llevar en persona. No solicita dinero ni datos por internet.",
        example:
          "Aunque no haya señales de alerta, si no pediste este turno puedes llamar al centro médico para confirmar."
      }
    }
  },
  en: {
    id: "turno-medico-prueba",
    sourceType: "preset",
    language: "en",
    title: "Sample medical appointment",
    summary:
      "Eye clinic appointment reminder with date, address, and the documents to bring in person.",
    cardSummary: "Date, location, and which documents to bring.",
    cardIcon: "cal",
    riskLevel: "low",
    riskSummary:
      "This does not confirm authenticity. Verify through an official channel you already know, independently of the message.",
    redFlags: [],
    detectedDomains: [],
    detectedEvidence: { signalCodes: [], flaggedDomains: [] },
    checklistRequirements: [
      "Photo ID",
      "Printed medical referral or order",
      "Health insurance card (if applicable)"
    ],
    sampleMessage: {
      text: "North Health Clinic (example): reminder of your eye checkup on Tuesday 22 at 09:30 AM at 450 Central Ave, 2nd floor. Please arrive 15 minutes early with your ID and referral.",
      sender: "Sender: North Health Clinic · Fictional example"
    },
    steps: [
      {
        id: "med-1",
        kind: "info",
        title: "What this notice tells you",
        plainExplanation:
          "It is a standard clinic reminder at 450 Central Ave, 2nd floor, at 09:30 AM. It does not ask for payments, passwords, or outside links."
      }
    ],
    recommendedActions: [
      "Arrive 15 minutes early at 450 Central Ave, 2nd floor.",
      "Bring your photo ID and printed medical referral.",
      "If you need to confirm or reschedule, call your clinic using its usual official phone number."
    ],
    offlineStepHelp: {
      "med-1": {
        explanation:
          "This reminder only lists the time, address, and papers to bring in person. It asks for no money or online codes.",
        example:
          "Even without warning signs, if you did not book this visit, call your clinic directly to confirm."
      }
    }
  }
};
