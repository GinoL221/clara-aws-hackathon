import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { UiCopy } from "../i18n/copy";
import type { ExplainStepResponse, GuidePlan, GuideStep } from "../types/guide";
import { IconArrow, IconBack, IconHelp, IconInfo, IconSound } from "./Icons";
import { RiskBadge } from "./RiskBadge";

interface ExplanationStageProps {
  copy: UiCopy;
  plan: GuidePlan;
  stepIndex: number;
  answers: Record<string, string | boolean>;
  initialHelpOpen: boolean;
  isSpeaking: boolean;
  helpResult: ExplainStepResponse | null;
  helpIsOfflineFallback: boolean;
  isHelpLoading: boolean;
  onAnswerChange: (fieldName: string, value: string | boolean) => void;
  onListen: (text: string) => void;
  onRequestHelp: (step: GuideStep, question?: string) => void;
  onClearHelp: () => void;
  onAnnounce: (message: string) => void;
  onBack: () => void;
  onNext: () => void;
}

function isFieldFilled(step: GuideStep, value: string | boolean | undefined): boolean {
  if (step.kind !== "input" || !step.field) return true;
  if (!step.field.required) return true;
  if (step.field.inputType === "checkbox") {
    return value === true;
  }
  return typeof value === "string" && value.trim().length > 0;
}

export function ExplanationStage({
  copy,
  plan,
  stepIndex,
  answers,
  initialHelpOpen,
  isSpeaking,
  helpResult,
  helpIsOfflineFallback,
  isHelpLoading,
  onAnswerChange,
  onListen,
  onRequestHelp,
  onClearHelp,
  onAnnounce,
  onBack,
  onNext
}: ExplanationStageProps) {
  const step = plan.steps[stepIndex] ?? plan.steps[0];
  const isLastStep = stepIndex >= plan.steps.length - 1;

  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const questionId = `${fieldId}-question`;
  const questionHintId = `${fieldId}-question-hint`;

  const inputRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null);

  const [helpOpen, setHelpOpen] = useState(initialHelpOpen);
  const [question, setQuestion] = useState("");
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showValidationError, setShowValidationError] = useState(false);

  useEffect(() => {
    setHasInteracted(false);
    setShowValidationError(false);
    setQuestion("");
    onClearHelp();
    if (initialHelpOpen && step) {
      setHelpOpen(true);
      onRequestHelp(step);
    } else {
      setHelpOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.id, stepIndex]);

  if (!step) {
    return null;
  }

  const field = step.kind === "input" ? step.field : undefined;
  const currentValue = field ? answers[field.name] : undefined;
  const fieldValid = isFieldFilled(step, currentValue);
  const errorText = field?.validationHint || copy.explanation.validationFallback;
  const shouldShowError = Boolean(field && showValidationError && !fieldValid);

  const describedByIds: string[] = [];
  if (field?.example) describedByIds.push(hintId);
  if (shouldShowError) describedByIds.push(errorId);

  const handleToggleHelp = () => {
    if (helpOpen) {
      setHelpOpen(false);
      return;
    }
    setHelpOpen(true);
    if (!helpResult) {
      onRequestHelp(step);
    }
  };

  const handleQuestionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onRequestHelp(step, question.trim() || undefined);
  };

  const handleNextClick = () => {
    if (field && !fieldValid) {
      setHasInteracted(true);
      setShowValidationError(true);
      onAnnounce(`${field.label}: ${errorText}`);
      inputRef.current?.focus();
      return;
    }
    onNext();
  };

  const speechText = [
    step.title,
    step.plainExplanation,
    step.alertText ?? "",
    field ? `${field.label}. ${field.example ?? ""}` : "",
    helpOpen && helpResult ? `${helpResult.explanation}. ${helpResult.example}` : ""
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <>
      <section className="sheet">
        <div className="sheet-split sheet-split--wide-aside">
          <div>
            <div className="sheet-top-meta">
              <RiskBadge riskLevel={plan.riskLevel} copy={copy} />
              <span className="step-kicker">
                {copy.stepOfFour(3)} · {copy.subStepProgress(stepIndex + 1, plan.steps.length)}
              </span>
            </div>

            <h1 id="main-heading" tabIndex={-1}>
              {step.title}
            </h1>

            <div className="qa-stack">
              <div className="qa-card">
                <span className="qa-card-label">{copy.explanation.whatItSaysLabel}</span>
                <p>{step.plainExplanation}</p>
              </div>

              {step.alertText ? (
                <div className="qa-card qa-card--alert">
                  <span className="qa-card-label">{copy.explanation.watchOutLabel}</span>
                  <p>{step.alertText}</p>
                </div>
              ) : null}

              {field ? (
                <div className="qa-card qa-card--input">
                  <span className="qa-card-label">
                    {copy.explanation.yourAnswerLabel}
                    {field.required ? ` · ${copy.explanation.requiredBadge}` : ""}
                  </span>

                  {field.inputType === "checkbox" ? (
                    <>
                      {field.example ? (
                        <span id={hintId} className="field-hint">
                          {field.example}
                        </span>
                      ) : null}
                      <label htmlFor={fieldId} className="checkbox-row">
                        <input
                          ref={(node) => {
                            inputRef.current = node;
                          }}
                          id={fieldId}
                          type="checkbox"
                          checked={currentValue === true}
                          required={field.required}
                          aria-invalid={shouldShowError ? "true" : "false"}
                          aria-describedby={
                            describedByIds.length > 0 ? describedByIds.join(" ") : undefined
                          }
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setHasInteracted(true);
                            onAnswerChange(field.name, checked);
                            if (checked) {
                              setShowValidationError(false);
                            } else if (field.required) {
                              setShowValidationError(true);
                            }
                          }}
                        />
                        <span>{field.label}</span>
                      </label>
                    </>
                  ) : (
                    <>
                      <label htmlFor={fieldId} className="field-label">
                        {field.label}
                      </label>
                      {field.example ? (
                        <span id={hintId} className="field-hint">
                          {field.example}
                        </span>
                      ) : null}

                      {field.inputType === "select" ? (
                        <select
                          ref={(node) => {
                            inputRef.current = node;
                          }}
                          id={fieldId}
                          className="field-control"
                          value={typeof currentValue === "string" ? currentValue : ""}
                          required={field.required}
                          aria-invalid={shouldShowError ? "true" : "false"}
                          aria-describedby={
                            describedByIds.length > 0 ? describedByIds.join(" ") : undefined
                          }
                          onChange={(event) => {
                            const nextVal = event.target.value;
                            setHasInteracted(true);
                            onAnswerChange(field.name, nextVal);
                            if (nextVal.trim()) {
                              setShowValidationError(false);
                            }
                          }}
                          onBlur={() => {
                            if (hasInteracted && field.required && !fieldValid) {
                              setShowValidationError(true);
                            }
                          }}
                        >
                          <option value="">{copy.explanation.selectPlaceholder}</option>
                          {(field.options ?? []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          ref={(node) => {
                            inputRef.current = node;
                          }}
                          id={fieldId}
                          type={field.inputType === "date" ? "date" : "text"}
                          className="field-control"
                          value={typeof currentValue === "string" ? currentValue : ""}
                          placeholder={field.placeholder}
                          required={field.required}
                          aria-invalid={shouldShowError ? "true" : "false"}
                          aria-describedby={
                            describedByIds.length > 0 ? describedByIds.join(" ") : undefined
                          }
                          onChange={(event) => {
                            const nextVal = event.target.value;
                            setHasInteracted(true);
                            onAnswerChange(field.name, nextVal);
                            if (nextVal.trim()) {
                              setShowValidationError(false);
                            }
                          }}
                          onBlur={() => {
                            if (hasInteracted && field.required && !fieldValid) {
                              setShowValidationError(true);
                            }
                          }}
                        />
                      )}
                    </>
                  )}

                  {shouldShowError ? (
                    <p id={errorId} className="field-error">
                      <IconInfo />
                      <span>{errorText}</span>
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <aside>
            {helpOpen ? (
              <div className="help-panel" aria-live="polite">
                <span className="help-panel-heading">
                  <IconHelp />
                  <span>{copy.explanation.helpPanelTitle}</span>
                </span>

                {isHelpLoading ? (
                  <p>{copy.explanation.loadingHelp}</p>
                ) : helpResult ? (
                  <>
                    <p>{helpResult.explanation}</p>
                    <p className="help-panel-example">
                      <strong>{copy.explanation.helpExampleLabel}:</strong> {helpResult.example}
                    </p>
                    {helpIsOfflineFallback ? (
                      <p className="hint-copy">{copy.explanation.helpFallbackNote}</p>
                    ) : null}
                  </>
                ) : null}

                <form className="help-question-form" onSubmit={handleQuestionSubmit}>
                  <label htmlFor={questionId} className="field-label">
                    {copy.explanation.freeQuestionLabel}
                  </label>
                  <span id={questionHintId} className="field-hint">
                    {copy.explanation.freeQuestionHint}
                  </span>
                  <input
                    id={questionId}
                    type="text"
                    className="field-control"
                    value={question}
                    placeholder={copy.explanation.freeQuestionPlaceholder}
                    aria-describedby={questionHintId}
                    onChange={(event) => setQuestion(event.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-subtle btn-full"
                    aria-disabled={isHelpLoading}
                  >
                    {copy.explanation.askAnotherButton}
                  </button>
                </form>
              </div>
            ) : null}

            <div className="actions-col">
              <button
                type="button"
                className="btn btn-primary btn-full"
                aria-pressed={isSpeaking}
                onClick={() => onListen(speechText)}
              >
                <IconSound />
                <span>
                  {isSpeaking
                    ? copy.explanation.pauseButton
                    : copy.explanation.listenButton}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-full"
                aria-expanded={helpOpen}
                onClick={handleToggleHelp}
              >
                <IconHelp />
                <span>
                  {helpOpen
                    ? copy.explanation.hideHelpButton
                    : copy.explanation.notUnderstandButton}
                </span>
              </button>
            </div>
          </aside>
        </div>
      </section>

      <footer className="stage-footer">
        <button type="button" className="btn btn-subtle" onClick={onBack}>
          <IconBack />
          <span>{copy.explanation.backButton}</span>
        </button>

        <p className="stage-footer-note">{copy.footerDisclaimer}</p>

        <button type="button" className="btn btn-primary" onClick={handleNextClick}>
          <span>
            {isLastStep
              ? copy.explanation.nextToPlanButton
              : copy.explanation.nextStepButton}
          </span>
          <IconArrow />
        </button>
      </footer>
    </>
  );
}
