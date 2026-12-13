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
      "No encontramos señales de alerta en este mensaje. Si tienes dudas, verifica por un canal oficial.",
    redFlags: [],
    detectedDomains: [],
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
      },
      {
        id: "med-2",
        kind: "input",
        title: "Anota la fecha de tu turno",
        plainExplanation:
          "Guardar la fecha aquí te permite tenerla clara en tu plan impreso para no olvidarla.",
        field: {
          name: "appointmentDate",
          label: "Fecha del turno médico",
          inputType: "date",
          example: "Ej.: 2026-12-22",
          required: true,
          validationHint: "Falta elegir una fecha para continuar."
        }
      },
      {
        id: "med-3",
        kind: "input",
        title: "Nota breve para la consulta",
        plainExplanation:
          "Puedes anotar una pregunta corta para el médico o dejarlo vacío si no necesitas nada extra.",
        field: {
          name: "clinicNote",
          label: "Recordatorio personal (opcional)",
          inputType: "text",
          placeholder: "Ej.: Llevar anteojos actuales",
          example: "Ej.: Llevar receta anterior",
          required: false
        }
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
      },
      "med-2": {
        explanation:
          "Elige el día en el calendario para que aparezca grande en el resumen final.",
        example: "Puedes escribir o seleccionar 22/12/2026."
      },
      "med-3": {
        explanation:
          "Este campo es opcional: sirve para anotar algo que quieras preguntar en la consulta.",
        example: "Por ejemplo: consultar por gotas nuevas."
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
      "We did not find warning signs in this message. If you have any doubts, verify through an official channel.",
    redFlags: [],
    detectedDomains: [],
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
      },
      {
        id: "med-2",
        kind: "input",
        title: "Write down your appointment date",
        plainExplanation:
          "Saving the date here puts it clearly on your printable summary sheet.",
        field: {
          name: "appointmentDate",
          label: "Appointment date",
          inputType: "date",
          example: "Example: 2026-12-22",
          required: true,
          validationHint: "Please choose a date to continue."
        }
      },
      {
        id: "med-3",
        kind: "input",
        title: "Short note for the visit",
        plainExplanation:
          "You can write down a short question for the doctor or leave it blank.",
        field: {
          name: "clinicNote",
          label: "Personal reminder (optional)",
          inputType: "text",
          placeholder: "Example: Bring current glasses",
          example: "Example: Bring previous prescription",
          required: false
        }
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
      },
      "med-2": {
        explanation:
          "Pick the appointment day so it prints clearly on your final action sheet.",
        example: "You can select 2026-12-22."
      },
      "med-3": {
        explanation:
          "This box is optional: use it to remember anything you want to ask at the visit.",
        example: "For example: ask about new eye drops."
      }
    }
  }
};
