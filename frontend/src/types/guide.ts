export type Language = "es" | "en";
export type RiskLevel = "low" | "medium" | "high";
export type CriticalRequest = "remote_control" | "pressured_transfer" | "credentials";
export type ScamSignalCode =
  | "URL_SHORTENER"
  | "SUSPICIOUS_URL"
  | "SENSITIVE_DATA_REQUEST"
  | "ARTIFICIAL_URGENCY"
  | "IMPERSONATION_OR_LURE";

export interface PhotoEvidence {
  signalCodes: ScamSignalCode[];
  flaggedDomains: string[];
}
export type StepKind = "info" | "input";
export type FieldInputType = "select" | "checkbox";
export type SpeakRate = 0.8 | 1 | 1.25;
export type AppStage = "home" | "signals";

export interface GuideField {
  name: string;
  label: string;
  inputType: FieldInputType;
  placeholder?: string;
  example?: string;
  options?: string[];
  required: boolean;
  validationHint?: string;
}

export interface GuideStep {
  id: string;
  kind: StepKind;
  title: string;
  plainExplanation: string;
  alertText?: string;
  field?: GuideField;
}

export interface SampleHighlight {
  phrase: string;
  signalIndex: number;
}

export interface SampleMessagePreview {
  text: string;
  sender: string;
  highlights?: SampleHighlight[];
}

export interface ExplainStepResponse {
  explanation: string;
  example: string;
}

export interface TextSecondOpinionResponse {
  riskLevel: RiskLevel;
  signalCodes: ScamSignalCode[];
  criticalRequest: CriticalRequest | "none";
}

export interface SignalDetail {
  title: string;
  detail: string;
  icon: "link" | "clock" | "pin" | "card" | "look";
}

export interface GuidePlan {
  id: string;
  sourceType: "preset" | "upload";
  language: Language;
  title: string;
  summary: string;
  riskLevel: RiskLevel;
  riskSummary: string;
  redFlags: string[];
  detectedDomains: string[];
  recommendedActions: string[];
  checklistRequirements: string[];
  steps: GuideStep[];
  /* Optional frontend presentation & offline metadata */
  cardSummary?: string;
  cardIcon?: "msg" | "box" | "cal";
  signalDetails?: SignalDetail[];
  sampleMessage?: SampleMessagePreview;
  offlineStepHelp?: Record<string, ExplainStepResponse>;
  photoEvidence?: PhotoEvidence;
  detectedEvidence?: PhotoEvidence;
  criticalRequest?: CriticalRequest;
}
