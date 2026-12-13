import type { Language } from "./schemas.js";

export type ErrorCode =
  | "INVALID_REQUEST"
  | "IMAGE_TOO_LARGE"
  | "UNSUPPORTED_IMAGE"
  | "OCR_EMPTY"
  | "OCR_FAILED"
  | "AI_INVALID_OUTPUT"
  | "AI_FAILED"
  | "SPEECH_FAILED"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
  };
}

const ERROR_MESSAGES: Record<ErrorCode, Record<Language, string>> = {
  INVALID_REQUEST: {
    es: "Algunos datos enviados no son válidos. Revisa la solicitud e inténtalo de nuevo.",
    en: "Some submitted fields are not valid. Please check your request and try again."
  },
  IMAGE_TOO_LARGE: {
    es: "La imagen supera el máximo permitido de 3 MB. Prueba con una foto más liviana o usa un caso de prueba.",
    en: "The image exceeds the 3 MB limit. Try a smaller photo or use one of the sample guides."
  },
  UNSUPPORTED_IMAGE: {
    es: "Solo se aceptan imágenes en formato JPG o PNG.",
    en: "Only JPG or PNG images are supported."
  },
  OCR_EMPTY: {
    es: "No se pudo leer texto claro en la imagen. Prueba con una foto más nítida o elige un caso de prueba.",
    en: "No readable text was found in this image. Try a clearer photo or choose a sample guide."
  },
  OCR_FAILED: {
    es: "No pudimos leer la imagen en este momento. Puedes intentarlo otra vez o usar un caso de prueba.",
    en: "We could not read the image right now. Please try again or use a sample guide."
  },
  AI_INVALID_OUTPUT: {
    es: "No pudimos organizar los pasos de este documento con claridad. Prueba con otra foto o un caso de prueba.",
    en: "We could not organize clear steps from this document. Try another photo or a sample guide."
  },
  AI_FAILED: {
    es: "El asistente de explicación no respondió a tiempo. Intenta nuevamente en unos segundos.",
    en: "The explanation assistant did not respond in time. Please try again in a few seconds."
  },
  SPEECH_FAILED: {
    es: "No se pudo generar el audio en este momento.",
    en: "Could not generate speech audio right now."
  },
  NOT_FOUND: {
    es: "La ruta solicitada no existe.",
    en: "The requested route does not exist."
  },
  INTERNAL_ERROR: {
    es: "Ocurrió un problema inesperado. Intenta nuevamente en unos momentos.",
    en: "An unexpected problem occurred. Please try again shortly."
  }
};

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    public readonly statusCode: number,
    public readonly language: Language = "es"
  ) {
    super(ERROR_MESSAGES[code][language]);
    this.name = "AppError";
  }

  toBody(): ApiErrorBody {
    return {
      error: {
        code: this.code,
        message: ERROR_MESSAGES[this.code][this.language]
      }
    };
  }
}

export function formatError(code: ErrorCode, language: Language): ApiErrorBody {
  return {
    error: {
      code,
      message: ERROR_MESSAGES[code][language]
    }
  };
}
