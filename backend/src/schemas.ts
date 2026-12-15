import { z } from "zod";

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_OCR_CHARS = 8000;
export const MAX_ANALYZE_TEXT_CHARS = 4000;
export const MAX_SPEAK_CHARS = 1500;
export const PLAN_MAX_TOKENS = 1500;
export const ANALYZE_TEXT_MAX_TOKENS = 150;
export const EXPLAIN_MAX_TOKENS = 400;

export const LanguageSchema = z.enum(["es", "en"]);
export type Language = z.infer<typeof LanguageSchema>;

export const RiskLevelSchema = z.enum(["low", "medium", "high"]);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const StepKindSchema = z.enum(["info", "input"]);
export type StepKind = z.infer<typeof StepKindSchema>;

export const FieldInputTypeSchema = z.enum(["text", "date", "select", "checkbox"]);
export type FieldInputType = z.infer<typeof FieldInputTypeSchema>;

export const GuideFieldSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    label: z.string().trim().min(1).max(200),
    inputType: FieldInputTypeSchema,
    placeholder: z.string().trim().max(160).optional(),
    example: z.string().trim().max(160).optional(),
    options: z.array(z.string().trim().min(1).max(120)).min(1).max(30).optional(),
    required: z.boolean(),
    validationHint: z.string().trim().max(220).optional()
  })
  .superRefine((field, ctx) => {
    if (field.inputType === "select" && (!field.options || field.options.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select fields must include at least one option",
        path: ["options"]
      });
    }
  });

export const GuideStepSchema = z
  .object({
    id: z.string().trim().min(1).max(60),
    kind: StepKindSchema,
    title: z.string().trim().min(1).max(160),
    plainExplanation: z.string().trim().min(1).max(1000),
    alertText: z.string().trim().max(400).optional(),
    field: GuideFieldSchema.optional()
  })
  .superRefine((step, ctx) => {
    if (step.kind === "input" && !step.field) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Input steps must define a field",
        path: ["field"]
      });
    }
  });

export type GuideStep = z.infer<typeof GuideStepSchema>;

export const ScamSignalCodeSchema = z.enum([
  "URL_SHORTENER",
  "SUSPICIOUS_URL",
  "SENSITIVE_DATA_REQUEST",
  "ARTIFICIAL_URGENCY",
  "IMPERSONATION_OR_LURE"
]);
export type ScamSignalCode = z.infer<typeof ScamSignalCodeSchema>;

export const PhotoEvidenceSchema = z.object({
  signalCodes: z.array(ScamSignalCodeSchema).max(5),
  flaggedDomains: z.array(z.string().min(1).max(160)).max(8)
});
export type PhotoEvidence = z.infer<typeof PhotoEvidenceSchema>;

export const GuidePlanSchema = z.object({
  id: z.string().trim().min(1).max(80),
  sourceType: z.enum(["preset", "upload"]),
  language: LanguageSchema,
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(600),
  riskLevel: RiskLevelSchema,
  riskSummary: z.string().trim().min(1).max(400),
  redFlags: z.array(z.string().trim().min(1).max(240)).max(8),
  detectedDomains: z.array(z.string().trim().min(1).max(160)).max(8),
  recommendedActions: z.array(z.string().trim().min(1).max(240)).min(1).max(8),
  checklistRequirements: z.array(z.string().trim().min(1).max(200)).max(12),
  steps: z.array(GuideStepSchema).min(1).max(12),
  photoEvidence: PhotoEvidenceSchema.optional()
});

export type GuidePlan = z.infer<typeof GuidePlanSchema>;

// Generated plans have no approved answer-to-advice catalog yet. Keep the
// legacy GuideStepSchema separately for existing explain-step requests.
const AnalyzedInfoStepSchema = z.object({
  id: z.string().trim().min(1).max(60),
  kind: z.literal("info"),
  title: z.string().trim().min(1).max(160),
  plainExplanation: z.string().trim().min(1).max(1000),
  alertText: z.string().trim().max(400).optional()
}).strict();

export const AnalyzedGuidePlanSchema = GuidePlanSchema.extend({
  detectedDomains: z.array(z.string().min(1).max(160)).max(8),
  steps: z.array(AnalyzedInfoStepSchema).min(1).max(12)
});

/**
 * Decodes a clean base64 image payload and returns null if empty or malformed.
 */
export function decodeBase64Image(raw: string): Buffer | null {
  const normalized = raw.trim().replace(/\s+/g, "");
  if (!normalized || normalized.length % 4 === 1 || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    return null;
  }
  const buffer = Buffer.from(normalized, "base64");
  return buffer.length > 0 ? buffer : null;
}

export const AnalyzeDocumentRequestSchema = z.object({
  imageBase64: z.string().min(1),
  mimeType: z.string().min(1),
  language: LanguageSchema
});

export const CriticalRequestSchema = z.enum(["none", "remote_control", "pressured_transfer", "credentials"]);
export type CriticalRequest = z.infer<typeof CriticalRequestSchema>;

export const AnalyzeTextRequestSchema = z.object({
  text: z.string().trim().min(1).max(MAX_ANALYZE_TEXT_CHARS),
  language: LanguageSchema
});

export const AnalyzeTextResponseSchema = z
  .object({
    riskLevel: RiskLevelSchema,
    signalCodes: z.array(ScamSignalCodeSchema).max(5).transform((codes) => [...new Set(codes)]),
    criticalRequest: CriticalRequestSchema
  })
  .strict();

export type AnalyzeTextResponse = z.infer<typeof AnalyzeTextResponseSchema>;

export const ExplainStepRequestSchema = z.object({
  step: GuideStepSchema,
  planTitle: z.string().trim().min(1).max(200),
  question: z.string().trim().max(500).optional(),
  language: LanguageSchema
});

export const ExplainStepResponseSchema = z.object({
  explanation: z.string().trim().min(1).max(1200),
  example: z.string().trim().min(1).max(400)
});

export type ExplainStepResponse = z.infer<typeof ExplainStepResponseSchema>;

export const SpeakRateSchema = z.union([z.literal(0.8), z.literal(1), z.literal(1.25)]);
export type SpeakRate = z.infer<typeof SpeakRateSchema>;

export const SpeakRequestSchema = z.object({
  text: z.string().trim().min(1),
  language: LanguageSchema,
  rate: SpeakRateSchema.optional().default(1)
});
