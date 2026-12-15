import type {
  ExplainStepResponse,
  GuidePlan,
  GuideStep,
  Language,
  SpeakRate,
  TextSecondOpinionResponse
} from "../types/guide";

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

async function postJson<TResponse>(path: string, body: unknown, timeoutMs = 25000): Promise<TResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    const data = (await response.json()) as TResponse & ApiErrorPayload;
    if (!response.ok) {
      throw new Error(data?.error?.message || `HTTP ${response.status}`);
    }
    return data;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function analyzeDocumentApi(params: {
  imageBase64: string;
  mimeType: "image/jpeg" | "image/png";
  language: Language;
}): Promise<GuidePlan> {
  return postJson<GuidePlan>("/api/analyze-document", params, 28000);
}

export async function analyzeTextApi(params: {
  text: string;
  language: Language;
}): Promise<TextSecondOpinionResponse> {
  return postJson<TextSecondOpinionResponse>("/api/analyze-text", params, 15000);
}

export async function explainStepApi(params: {
  step: GuideStep;
  planTitle: string;
  question?: string;
  language: Language;
}): Promise<ExplainStepResponse> {
  return postJson<ExplainStepResponse>("/api/explain-step", params, 15000);
}

export async function speakApi(params: {
  text: string;
  language: Language;
  rate?: SpeakRate;
}): Promise<{ audioBase64: string; mimeType: string }> {
  return postJson<{ audioBase64: string; mimeType: string }>(
    "/api/speak",
    {
      text: params.text.slice(0, 1500),
      language: params.language,
      rate: params.rate ?? 1
    },
    12000
  );
}
