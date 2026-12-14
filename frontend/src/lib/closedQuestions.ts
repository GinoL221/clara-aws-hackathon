import type { Language, RiskLevel } from "../types/guide";

export type QuestionId = "expected-message";
export type ExpectedMessageOption = "no" | "yes" | "unsure";

export interface ClosedQuestionOption {
  id: ExpectedMessageOption;
  label: string;
}

export interface GuidanceAdjustment {
  heading: string;
  steps: readonly string[];
}

export interface ClosedQuestion {
  id: QuestionId;
  prompt: string;
  helperText: string;
  optionalLabel: string;
  options: readonly ClosedQuestionOption[];
}

const QUESTIONS: Record<
  Language,
  {
    prompt: string;
    helperText: string;
    optionalLabel: string;
    options: readonly ClosedQuestionOption[];
    adjustments: Record<ExpectedMessageOption, GuidanceAdjustment>;
  }
> = {
  es: {
    prompt: "¿Esperabas este mensaje o aviso?",
    helperText: "Elige una opción para adaptar los pasos a tu situación.",
    optionalLabel: "Opcional",
    options: [
      { id: "no", label: "No esperaba este mensaje" },
      { id: "yes", label: "Sí, esperaba un aviso o envío parecido" },
      { id: "unsure", label: "No sé" }
    ],
    adjustments: {
      no: {
        heading: "Pasos si no lo esperabas",
        steps: [
          "Ignora el mensaje: no respondas ni abras ningún enlace.",
          "Borra el aviso de tu teléfono o correo para evitar tocarlo por error.",
          "Bloquea el número o remitente si sigue insistiendo."
        ]
      },
      yes: {
        heading: "Pasos si sí esperabas algo parecido",
        steps: [
          "No uses el enlace ni el teléfono que figura en este aviso.",
          "Abre directamente la app o el sitio oficial donde hiciste la compra o trámite.",
          "Revisa el estado real desde allí o llama al teléfono impreso en tu comprobante."
        ]
      },
      unsure: {
        heading: "Pasos si tienes dudas",
        steps: [
          "Frena por ahora: no toques enlaces ni hagas ningún pago.",
          "Consulta antes con un familiar o una persona de confianza.",
          "Si decides verificar, busca el canal oficial por fuera de este mensaje."
        ]
      }
    }
  },
  en: {
    prompt: "Were you expecting this message or notice?",
    helperText: "Choose an option to tailor the steps to your situation.",
    optionalLabel: "Optional",
    options: [
      { id: "no", label: "I was not expecting this message" },
      { id: "yes", label: "Yes, I was expecting a similar notice or delivery" },
      { id: "unsure", label: "I'm not sure" }
    ],
    adjustments: {
      no: {
        heading: "Steps if you were not expecting it",
        steps: [
          "Ignore the message: do not reply or open any link.",
          "Delete it from your phone or inbox so you do not tap it by mistake.",
          "Block the phone number or sender if they follow up."
        ]
      },
      yes: {
        heading: "Steps if you were expecting something similar",
        steps: [
          "Do not use the link or phone number inside this notice.",
          "Open the official app or website directly where you placed the order or request.",
          "Check the real status there or call the phone number printed on your receipt."
        ]
      },
      unsure: {
        heading: "Steps if you are not sure",
        steps: [
          "Pause for now: do not tap any links or make any payment.",
          "Ask a family member or someone you trust before doing anything.",
          "If you decide to check, look up the official contact outside this message."
        ]
      }
    }
  }
};

export function getClosedQuestionForRisk(
  level: RiskLevel,
  language: Language
): ClosedQuestion | null {
  if (level !== "medium") return null;
  const entry = QUESTIONS[language];
  return {
    id: "expected-message",
    prompt: entry.prompt,
    helperText: entry.helperText,
    optionalLabel: entry.optionalLabel,
    options: entry.options
  };
}

export function getGuidanceAdjustment(
  option: ExpectedMessageOption | null,
  language: Language
): GuidanceAdjustment | null {
  if (!option) return null;
  return QUESTIONS[language].adjustments[option];
}
