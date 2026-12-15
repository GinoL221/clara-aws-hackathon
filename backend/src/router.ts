import {
  analyzePastedTextWithBedrock,
  buildPollyPayload,
  createAwsDependencies,
  generateGuidePlanFromOcr,
  generateStepExplanation,
  type AwsDependencies
} from "./awsClients.js";
import { AppError, formatError, type ErrorCode } from "./errors.js";
import {
  AnalyzeDocumentRequestSchema,
  AnalyzeTextRequestSchema,
  decodeBase64Image,
  ExplainStepRequestSchema,
  LanguageSchema,
  MAX_IMAGE_BYTES,
  SpeakRequestSchema,
  type Language
} from "./schemas.js";

export interface ApiRequest {
  method: string;
  path: string;
  body: string | null;
}

export interface ApiResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8"
};

function jsonResponse(statusCode: number, payload: unknown): ApiResponse {
  return {
    statusCode,
    headers: JSON_HEADERS,
    body: JSON.stringify(payload)
  };
}

function logEvent(fields: {
  route: string;
  statusCode: number;
  durationMs: number;
  errorCode?: ErrorCode;
}): void {
  // Structured log strictly omits document text, questions, and image bytes (RNF-11, RNF-21).
  console.log(
    JSON.stringify({
      event: "api_request",
      ...fields
    })
  );
}

function parseJsonBody(rawBody: string | null, language: Language): Record<string, unknown> {
  if (!rawBody) {
    throw new AppError("INVALID_REQUEST", 400, language);
  }
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new AppError("INVALID_REQUEST", 400, language);
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("INVALID_REQUEST", 400, language);
  }
}

function detectLanguageHint(rawBody: string | null): Language {
  if (!rawBody) return "es";
  try {
    const parsed = JSON.parse(rawBody) as { language?: unknown };
    const checked = LanguageSchema.safeParse(parsed?.language);
    return checked.success ? checked.data : "es";
  } catch {
    return "es";
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

const MIN_PRIMARY_OCR_WORDS = 20;

async function extractOcrWithFallback(
  imageBytes: Buffer,
  mimeType: "image/jpeg" | "image/png",
  language: Language,
  deps: AwsDependencies
): Promise<string> {
  let primaryText = "";
  let primaryFailed = false;

  try {
    primaryText = await deps.extractTextFromImage(imageBytes);
  } catch {
    primaryFailed = true;
  }

  const needsFallback = primaryFailed || countWords(primaryText) < MIN_PRIMARY_OCR_WORDS;
  if (needsFallback && deps.extractTextFromImageMultimodal) {
    try {
      const fallbackText = await deps.extractTextFromImageMultimodal(imageBytes, mimeType);
      if (primaryFailed || countWords(fallbackText) > countWords(primaryText)) {
        return fallbackText;
      }
      return primaryText;
    } catch {
      if (primaryFailed) {
        throw new AppError("OCR_FAILED", 502, language);
      }
      return primaryText;
    }
  }

  if (primaryFailed) {
    throw new AppError("OCR_FAILED", 502, language);
  }
  return primaryText;
}

/**
 * Handles Clara HTTP API routes across AWS Lambda and the local dev server.
 */
export async function handleApiRequest(
  req: ApiRequest,
  deps: AwsDependencies = createAwsDependencies()
): Promise<ApiResponse> {
  const startedAt = Date.now();
  const method = req.method.toUpperCase();
  const path = req.path.split("?")[0] || "/";
  const languageHint = detectLanguageHint(req.body);

  let statusCode = 200;
  let errorCode: ErrorCode | undefined;

  try {
    if (method === "GET" && path === "/api/health") {
      return jsonResponse(200, { status: "ok", service: "clara-api" });
    }

    if (method === "POST" && path === "/api/analyze-document") {
      const raw = parseJsonBody(req.body, languageHint);
      const parsed = AnalyzeDocumentRequestSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AppError("INVALID_REQUEST", 400, languageHint);
      }

      const { imageBase64, mimeType, language } = parsed.data;
      if (mimeType !== "image/jpeg" && mimeType !== "image/png") {
        throw new AppError("UNSUPPORTED_IMAGE", 400, language);
      }

      const imageBytes = decodeBase64Image(imageBase64);
      if (!imageBytes) {
        throw new AppError("INVALID_REQUEST", 400, language);
      }
      if (imageBytes.length > MAX_IMAGE_BYTES) {
        throw new AppError("IMAGE_TOO_LARGE", 413, language);
      }

      const ocrText = await extractOcrWithFallback(imageBytes, mimeType, language, deps);

      if (!ocrText.trim()) {
        throw new AppError("OCR_EMPTY", 422, language);
      }

      const guidePlan = await generateGuidePlanFromOcr(ocrText, language, deps);
      return jsonResponse(200, guidePlan);
    }

    if (method === "POST" && path === "/api/analyze-text") {
      const raw = parseJsonBody(req.body, languageHint);
      const parsed = AnalyzeTextRequestSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AppError("INVALID_REQUEST", 400, languageHint);
      }

      const result = await analyzePastedTextWithBedrock(parsed.data.text, parsed.data.language, deps);
      return jsonResponse(200, result);
    }

    if (method === "POST" && path === "/api/explain-step") {
      const raw = parseJsonBody(req.body, languageHint);
      const parsed = ExplainStepRequestSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AppError("INVALID_REQUEST", 400, languageHint);
      }

      const result = await generateStepExplanation(parsed.data, deps);
      return jsonResponse(200, result);
    }

    if (method === "POST" && path === "/api/speak") {
      const raw = parseJsonBody(req.body, languageHint);
      const parsed = SpeakRequestSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AppError("INVALID_REQUEST", 400, languageHint);
      }

      const { text, language, rate } = parsed.data;
      const pollyPayload = buildPollyPayload(text, language, rate);
      try {
        const audioBase64 = await deps.synthesizeSpeech(pollyPayload);
        return jsonResponse(200, {
          audioBase64,
          mimeType: "audio/mpeg"
        });
      } catch {
        throw new AppError("SPEECH_FAILED", 502, language);
      }
    }

    statusCode = 404;
    errorCode = "NOT_FOUND";
    return jsonResponse(404, formatError("NOT_FOUND", languageHint));
  } catch (err) {
    if (err instanceof AppError) {
      statusCode = err.statusCode;
      errorCode = err.code;
      return jsonResponse(err.statusCode, err.toBody());
    }
    statusCode = 500;
    errorCode = "INTERNAL_ERROR";
    return jsonResponse(500, formatError("INTERNAL_ERROR", languageHint));
  } finally {
    logEvent({
      route: path,
      statusCode,
      durationMs: Date.now() - startedAt,
      ...(errorCode ? { errorCode } : {})
    });
  }
}
