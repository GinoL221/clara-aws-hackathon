import type { Language, RiskLevel } from "../types/guide";

export type QuestionId = "expected-message";
export type ExpectedMessageOption = "no" | "yes" | "unsure";

export interface ClosedQuestionOption {
  id: ExpectedMessageOption;
  label: string;
}

export interface ClosedQuestion {
  id: QuestionId;
  prompt: string;
  optionalLabel: string;
  options: readonly ClosedQuestionOption[];
}

const QUESTIONS: Record<
  Language,
  {
    prompt: string;
    optionalLabel: string;
    options: readonly ClosedQuestionOption[];
    adjustments: Record<"no" | "yes", string>;
  }
> = {
  es: {
    prompt: "¿Esperabas este mensaje o aviso?",
    optionalLabel: "Opcional",
    options: [
      { id: "no", label: "No esperaba este mensaje" },
      { id: "yes", label: "Sí, esperaba un aviso o envío parecido" },
      { id: "unsure", label: "No sé" }
    ],
    adjustments: {
      no: "Como no esperabas este aviso, puedes ignorarlo, borrarlo y bloquear al remitente sin responder.",
      yes: "Aunque esperabas algo parecido, no uses el enlace ni el teléfono del mensaje: entra directamente a la app, sitio o número oficial que ya conoces."
    }
  },
  en: {
    prompt: "Were you expecting this message or notice?",
    optionalLabel: "Optional",
    options: [
      { id: "no", label: "I was not expecting this message" },
      { id: "yes", label: "Yes, I was expecting a similar notice or delivery" },
      { id: "unsure", label: "I'm not sure" }
    ],
    adjustments: {
      no: "Since you were not expecting this notice, you can ignore it, delete it, and block the sender without replying.",
      yes: "Even though you were expecting something similar, do not use the link or phone number in the message: go directly to the official app, site, or number you already know."
    }
  }
};

export function getClosedQuestionForRisk(
  level: RiskLevel,
  language: Language
): ClosedQuestion | null {
  if (level === "low") return null;
  const entry = QUESTIONS[language];
  return {
    id: "expected-message",
    prompt: entry.prompt,
    optionalLabel: entry.optionalLabel,
    options: entry.options
  };
}

export function getGuidanceAdjustment(
  option: ExpectedMessageOption | null,
  language: Language
): string | null {
  if (option === "no" || option === "yes") {
    return QUESTIONS[language].adjustments[option];
  }
  return null;
}
