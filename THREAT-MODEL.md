# Threat model: Clara
<!-- threat-model-format: 1 -->

> Written from the source code on 14/12/2026. Product rules this file protects: [`PRODUCT.md`](PRODUCT.md) §6.2 and §6.5 (`RNF-10`, `RNF-11`, `RNF-24` to `RNF-28`, `D-20`, `D-21`, `D-22`).

## System
Clara is a public web app that helps people with little digital experience understand a suspicious message before they act.
A Svelte single-page app (`frontend/`) is served from S3 through CloudFront; one Lambda behind an API Gateway HTTP API (`backend/`) attempts Textract first (denied by an organization SCP in this account), uses Amazon Bedrock Nova Lite multimodal as the live OCR fallback, builds a step guide with Bedrock Nova Lite and reads text aloud with Polly.
Infrastructure is one SAM stack (`template.yaml`) in `us-east-2`. There are no accounts, no database and no authentication.
Tests, synthetic fixtures, `design/` and `.impeccable/` do not ship.

Deployment facts:
- The API is reachable from the internet without authentication. `CorsOrigin` defaults to `*` in the template; the live stack is locked to the CloudFront origin by parameter. Only one origin is supported and the initial deployment requires a second deploy to lock it: this is a known gap. CORS does not stop direct calls.
- CloudFront has no CSP or HSTS ResponseHeadersPolicy configured.
- On this local branch, Noto Sans and Noto Serif Latin subsets are self-hosted (`@fontsource/noto-sans`, `@fontsource/noto-serif`) with no runtime third-party font requests. Note: the already-deployed `1d9b386` CloudFront build still loads Google Fonts (exposing visitor IP addresses to Google) until redeployed.
- Single tenant: every visitor is anonymous and equal. Nothing links two requests.
- Account logging check (`PRODUCT.md` P-03, verified 14/12/2026 in `us-east-2`): Bedrock model-invocation logging is disabled, API Gateway stage access logging is disabled (`AccessLogSettings: null`), and the Lambda CloudWatch log group retains metadata-only structured events for 7 days. Checking the AWS Organizations `AISERVICES_OPT_OUT_POLICY` returned `AccessDeniedException` from the member account, so `RNF-28` remains enforced (the UI makes no AWS retention or deletion promises).

## Principals
- P1 Message author: the person who wrote the suspicious SMS, e-mail or letter, usually a scammer. Controls: the text and image content that the user pastes or photographs, which reaches OCR and the Bedrock prompt. Trusted for: nothing.
- P2 Anonymous internet caller: anyone who calls the API directly. Controls: method, path and the whole JSON body of every route. Trusted for: nothing.
- P3 Clara user: the person being helped, in their own browser. Controls: what they paste or upload. Trusted for: their own data only; they are not expected to recognise what is sensitive.
- P4 Model output (Amazon Bedrock): text and structure generated from P1 content. Controls: every string and step in a `GuidePlan` and in step explanations. Trusted for: nothing; treated as untrusted data.
- P5 Operator: deploys the SAM stack and the frontend. Controls: parameters, IAM, logging. Trusted for: everything.

## Assets
- A1 Personal data of the user: identity numbers, card and account numbers, passwords and codes, contact and health data that may appear in a photographed document or that Clara could ask for.
- A2 The user's decision: a guide that understates the risk or tells the user to do what the scammer wants causes real money loss.
- A3 AWS budget: Bedrock, Polly and Textract calls are paid per use (USD 10 budget, `RNF-15`).
- A4 The user's trust in what Clara says about their data.

## Wanted
- W1 Clara asks for, stores or prints personal data: a generated step that requests an identity number, card, password or code, or an output (PDF, copy) that carries it. Where: S1, S4. Why: `RNF-24`, `RNF-26`, `D-20`.
- W2 Message content steers the guide: text written by P1 makes the model lower the risk, drop a warning, or recommend contacting the sender, paying or sharing data. Where: S1, S2. Why: A2.
- W3 User content reaches persistent storage: image, OCR text, pasted text, questions or answers written to logs, `localStorage`, S3 or any database. Where: S1, S2, S3, S4, S5. Why: `RNF-10`, `RNF-11`, `D-19`.
- W4 Model text is rendered as markup or with leaked formatting (HTML, markdown such as `**`). Where: S1 and S2 for backend model-text cleaning; S4 renders text via Svelte interpolation, but does not clean markdown from pasted text. Why: `RNF-27`.
- W5 Unauthenticated callers drive paid AI calls beyond the throttles or size limits. Where: S1, S2, S3, S5. Why: A3.
- W6 The interface promises something about data handling that the code or the deployment does not do. Where: S4. Why: `RNF-25`, `RNF-28`, A4.

## Not wanted
- N1 The API has no user authentication. Reason: accepted by design, Clara has no accounts; abuse is bounded by throttling and size limits (W5 still applies). Source: `PRODUCT.md` §8 ("Autenticación (Cognito) o perfiles de usuario" is out of scope).

## Validation
- V1 A finding names the input, the principal that controls it (P1 to P4), and the path from the entry point to the sink, with file and symbol.
- V2 A W1 or W2 finding shows the model output or prompt text that produces it; a model that merely could misbehave is not enough without the missing control in the code.
- V3 Check backend behaviour with `npm test` in `backend/` (vitest) and frontend behaviour with `npx vitest run` and `npm run test:e2e` in `frontend/`. Use only the synthetic fixtures; never real documents.

## Surfaces

### S1 Photo analysis
- paths: `backend/src/handler.ts`, `backend/src/router.ts`, `backend/src/schemas.ts`, `backend/src/awsClients.ts`, `backend/src/scamRules.ts`
- reached by: P2 directly, P3 through the app, P1 through the image content
- input: `POST /api/analyze-document` with `imageBase64`, `mimeType`, `language`
- invariants:
  - I1 Only JPEG or PNG images whose decoded size is at most 3 MiB are processed. Enforced: `backend/src/router.ts` `handleApiRequest`, `backend/src/schemas.ts`. Before sending, `HomeStage.svelte` discloses both Amazon Textract and Amazon Bedrock and requires explicit user confirmation.
  - I2 A plan returned to the browser always passes the `GuidePlan` schema with bounded lengths, `kind: "info"` only (no model-generated `input` fields), and at most 12 steps. Enforced: `backend/src/schemas.ts` `AnalyzedGuidePlanSchema`, `backend/src/awsClients.ts` `generateGuidePlanFromOcr`.
  - I3 The final risk level is never lower than the deterministic level from the rules, and `photoEvidence` (`signalCodes` + `flaggedDomains`) is computed deterministically from `analyzeScamSignals` (overwriting any model-supplied value). Enforced: `backend/src/awsClients.ts` `generateGuidePlanFromOcr`, `backend/src/scamRules.ts`.
  - I4 OCR text sent to Bedrock is cut to 8,000 characters, and all cleaned model fields pass linear single-pass HTML tag stripping (`stripHtmlTags`) without regex backtracking. Enforced: `backend/src/awsClients.ts` `generateGuidePlanFromOcr`, `cleanModelText`.
- sinks: Textract and Bedrock calls (cost, A3); the generated plan returned by the API (A1, A2). Note: in the result-first UI (`SignalsStage.svelte`), photo results show fixed guidance plus Clara's localized descriptions for `photoEvidence` without rendering OCR or raw model prose (`D-21`, `D-22`).

### S2 Step help (`POST /api/explain-step`, public deployed backend endpoint unused by the UI)
- paths: `backend/src/router.ts`, `backend/src/schemas.ts`, `backend/src/awsClients.ts`
- reached by: P2 directly (the result-first browser UI uses local deterministic help in `SignalsStage.svelte` without calling this route, `D-21`)
- input: `POST /api/explain-step` with `step`, `planTitle`, optional `question`, `language`
- invariants:
  - I5 Title is at most 200 and the question at most 500 characters; the step must be a valid step. Enforced: `backend/src/schemas.ts` `ExplainStepRequestSchema`.
  - I6 Model output is bounded (400 tokens; explanation 1,200 and example 400 characters). Enforced: `backend/src/awsClients.ts` `generateStepExplanation`.
- sinks: Bedrock call (A3); explanation response.

### S3 Read aloud
- paths: `backend/src/router.ts`, `backend/src/schemas.ts`, `backend/src/awsClients.ts`
- reached by: P2 directly, P3 through the app
- input: `POST /api/speak` with `text`, `language`, optional `rate`
- invariants:
  - I7 Rate is one of 0.8, 1 or 1.25 and language is `es` or `en`. Enforced: `backend/src/schemas.ts` `SpeakRequestSchema`, `LanguageSchema`.
  - I8 Text is cut to 1,500 characters and XML-escaped before it goes into SSML. Enforced: `backend/src/awsClients.ts` `buildPollyPayload`.
- sinks: Polly call (A3).

### S4 Browser app
- paths: `frontend/src/**`
- reached by: P3; P4 through API responses (kept off photo result UI); P1 through pasted text
- input: pasted text, chosen image
- invariants:
  - I9 All strings are rendered as text through Svelte interpolation; `{@html}` is not used anywhere in `frontend/src/`. Enforced: `frontend/src/components/HomeStage.svelte`, `SignalsStage.svelte`, `RiskNotice.svelte`, `RecoveryNotice.svelte`, `PrintGuide.svelte`.
  - I10 Only accessibility preferences are stored in the browser (`clara:language`, `clara:highContrast`, `clara:fontScale`, `clara:speechRate`). Selection of the optional closed-catalog question (`expected-message`, shown only on `medium` risk) stays in component memory only. Enforced: `frontend/src/lib/preferences.ts`, `frontend/src/lib/closedQuestions.ts`, `frontend/src/components/SignalsStage.svelte`.
  - I11 Pasted text is analysed in the browser with no network call by default; Polly receives only fixed guidance; PDF/copy/Web Share receive fixed guidance plus closed-catalog signal descriptions and sanitized bare hostnames without URL paths/queries, user-pasted text, OCR/model prose, or closed-question answers. Only if the user explicitly opens and confirms the optional second opinion (S6) is the reviewed/redacted text sent to `POST /api/analyze-text`. Enforced: `frontend/src/lib/clientScamRules.ts` `buildPlanFromPastedText`, `frontend/src/lib/guideExport.ts` `createGuideExport`, `frontend/src/components/SignalsStage.svelte`.
- sinks: the screen, the clipboard ("Copiar pasos"), Web Share ("Compartir guía"), the printed PDF (`PrintGuide.svelte`).

### S5 Infrastructure
- paths: `template.yaml`
- reached by: P5
- input: SAM parameters
- invariants:
  - I12 Paid routes are throttled: analyze-document, analyze-text, and speak at 1 request per second with burst 3, explain at 2 with burst 5. Enforced: `template.yaml` `ClaraHttpApi`.
  - I13 The Lambda can only call `textract:DetectDocumentText`, `polly:SynthesizeSpeech` and `bedrock:InvokeModel` on the configured model. Enforced: `template.yaml` `ClaraApiFunction`.
  - I14 The frontend bucket blocks public access and is read only by CloudFront through OAC; HTTP redirects to HTTPS. Enforced: `template.yaml` `FrontendBucket`, `CloudFrontOAC`.
  - I15 Lambda logs are kept for 7 days. Enforced: `template.yaml` `ClaraLogGroup`.
- sinks: IAM permissions, logs, public exposure.

### S6 Optional pasted-text AI second opinion (M7, local branch only)
- paths: `backend/src/router.ts`, `backend/src/schemas.ts`, `backend/src/awsClients.ts`, `frontend/src/lib/secondOpinion.ts`, `frontend/src/components/SignalsStage.svelte`, `frontend/src/App.svelte`
- reached by: P2 directly; P3 only after explicit two-step confirmation with editable redaction box (`autocomplete="off"`) and `RNF-25`/`RNF-28` notice; P1 through pasted text
- input: `POST /api/analyze-text` with `text` (1–4,000 chars) and `language`
- invariants:
  - I16 Initial pasted-text checking remains 100% on-device with zero network calls; S6 is never automatic and never offered on presets or photo results. Enforced: `frontend/src/App.svelte`, `frontend/src/components/SignalsStage.svelte`.
  - I17 Output is strictly closed enums (`riskLevel`, `signalCodes`, `criticalRequest`) validated with `zod`; zero model prose or generated input fields are returned or displayed, and `maxRiskLevel` preserves the deterministic floor against prompt injection (W2). Enforced: `backend/src/schemas.ts` `AnalyzeTextResponseSchema`, `backend/src/awsClients.ts` `analyzePastedTextWithBedrock`, `frontend/src/lib/secondOpinion.ts` `applyAiSecondOpinion`.
  - I18 Nothing is persisted to `localStorage` or any database, and logs remain metadata-only (`G1`, `G2`). On network/API failure, the local verdict and steps stay intact. Enforced: `backend/src/router.ts`, `frontend/src/App.svelte`.
- sinks: Bedrock call (A3); closed-enum risk upgrade merged into local guidance.

## Global invariants
- G1 Logs carry only event, route, status, duration and error code; never the body, image, OCR text, question or answers. Enforced: `backend/src/router.ts` `logEvent`.
- G2 No user content is persisted: no database exists in the stack and the browser stores only preferences. Enforced: `template.yaml` (no data store), `frontend/src/lib/preferences.ts`.
