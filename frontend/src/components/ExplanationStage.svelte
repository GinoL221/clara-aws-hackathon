<script lang="ts">
  import { untrack } from "svelte";
  import type { UiCopy } from "../i18n/copy";
  import type { ExplainStepResponse, GuidePlan, GuideStep } from "../types/guide";
  import Icon from "./Icon.svelte";
  import RiskBadge from "./RiskBadge.svelte";

  interface Props {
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

  let {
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
  }: Props = $props();

  const uid = $props.id();
  const fieldId = `${uid}-field`;
  const hintId = `${uid}-hint`;
  const errorId = `${uid}-error`;
  const questionId = `${uid}-question`;
  const questionHintId = `${uid}-question-hint`;

  let inputEl: HTMLInputElement | HTMLSelectElement | undefined = $state();
  let helpOpen = $state(false);
  let question = $state("");
  let hasInteracted = $state(false);
  let showValidationError = $state(false);

  const step = $derived(plan.steps[stepIndex] ?? plan.steps[0]);
  const isLastStep = $derived(stepIndex >= plan.steps.length - 1);
  const field = $derived(step?.kind === "input" ? step.field : undefined);
  const currentValue = $derived(field ? answers[field.name] : undefined);

  function isFieldFilled(s: GuideStep | undefined, val: string | boolean | undefined): boolean {
    if (!s || s.kind !== "input" || !s.field) return true;
    if (!s.field.required) return true;
    if (s.field.inputType === "checkbox") {
      return val === true;
    }
    return typeof val === "string" && val.trim().length > 0;
  }

  const fieldValid = $derived(isFieldFilled(step, currentValue));
  const errorText = $derived(field?.validationHint || copy.explanation.validationFallback);
  const shouldShowError = $derived(Boolean(field && showValidationError && !fieldValid));

  const describedBy = $derived.by(() => {
    const ids: string[] = [];
    if (field?.example) ids.push(hintId);
    if (shouldShowError) ids.push(errorId);
    return ids.length > 0 ? ids.join(" ") : undefined;
  });

  const speechText = $derived.by(() => {
    if (!step) return "";
    return [
      step.title,
      step.plainExplanation,
      step.alertText ?? "",
      field ? `${field.label}. ${field.example ?? ""}` : "",
      helpOpen && helpResult ? `${helpResult.explanation}. ${helpResult.example}` : ""
    ]
      .filter(Boolean)
      .join(". ");
  });

  $effect(() => {
    // Track only plan.id and stepIndex for resetting per-step UI state
    void plan.id;
    void stepIndex;
    const currentStep = untrack(() => step);
    const openOnMount = untrack(() => initialHelpOpen);

    hasInteracted = false;
    showValidationError = false;
    question = "";

    untrack(() => {
      onClearHelp();
      if (openOnMount && currentStep) {
        helpOpen = true;
        onRequestHelp(currentStep);
      } else {
        helpOpen = false;
      }
    });
  });

  function handleToggleHelp() {
    if (helpOpen) {
      helpOpen = false;
      return;
    }
    helpOpen = true;
    if (!helpResult && step) {
      onRequestHelp(step);
    }
  }

  function handleQuestionSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!step) return;
    onRequestHelp(step, question.trim() || undefined);
  }

  function handleNextClick() {
    if (field && !fieldValid) {
      hasInteracted = true;
      showValidationError = true;
      onAnnounce(`${field.label}: ${errorText}`);
      inputEl?.focus();
      return;
    }
    onNext();
  }
</script>

{#if step}
  <section class="sheet">
    <div class="sheet-split sheet-split--wide-aside">
      <div>
        <div class="sheet-top-meta">
          <RiskBadge riskLevel={plan.riskLevel} {copy} />
          <span class="step-kicker">
            {copy.stepOfFour(3)} · {copy.subStepProgress(stepIndex + 1, plan.steps.length)}
          </span>
        </div>

        <h1 id="main-heading" tabindex="-1">
          {step.title}
        </h1>

        <div class="qa-stack">
          <div class="qa-card">
            <span class="qa-card-label">{copy.explanation.whatItSaysLabel}</span>
            <p>{step.plainExplanation}</p>
          </div>

          {#if step.alertText}
            <div class="qa-card qa-card--alert">
              <span class="qa-card-label">{copy.explanation.watchOutLabel}</span>
              <p>{step.alertText}</p>
            </div>
          {/if}

          {#if field}
            <div class="qa-card qa-card--input">
              <span class="qa-card-label">
                {copy.explanation.yourAnswerLabel}
                {field.required ? ` · ${copy.explanation.requiredBadge}` : ""}
              </span>

              {#if field.inputType === "checkbox"}
                {#if field.example}
                  <span id={hintId} class="field-hint">{field.example}</span>
                {/if}
                <label for={fieldId} class="checkbox-row">
                  <input
                    bind:this={inputEl}
                    id={fieldId}
                    type="checkbox"
                    checked={currentValue === true}
                    required={field.required}
                    aria-invalid={shouldShowError ? "true" : "false"}
                    aria-describedby={describedBy}
                    onchange={(event) => {
                      const checked = event.currentTarget.checked;
                      hasInteracted = true;
                      onAnswerChange(field.name, checked);
                      if (checked) {
                        showValidationError = false;
                      } else if (field.required) {
                        showValidationError = true;
                      }
                    }}
                  />
                  <span>{field.label}</span>
                </label>
              {:else}
                <label for={fieldId} class="field-label">
                  {field.label}
                </label>
                {#if field.example}
                  <span id={hintId} class="field-hint">{field.example}</span>
                {/if}

                {#if field.inputType === "select"}
                  <select
                    bind:this={inputEl}
                    id={fieldId}
                    class="field-control"
                    value={typeof currentValue === "string" ? currentValue : ""}
                    required={field.required}
                    aria-invalid={shouldShowError ? "true" : "false"}
                    aria-describedby={describedBy}
                    onchange={(event) => {
                      const nextVal = event.currentTarget.value;
                      hasInteracted = true;
                      onAnswerChange(field.name, nextVal);
                      if (nextVal.trim()) {
                        showValidationError = false;
                      }
                    }}
                    onblur={() => {
                      if (hasInteracted && field.required && !fieldValid) {
                        showValidationError = true;
                      }
                    }}
                  >
                    <option value="">{copy.explanation.selectPlaceholder}</option>
                    {#each field.options ?? [] as opt (opt)}
                      <option value={opt}>{opt}</option>
                    {/each}
                  </select>
                {:else}
                  <input
                    bind:this={inputEl}
                    id={fieldId}
                    type={field.inputType === "date" ? "date" : "text"}
                    class="field-control"
                    value={typeof currentValue === "string" ? currentValue : ""}
                    placeholder={field.placeholder}
                    required={field.required}
                    aria-invalid={shouldShowError ? "true" : "false"}
                    aria-describedby={describedBy}
                    oninput={(event) => {
                      const nextVal = event.currentTarget.value;
                      hasInteracted = true;
                      onAnswerChange(field.name, nextVal);
                      if (nextVal.trim()) {
                        showValidationError = false;
                      }
                    }}
                    onblur={() => {
                      if (hasInteracted && field.required && !fieldValid) {
                        showValidationError = true;
                      }
                    }}
                  />
                {/if}
              {/if}

              {#if shouldShowError}
                <p id={errorId} class="field-error">
                  <Icon name="info" />
                  <span>{errorText}</span>
                </p>
              {/if}
            </div>
          {/if}
        </div>
      </div>

      <aside>
        {#if helpOpen}
          <div class="help-panel" aria-live="polite">
            <span class="help-panel-heading">
              <Icon name="help" />
              <span>{copy.explanation.helpPanelTitle}</span>
            </span>

            {#if isHelpLoading}
              <p>{copy.explanation.loadingHelp}</p>
            {:else if helpResult}
              <p>{helpResult.explanation}</p>
              <p class="help-panel-example">
                <strong>{copy.explanation.helpExampleLabel}:</strong>
                {helpResult.example}
              </p>
              {#if helpIsOfflineFallback}
                <p class="hint-copy">{copy.explanation.helpFallbackNote}</p>
              {/if}
            {/if}

            <form class="help-question-form" onsubmit={handleQuestionSubmit}>
              <label for={questionId} class="field-label">
                {copy.explanation.freeQuestionLabel}
              </label>
              <span id={questionHintId} class="field-hint">
                {copy.explanation.freeQuestionHint}
              </span>
              <input
                id={questionId}
                type="text"
                class="field-control"
                value={question}
                placeholder={copy.explanation.freeQuestionPlaceholder}
                aria-describedby={questionHintId}
                oninput={(event) => {
                  question = event.currentTarget.value;
                }}
              />
              <button
                type="submit"
                class="btn btn-subtle btn-full"
                aria-disabled={isHelpLoading}
              >
                {copy.explanation.askAnotherButton}
              </button>
            </form>
          </div>
        {/if}

        <div class="actions-col">
          <button
            type="button"
            class="btn btn-primary btn-full"
            aria-pressed={isSpeaking}
            onclick={() => onListen(speechText)}
          >
            <Icon name="sound" />
            <span>
              {isSpeaking ? copy.explanation.pauseButton : copy.explanation.listenButton}
            </span>
          </button>

          <button
            type="button"
            class="btn btn-secondary btn-full"
            aria-expanded={helpOpen}
            onclick={handleToggleHelp}
          >
            <Icon name="help" />
            <span>
              {helpOpen ? copy.explanation.hideHelpButton : copy.explanation.notUnderstandButton}
            </span>
          </button>
        </div>
      </aside>
    </div>
  </section>

  <footer class="stage-footer">
    <button type="button" class="btn btn-subtle" onclick={onBack}>
      <Icon name="back" />
      <span>{copy.explanation.backButton}</span>
    </button>

    <p class="stage-footer-note">{copy.footerDisclaimer}</p>

    <button type="button" class="btn btn-primary" onclick={handleNextClick}>
      <span>
        {isLastStep ? copy.explanation.nextToPlanButton : copy.explanation.nextStepButton}
      </span>
      <Icon name="arrow" />
    </button>
  </footer>
{/if}
