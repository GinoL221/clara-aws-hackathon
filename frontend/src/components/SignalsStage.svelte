<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import { SPEECH_RATES } from "../lib/preferences";
  import { pastedTextExcess } from "../lib/pastedText";
  import type { GuidePlan, Language, SampleHighlight, SpeakRate } from "../types/guide";
  import { formatGuideExport, type GuideExport } from "../lib/guideExport";
  import {
    getClosedQuestionForRisk,
    getGuidanceAdjustment,
    type ExpectedMessageOption
  } from "../lib/closedQuestions";
  import Icon from "./Icon.svelte";
  import RiskNotice from "./RiskNotice.svelte";
  import RecoveryNotice from "./RecoveryNotice.svelte";

  let {
    copy,
    plan,
    language,
    isPhotoResult,
    exportData,
    isSpeaking,
    isSpeechLoading,
    isSpeechFallback = false,
    speechRate,
    onChangeSpeechRate,
    onListen,
    onAnnounce,
    onBack,
    canRequestSecondOpinion = false,
    pastedRawText = null,
    hasSecondOpinion = false,
    isSecondOpinionLoading = false,
    secondOpinionError = null,
    onRequestSecondOpinion,
    onClearSecondOpinionError
  }: {
    copy: UiCopy;
    plan: GuidePlan;
    language: Language;
    isPhotoResult: boolean;
    exportData: GuideExport | null;
    isSpeaking: boolean;
    isSpeechLoading: boolean;
    isSpeechFallback?: boolean;
    speechRate: SpeakRate;
    onChangeSpeechRate: (rate: SpeakRate) => void;
    onListen: (text: string) => void;
    onAnnounce: (message: string) => void;
    onBack: () => void;
    canRequestSecondOpinion?: boolean;
    pastedRawText?: string | null;
    hasSecondOpinion?: boolean;
    isSecondOpinionLoading?: boolean;
    secondOpinionError?: string | null;
    onRequestSecondOpinion?: (redactedText: string) => void;
    onClearSecondOpinionError?: () => void;
  } = $props();

  let copyStatus = $state<"idle" | "copied" | "failed">("idle");
  let shareStatus = $state<"idle" | "shared" | "failed">("idle");
  let selectedExpectedOption = $state<ExpectedMessageOption | null>(null);
  let showSecondOpinionForm = $state(false);
  let redactedText = $state("");
  let secondOpinionValidationError = $state<"empty" | "limit" | null>(null);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const guidance = $derived(exportData!);
  const closedQuestion = $derived(getClosedQuestionForRisk(plan.riskLevel, language));
  const guidanceAdjustment = $derived(getGuidanceAdjustment(selectedExpectedOption, language));
  const actionItems = $derived(guidance.steps.items);
  const checklistItems = $derived(
    !isPhotoResult && plan.sourceType === "preset" ? plan.checklistRequirements : []
  );
  const showAvoidSection = $derived(plan.riskLevel !== "low" || isPhotoResult);
  const hasPhotoEvidence = $derived(
    isPhotoResult &&
      ((plan.photoEvidence?.signalCodes.length ?? 0) > 0 ||
        (plan.photoEvidence?.flaggedDomains.length ?? 0) > 0)
  );
  const localHelp = $derived.by(() => {
    if (!isPhotoResult && plan.sourceType === "preset") {
      const firstId = plan.steps[0]?.id;
      const help = firstId ? plan.offlineStepHelp?.[firstId] : undefined;
      if (help) {
        return `${help.explanation} ${help.example}`.trim();
      }
    }
    return copy.result.helpByRisk[plan.riskLevel];
  });
  const speechText = $derived([
    guidance.risk,
    guidance.reason,
    ...(guidance.recovery ? [guidance.recovery.heading, ...guidance.recovery.items] : []),
    guidance.steps.heading,
    ...guidance.steps.items,
    guidance.avoid.heading,
    ...guidance.avoid.items
  ].join(". "));
  const title = $derived(isPhotoResult ? copy.result.photoTitle : plan.title);

  $effect(() => {
    plan.id;
    copyStatus = "idle";
    shareStatus = "idle";
    selectedExpectedOption = null;
    showSecondOpinionForm = false;
    redactedText = "";
    secondOpinionValidationError = null;
  });

  function openSecondOpinionForm() {
    redactedText = pastedRawText ?? "";
    secondOpinionValidationError = null;
    onClearSecondOpinionError?.();
    showSecondOpinionForm = true;
  }

  function submitSecondOpinion(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = redactedText.trim();
    if (!trimmed) {
      secondOpinionValidationError = "empty";
      return;
    }
    if (pastedTextExcess(trimmed) > 0) {
      secondOpinionValidationError = "limit";
      return;
    }
    secondOpinionValidationError = null;
    onRequestSecondOpinion?.(trimmed);
  }

  $effect(() => {
    language;
    copyStatus = "idle";
    shareStatus = "idle";
  });

  function selectExpectedOption(option: ExpectedMessageOption) {
    selectedExpectedOption = option;
    const adjustment = getGuidanceAdjustment(option, language);
    if (adjustment) {
      onAnnounce(adjustment.heading);
    }
  }

  async function copyGuide() {
    if (!exportData) return;
    shareStatus = "idle";
    try {
      await navigator.clipboard.writeText(formatGuideExport(exportData));
      copyStatus = "copied";
      onAnnounce(copy.plan.copiedAnnouncement);
    } catch {
      copyStatus = "failed";
      onAnnounce(copy.plan.copyFailedAnnouncement);
    }
  }

  async function shareGuide() {
    if (!exportData || !canShare) return;
    copyStatus = "idle";
    try {
      await navigator.share({
        title: exportData.title,
        text: formatGuideExport(exportData)
      });
      shareStatus = "shared";
      onAnnounce(copy.plan.sharedAnnouncement);
    } catch (error) {
      if ((error as { name?: string } | null)?.name === "AbortError") {
        return;
      }
      shareStatus = "failed";
      onAnnounce(copy.plan.shareFailedAnnouncement);
    }
  }

  function splitHighlightedText(text: string, highlights?: SampleHighlight[]): Array<{ text: string; signalIndex?: number }> {
    let segments: Array<{ text: string; signalIndex?: number }> = [{ text }];
    for (const item of highlights ?? []) {
      const next: typeof segments = [];
      for (const segment of segments) {
        if (segment.signalIndex !== undefined || !item.phrase) { next.push(segment); continue; }
        const index = segment.text.toLowerCase().indexOf(item.phrase.toLowerCase());
        if (index < 0) { next.push(segment); continue; }
        if (index > 0) next.push({ text: segment.text.slice(0, index) });
        next.push({ text: segment.text.slice(index, index + item.phrase.length), signalIndex: item.signalIndex });
        if (index + item.phrase.length < segment.text.length) next.push({ text: segment.text.slice(index + item.phrase.length) });
      }
      segments = next;
    }
    return segments;
  }

  const messageSegments = $derived(plan.sampleMessage && !isPhotoResult
    ? splitHighlightedText(plan.sampleMessage.text, plan.sampleMessage.highlights) : []);
</script>

<section class="sheet sheet--ruled result">
  <div class="result-top-bar">
    <button type="button" class="btn btn-subtle back-top-btn" onclick={onBack}>
      <Icon name="back" />
      <span>{copy.result.backToHome}</span>
    </button>
  </div>

  <h1 id="main-heading" tabindex="-1">{title}</h1>

  <RiskNotice level={plan.riskLevel} {language} />

  {#if plan.riskLevel !== "low"}
    <RecoveryNotice {language} level={plan.riskLevel} recovery={guidance.recovery} />
  {/if}

  <section class="result-section" aria-labelledby="result-actions">
    <h2 id="result-actions">{guidance.steps.heading}</h2>
    {#if !isPhotoResult && plan.riskSummary}
      <p class="plain-copy result-summary">{plan.riskSummary}</p>
    {/if}
    <ol class="plan-list">
      {#each actionItems as action, index}
        <li class="action-item">
          <span class="action-num-box" aria-hidden="true">{index + 1}</span>
          <span class="action-text">{action}</span>
        </li>
      {/each}
    </ol>

    {#if !isPhotoResult && plan.sourceType === "preset" && plan.id === "turno-medico-prueba"}
      <div class="checklist-box">
        <h3>{language === "es" ? "Detalles del ejemplo" : "Example details"}</h3>
        <ul>{#each plan.recommendedActions as item}<li>{item}</li>{/each}</ul>
      </div>
    {/if}

    {#if checklistItems.length > 0}
      <div class="checklist-box">
        <h3>{copy.result.checklistHeading}</h3>
        <ul>
          {#each checklistItems as item}
            <li>{item}</li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if showAvoidSection}
      <h3 class="avoid-heading">{guidance.avoid.heading}</h3>
      <ul class="avoid-list">
        {#each guidance.avoid.items as item}
          <li>{item}</li>
        {/each}
      </ul>
    {/if}

    {#if closedQuestion}
      <div class="optional-question">
        <div class="optional-question-head">
          <h3 id="closed-question-heading">{closedQuestion.prompt}</h3>
          <span class="optional-pill">{closedQuestion.optionalLabel}</span>
        </div>
        <p class="plain-copy optional-question-helper">{closedQuestion.helperText}</p>
        <div class="choice-row" role="group" aria-labelledby="closed-question-heading">
          {#each closedQuestion.options as option (option.id)}
            <button
              type="button"
              class="btn btn-subtle choice-btn"
              aria-pressed={selectedExpectedOption === option.id}
              onclick={() => selectExpectedOption(option.id)}
            >
              {option.label}
            </button>
          {/each}
        </div>
        {#if guidanceAdjustment}
          <div class="adjusted-guidance">
            <p class="adjusted-guidance-heading">{guidanceAdjustment.heading}</p>
            <ol class="adjusted-guidance-list">
              {#each guidanceAdjustment.steps as step}
                <li>{step}</li>
              {/each}
            </ol>
          </div>
        {/if}
      </div>
    {/if}
  </section>

  {#if hasPhotoEvidence && plan.photoEvidence}
    <details class="result-details">
      <summary><Icon name="look" />{copy.result.seePhotoSignals}</summary>
      <div class="details-body">
        {#if plan.photoEvidence.signalCodes.length > 0}
          <ol class="signals-detail-list">
            {#each plan.photoEvidence.signalCodes as code}
              {@const entry = copy.result.photoSignals[code]}
              <li><strong>{entry.title}:</strong> {entry.detail}</li>
            {/each}
          </ol>
        {/if}
        {#if plan.photoEvidence.flaggedDomains.length > 0}
          <div class="photo-domains">
            <p class="evidence-header">{copy.result.photoDomainsLabel}</p>
            <ul class="photo-domains-list">
              {#each plan.photoEvidence.flaggedDomains as domain}
                <li class="photo-domain-chip">{domain}</li>
              {/each}
            </ul>
          </div>
        {/if}
        <p class="hint-copy">{copy.result.photoEvidencePrivacyNote}</p>
      </div>
    </details>
  {:else if !isPhotoResult && (plan.sampleMessage || plan.signalDetails?.length)}
    <details class="result-details">
      <summary><Icon name="look" />{copy.result.seeSignalsAndMessage}</summary>
      <div class="details-body">
        {#if plan.signalDetails?.length}
          <ol class="signals-detail-list">
            {#each plan.signalDetails as signal}
              <li><strong>{signal.title}:</strong> {signal.detail}</li>
            {/each}
          </ol>
        {/if}
        {#if plan.sampleMessage}
          <p class="evidence-header">
            {plan.sourceType === "preset" ? copy.signals.sampleMessageHeader : copy.signals.pastedMessageHeader}
          </p>
          <p class="evidence">
            {#each messageSegments as segment}{#if segment.signalIndex !== undefined}<mark>{segment.text}<sup>{segment.signalIndex}</sup></mark>{:else}{segment.text}{/if}{/each}
          </p>
          <p class="hint-copy">{plan.sampleMessage.sender}</p>
        {/if}
      </div>
    </details>
  {/if}

  <details class="result-details">
    <summary><Icon name="help" />{copy.result.dontUnderstand}</summary>
    <div class="details-body">
      <p class="plain-copy">{localHelp}</p>
    </div>
  </details>

  {#if canRequestSecondOpinion}
    <section class="second-opinion-box" aria-labelledby="second-opinion-heading">
      <h2 id="second-opinion-heading">{copy.result.secondOpinion.heading}</h2>
      {#if hasSecondOpinion}
        <p class="copy-feedback copy-feedback--ok">{copy.result.secondOpinion.appliedNotice}</p>
      {:else if !showSecondOpinionForm}
        <p class="plain-copy">{copy.result.secondOpinion.intro}</p>
        <button type="button" class="btn btn-subtle" onclick={openSecondOpinionForm}>
          <Icon name="look" />
          <span>{copy.result.secondOpinion.openButton}</span>
        </button>
      {:else}
        <form class="second-opinion-form" onsubmit={submitSecondOpinion} novalidate>
          <p class="plain-copy">{copy.result.secondOpinion.disclosure}</p>
          <label for="second-opinion-input" class="field-label">
            {copy.result.secondOpinion.textareaLabel}
          </label>
          <textarea
            id="second-opinion-input"
            autocomplete="off"
            class="field-control"
            value={redactedText}
            aria-invalid={secondOpinionValidationError ? "true" : "false"}
            aria-describedby={secondOpinionValidationError ? "second-opinion-error" : undefined}
            oninput={(event) => {
              redactedText = event.currentTarget.value;
              onClearSecondOpinionError?.();
              if (
                (secondOpinionValidationError === "empty" && redactedText.trim()) ||
                (secondOpinionValidationError === "limit" && pastedTextExcess(redactedText.trim()) === 0)
              ) {
                secondOpinionValidationError = null;
              }
            }}
          ></textarea>
          {#if secondOpinionValidationError}
            <p id="second-opinion-error" class="field-error" role="alert">
              <Icon name="info" />
              <span>
                {secondOpinionValidationError === "empty"
                  ? copy.result.secondOpinion.emptyError
                  : copy.result.secondOpinion.limitError(pastedTextExcess(redactedText.trim()))}
              </span>
            </p>
          {/if}
          {#if secondOpinionError}
            <p class="copy-feedback copy-feedback--error" role="alert">{secondOpinionError}</p>
          {/if}
          <div class="actions-row">
            <button
              type="submit"
              class="btn btn-secondary"
              aria-busy={isSecondOpinionLoading}
              disabled={isSecondOpinionLoading}
            >
              <span>
                {isSecondOpinionLoading
                  ? copy.result.secondOpinion.loadingButton
                  : copy.result.secondOpinion.confirmButton}
              </span>
            </button>
            <button
              type="button"
              class="btn btn-subtle"
              disabled={isSecondOpinionLoading}
              onclick={() => {
                showSecondOpinionForm = false;
                secondOpinionValidationError = null;
                onClearSecondOpinionError?.();
              }}
            >
              <span>{copy.result.secondOpinion.cancelButton}</span>
            </button>
          </div>
        </form>
      {/if}
    </section>
  {/if}

  <section class="audio-actions" aria-label={copy.result.listenGuide}>
    <div class="audio-controls-row">
      <button
        type="button"
        class="btn btn-primary"
        aria-pressed={isSpeaking}
        aria-busy={isSpeechLoading}
        disabled={isSpeechLoading}
        onclick={() => onListen(speechText)}
      >
        <Icon name={isSpeaking ? "stop" : "sound"} />
        <span>
          {#if isSpeechLoading}
            {copy.result.loadingAudio}
          {:else if isSpeaking}
            {copy.result.stopAudio}
          {:else}
            {copy.result.listenGuide}
          {/if}
        </span>
      </button>

      <div class="speed-control">
        <span class="speed-label" id="voice-speed-label">{copy.speechRateLabel}</span>
        <div class="lang-group" role="group" aria-labelledby="voice-speed-label">
          {#each SPEECH_RATES as rate (rate)}
            {@const option = copy.speechRateOptions[String(rate) as "0.8" | "1" | "1.25"]}
            <button
              type="button"
              class="lang-btn"
              aria-pressed={speechRate === rate}
              onclick={() => onChangeSpeechRate(rate)}
            >
              {option.short}<span class="visually-hidden"> · {option.description}</span>
            </button>
          {/each}
        </div>
      </div>
    </div>

    <p class="hint-copy">{copy.result.pollyDisclosure}</p>
    {#if isSpeaking && isSpeechFallback}
      <p class="hint-copy audio-fallback-note">{copy.speech.fallbackVisible}</p>
    {/if}
  </section>

  <div class="export-block">
    <div class="export-actions">
      <button type="button" class="btn btn-secondary" onclick={() => window.print()}>
        <Icon name="print" />
        <span>{copy.result.savePdf}</span>
      </button>
      <button type="button" class="btn btn-secondary" onclick={copyGuide}>
        <Icon name="copy" />
        <span>{copy.result.copySteps}</span>
      </button>
      {#if canShare}
        <button type="button" class="btn btn-secondary" onclick={shareGuide}>
          <Icon name="share" />
          <span>{copy.result.shareGuide}</span>
        </button>
      {/if}
    </div>

    <p class="hint-copy export-family-hint">{copy.result.shareFamilyHint}</p>

    {#if copyStatus === "copied"}
      <p class="copy-feedback copy-feedback--ok">{copy.result.copiedVisible}</p>
    {:else if copyStatus === "failed"}
      <p class="copy-feedback copy-feedback--error" role="alert">{copy.result.copyFailedVisible}</p>
    {:else if shareStatus === "shared"}
      <p class="copy-feedback copy-feedback--ok">{copy.result.sharedVisible}</p>
    {:else if shareStatus === "failed"}
      <p class="copy-feedback copy-feedback--error" role="alert">{copy.result.shareFailedVisible}</p>
    {/if}
  </div>

  <p class="hint-copy result-disclaimer">{copy.result.footerNote}</p>

  <button type="button" class="btn btn-secondary btn-full" onclick={onBack}>
    <Icon name="back" />
    <span>{copy.plan.restartButton}</span>
  </button>
</section>

<style>
  .result { display: grid; gap: 1.5rem; }
  .result-top-bar { display: flex; justify-content: flex-start; }
  .result-section { display: grid; gap: 0.75rem; }
  .result h2, .avoid-heading { font-family: var(--font-serif); color: var(--color-ink); }
  .result h2 { font-size: 1.45rem; line-height: 1.25; margin: 0.25rem 0 0; }
  .result-summary { margin-top: 0; }
  .avoid-heading { font-size: 1.15rem; line-height: 1.3; margin: 1.1rem 0 0; }
  .avoid-list { padding-left: 1.35rem; margin: 0; display: grid; gap: 0.5rem; }
  .checklist-box h3 { font-size: 1rem; font-weight: 800; color: var(--color-ink); margin-bottom: 0.45rem; }

  .optional-question {
    margin-top: 1rem;
    padding: 1rem 1.1rem;
    border: 1.5px solid var(--color-hairline);
    border-radius: 0.5rem;
    background: var(--color-linen);
    display: grid;
    gap: 0.75rem;
  }
  .optional-question-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem 0.75rem;
  }
  .optional-question-head h3 {
    font-size: 1.05rem;
    line-height: 1.3;
    margin: 0;
  }
  .optional-pill {
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--color-stone);
    padding: 0.2rem 0.55rem;
    border: 1px solid var(--color-border);
    border-radius: 999px;
    background: var(--color-paper);
  }
  .optional-question-helper {
    margin: 0;
    color: var(--color-stone);
  }
  .choice-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
  }
  .choice-btn[aria-pressed="true"] {
    background: var(--color-ink);
    color: var(--color-paper);
    border-color: var(--color-ink);
  }
  .adjusted-guidance {
    padding: 0.9rem 1rem;
    border: 1.5px solid var(--color-brand);
    border-radius: 0.45rem;
    background: var(--color-lavender);
    color: var(--color-ink);
    display: grid;
    gap: 0.45rem;
  }
  .adjusted-guidance-heading {
    margin: 0;
    font-weight: 800;
    line-height: 1.35;
  }
  .adjusted-guidance-list {
    margin: 0;
    padding-left: 1.25rem;
    display: grid;
    gap: 0.3rem;
    line-height: 1.45;
  }

  .result-details {
    border: 1.5px solid var(--color-hairline);
    border-radius: 0.5rem;
    background: var(--color-surface);
    padding: 0.25rem 1rem;
  }
  .result-details summary {
    cursor: pointer;
    min-height: 3rem;
    font-weight: 700;
    color: var(--color-ink);
    display: flex;
    align-items: center;
    gap: 0.55rem;
    list-style: none;
  }
  .result-details summary::-webkit-details-marker { display: none; }
  .result-details summary::after {
    content: "";
    margin-left: auto;
    width: 0.6rem;
    height: 0.6rem;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(45deg);
    transition: transform 140ms ease;
  }
  .result-details[open] summary::after { transform: rotate(-135deg); }
  .details-body {
    padding: 0.35rem 0 0.9rem;
    border-top: 1px solid var(--color-hairline);
    display: grid;
    gap: 0.65rem;
  }
  .signals-detail-list { padding-left: 1.25rem; display: grid; gap: 0.45rem; margin: 0; }
  .photo-domains { display: grid; gap: 0.4rem; }
  .photo-domains-list { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .photo-domain-chip {
    padding: 0.25rem 0.65rem;
    border-radius: 0.35rem;
    border: 1px solid var(--color-border);
    background: var(--color-linen);
    font-size: 0.88rem;
    font-weight: 700;
    color: var(--color-ink);
  }
  .evidence-header { font-size: 0.88rem; font-weight: 700; color: var(--color-stone); margin: 0.25rem 0 0; }
  .evidence {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin: 0;
    padding: 0.85rem 1rem;
    border-radius: 0.5rem;
    background: var(--color-bubble);
    color: var(--color-ink);
    line-height: 1.6;
  }
  .evidence :global(mark) {
    background: var(--color-high-mark);
    color: var(--color-high-ink);
    padding: 0.05rem 0.25rem;
    border-bottom: 2px solid var(--color-high);
  }
  .evidence :global(mark sup) {
    font-size: 0.72rem;
    font-weight: 800;
    margin-left: 0.15rem;
  }

  .audio-actions { display: grid; gap: 0.65rem; }
  .audio-controls-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.25rem;
  }
  .speed-control {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }
  .speed-label {
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--color-stone);
  }
  .audio-fallback-note { margin-top: 0; font-weight: 700; }

  .export-block { display: grid; gap: 0.55rem; }
  .export-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
  .export-family-hint { margin-top: 0; }
  .copy-feedback {
    font-size: 0.94rem;
    font-weight: 700;
    padding: 0.45rem 0.75rem;
    border-radius: 0.35rem;
    width: fit-content;
  }
  .copy-feedback--ok {
    background: var(--color-low-soft);
    color: var(--color-low);
    border: 1px solid var(--color-low);
  }
  .copy-feedback--error {
    background: var(--color-high-soft);
    color: var(--color-high-ink);
    border: 1px solid var(--color-high);
  }
  .result-disclaimer { margin-top: 0; }

  .second-opinion-box {
    border: 1.5px solid var(--color-hairline);
    border-radius: 0.5rem;
    background: var(--color-linen);
    padding: 1rem 1.1rem;
    display: grid;
    gap: 0.75rem;
  }
  .second-opinion-box h2 {
    font-size: 1.12rem;
    margin: 0;
  }
  .second-opinion-box .plain-copy {
    margin: 0;
  }
  .second-opinion-form {
    display: grid;
    gap: 0.7rem;
  }

  :global(html[data-theme="high-contrast"]) .result-details {
    border: 2px solid #ffffff;
    background: #000000;
  }
  :global(html[data-theme="high-contrast"]) .evidence {
    border: 2px solid #ffffff;
  }
  :global(html[data-theme="high-contrast"]) .evidence :global(mark) {
    border-bottom: 3px solid #fca5a5;
    font-weight: 700;
  }
  :global(html[data-theme="high-contrast"]) .copy-feedback--ok,
  :global(html[data-theme="high-contrast"]) .copy-feedback--error,
  :global(html[data-theme="high-contrast"]) .photo-domain-chip,
  :global(html[data-theme="high-contrast"]) .optional-question,
  :global(html[data-theme="high-contrast"]) .optional-pill,
  :global(html[data-theme="high-contrast"]) .second-opinion-box {
    background: #000000;
    border-width: 2px;
    border-color: #ffffff;
    color: #ffffff;
  }
  :global(html[data-theme="high-contrast"]) .choice-btn[aria-pressed="true"] {
    background: #facc15;
    color: #000000;
    border-color: #facc15;
  }
  :global(html[data-theme="high-contrast"]) .adjusted-guidance {
    background: #000000;
    color: #ffffff;
    border: 2px solid #facc15;
  }

  @media (max-width: 640px) {
    .audio-controls-row .btn,
    .export-actions .btn,
    .second-opinion-box .btn,
    .choice-btn,
    .back-top-btn {
      width: 100%;
    }
  }
</style>
