<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import type { GuidePlan } from "../types/guide";
  import Icon, { type IconName } from "./Icon.svelte";
  import RiskBadge from "./RiskBadge.svelte";

  interface Props {
    copy: UiCopy;
    presets: GuidePlan[];
    isUploading: boolean;
    uploadError: string | null;
    onSelectPreset: (preset: GuidePlan) => void;
    onSelectImageFile: (file: File) => void;
    onSubmitPastedText: (text: string) => void;
  }

  let {
    copy,
    presets,
    isUploading,
    uploadError,
    onSelectPreset,
    onSelectImageFile,
    onSubmitPastedText
  }: Props = $props();

  let fileInputEl: HTMLInputElement | undefined = $state();
  let pasteTextareaEl: HTMLTextAreaElement | undefined = $state();

  let isDragging = $state(false);
  let showPasteForm = $state(false);
  let pastedText = $state("");
  let pasteError = $state<string | null>(null);

  function cardIconName(icon: GuidePlan["cardIcon"]): IconName {
    if (icon === "box") return "box";
    if (icon === "cal") return "cal";
    return "msg";
  }

  function handleOpenFilePicker() {
    fileInputEl?.click();
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDragging = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      onSelectImageFile(file);
    }
  }

  function handleTogglePaste() {
    showPasteForm = !showPasteForm;
    if (showPasteForm) {
      window.setTimeout(() => pasteTextareaEl?.focus(), 0);
    } else {
      pasteError = null;
    }
  }

  function handlePasteSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!pastedText.trim()) {
      pasteError = copy.home.pasteEmptyError;
      pasteTextareaEl?.focus();
      return;
    }
    pasteError = null;
    onSubmitPastedText(pastedText);
  }
</script>

<div class="desk-grid">
  <aside class="margin-note" aria-label={copy.home.marginStepKicker}>
    <span class="margin-kicker">{copy.home.marginStepKicker}</span>
    {copy.home.marginStepText}
  </aside>

  <section class="sheet sheet--ruled">
    <h1 id="main-heading" tabindex="-1">
      {copy.home.heading}
    </h1>
    <p class="lead">{copy.home.lead}</p>

    <input
      bind:this={fileInputEl}
      type="file"
      accept="image/jpeg,image/png"
      hidden
      onchange={(event) => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        if (file) {
          onSelectImageFile(file);
          input.value = "";
        }
      }}
    />

    <div class="actions-row">
      <button
        type="button"
        class="btn btn-primary"
        aria-disabled={isUploading}
        onclick={() => {
          if (!isUploading) handleOpenFilePicker();
        }}
      >
        <Icon name="photo" />
        <span>{copy.home.choosePhoto}</span>
      </button>

      <button
        type="button"
        class="btn btn-secondary"
        aria-expanded={showPasteForm}
        aria-controls="paste-text-form"
        onclick={handleTogglePaste}
      >
        <Icon name="paste" />
        <span>{copy.home.pasteText}</span>
      </button>
    </div>

    <p class="hint-copy">{copy.home.uploadHint}</p>

    <div
      class={`dropzone${isDragging ? " is-dragging" : ""}`}
      role="region"
      aria-label={copy.home.dropzoneHint}
      ondragover={(event) => {
        event.preventDefault();
        isDragging = true;
      }}
      ondragleave={() => {
        isDragging = false;
      }}
      ondrop={handleDrop}
    >
      <p class="hint-copy" style="margin-top: 0">
        {copy.home.dropzoneHint}
      </p>
      {#if isUploading}
        <div role="status" aria-live="polite">
          <p class="plain-copy">{copy.home.analyzingPhoto}</p>
          <progress class="upload-progress" aria-label={copy.home.analyzingPhoto}></progress>
        </div>
      {/if}
    </div>

    {#if uploadError}
      <div class="status-banner status-banner--error" role="alert">
        <p>{uploadError}</p>
      </div>
    {/if}

    {#if showPasteForm}
      <form
        id="paste-text-form"
        class="paste-form"
        onsubmit={handlePasteSubmit}
        novalidate
      >
        <label for="pasted-message-input" class="field-label">
          {copy.home.pasteLabel}
        </label>
        <span id="pasted-message-hint" class="field-hint">
          {copy.home.pasteHint}
        </span>
        <textarea
          bind:this={pasteTextareaEl}
          id="pasted-message-input"
          class="field-control"
          value={pastedText}
          placeholder={copy.home.pastePlaceholder}
          aria-invalid={pasteError ? "true" : "false"}
          aria-describedby={
            pasteError ? "pasted-message-hint pasted-message-error" : "pasted-message-hint"
          }
          oninput={(event) => {
            pastedText = event.currentTarget.value;
            if (pasteError && pastedText.trim()) {
              pasteError = null;
            }
          }}
        ></textarea>
        {#if pasteError}
          <p id="pasted-message-error" class="field-error">
            <Icon name="info" />
            <span>{pasteError}</span>
          </p>
        {/if}

        <div class="actions-row">
          <button type="submit" class="btn btn-primary">
            <Icon name="paste" />
            <span>{copy.home.pasteSubmit}</span>
          </button>
          <button
            type="button"
            class="btn btn-subtle"
            onclick={() => {
              showPasteForm = false;
              pasteError = null;
            }}
          >
            {copy.home.pasteCancel}
          </button>
        </div>
      </form>
    {/if}

    <div class="notice-box">
      <Icon name="info" />
      <p>
        <strong>{copy.home.noticeStrong}</strong>
        {copy.home.noticeBody}
      </p>
    </div>
  </section>

  <aside class="margin-note" aria-label={copy.home.marginListenKicker}>
    <span class="margin-kicker">{copy.home.marginListenKicker}</span>
    {copy.home.marginListenText}
  </aside>
</div>

<section class="samples-section">
  <h2 id="samples-heading" class="samples-heading">
    {copy.home.samplesHeading}
    <small>{copy.home.samplesSubheading}</small>
  </h2>

  <div class="samples-grid">
    {#each presets as preset (preset.id)}
      <button
        type="button"
        class="practice-card"
        onclick={() => onSelectPreset(preset)}
      >
        <div class="practice-card-top">
          <RiskBadge riskLevel={preset.riskLevel} {copy} variant="label" />
          <span class={`practice-pill practice-pill--${preset.riskLevel}`}>
            <Icon name={cardIconName(preset.cardIcon)} />
          </span>
        </div>
        <h3>{preset.title}</h3>
        <p>{preset.cardSummary ?? preset.summary}</p>
        <span class="practice-card-cta">{copy.home.openSampleCta}</span>
      </button>
    {/each}
  </div>
</section>
