<script lang="ts">
  import { onDestroy } from "svelte";
  import ActionPlanStage from "./components/ActionPlanStage.svelte";
  import ExplanationStage from "./components/ExplanationStage.svelte";
  import Header from "./components/Header.svelte";
  import HomeStage from "./components/HomeStage.svelte";
  import PrintGuide from "./components/PrintGuide.svelte";
  import { createGuideExport } from "./lib/guideExport";
  import SignalsStage from "./components/SignalsStage.svelte";
  import { COPY } from "./i18n/copy";
  import { analyzeDocumentApi, explainStepApi } from "./lib/api";
  import { buildPlanFromPastedText } from "./lib/clientScamRules";
  import { isSupportedImageFile, prepareImageForUpload } from "./lib/imageResize";
  import {
    applyPreferencesToDom,
    loadPreferences,
    savePreferences,
    type FontScale,
    type UserPreferences
  } from "./lib/preferences";
  import { createSpeechController } from "./lib/speech";
  import { getPresetById, getPresets } from "./presets";
  import type {
    AppStage,
    ExplainStepResponse,
    GuidePlan,
    GuideStep,
    Language,
    SpeakRate
  } from "./types/guide";

  let prefs = $state<UserPreferences>(loadPreferences());
  let stage = $state<AppStage>("home");
  let activePlan = $state<GuidePlan | null>(null);
  let isPhotoResult = $state(false);
  let resultDate = $state<Date | null>(null);
  const exportData = $derived(activePlan && resultDate ? createGuideExport(activePlan.riskLevel, prefs.language, resultDate.toLocaleDateString(prefs.language === "es" ? "es-AR" : "en-US")) : null);
  let stepIndex = $state(0);
  let answers = $state<Record<string, string | boolean>>({});
  let openHelpOnStep = $state(false);

  let isUploading = $state(false);
  let uploadError = $state<string | null>(null);

  let isSpeaking = $state(false);
  let helpResult = $state<ExplainStepResponse | null>(null);
  let helpIsOfflineFallback = $state(false);
  let isHelpLoading = $state(false);
  let announcement = $state("");

  const speech = createSpeechController();
  const copy = $derived(COPY[prefs.language]);
  const presets = $derived(getPresets(prefs.language));

  $effect(() => {
    applyPreferencesToDom(prefs);
    savePreferences(prefs);
  });

  $effect(() => {
    if (stage === "home" || !activePlan) {
      document.title = copy.home.pageTitle;
    } else if (isPhotoResult) {
      document.title = `${prefs.language === "es" ? "Resultado de la foto" : "Photo result"} — Clara`;
    } else if (stage === "signals") {
      document.title = copy.signals.pageTitle(activePlan.title);
    } else if (stage === "explanation") {
      document.title = copy.explanation.pageTitle(activePlan.title);
    } else {
      document.title = copy.plan.pageTitle(activePlan.title);
    }
  });

  onDestroy(() => {
    speech.stop();
  });

  function focusMainHeading() {
    window.setTimeout(() => {
      document.getElementById("main-heading")?.focus();
    }, 0);
  }

  function announce(message: string) {
    announcement = "";
    window.setTimeout(() => {
      announcement = message;
    }, 30);
  }

  function stopSpeech() {
    speech.stop();
    isSpeaking = false;
  }

  async function handleToggleListen(text: string) {
    if (isSpeaking) {
      stopSpeech();
      announce(copy.speech.stoppedAnnouncement);
      return;
    }

    await speech.playText(text, prefs.language, {
      onStart: (usedFallback) => {
        isSpeaking = true;
        announce(
          usedFallback ? copy.speech.fallbackAnnouncement : copy.speech.playingAnnouncement
        );
      },
      onEnd: () => {
        isSpeaking = false;
      }
    }, prefs.speechRate);
  }

  function handleChangeSpeechRate(rate: SpeakRate) {
    if (rate === prefs.speechRate) return;
    stopSpeech();
    prefs = { ...prefs, speechRate: rate };
  }

  function handleChangeLanguage(nextLang: Language) {
    if (nextLang === prefs.language) return;
    stopSpeech();
    prefs = { ...prefs, language: nextLang };
    uploadError = null;

    if (activePlan && activePlan.sourceType === "preset") {
      const translated = getPresetById(activePlan.id, nextLang);
      if (translated) {
        activePlan = translated;
      }
    }
  }

  function handleToggleHighContrast() {
    prefs = { ...prefs, highContrast: !prefs.highContrast };
  }

  function handleDecreaseFont() {
    prefs = { ...prefs, fontScale: Math.max(0, prefs.fontScale - 1) as FontScale };
  }

  function handleIncreaseFont() {
    prefs = { ...prefs, fontScale: Math.min(2, prefs.fontScale + 1) as FontScale };
  }

  function startGuideWithPlan(plan: GuidePlan) {
    stopSpeech();
    uploadError = null;
    activePlan = plan;
    resultDate = new Date();
    isPhotoResult = false;
    stepIndex = 0;
    answers = {};
    openHelpOnStep = false;
    helpResult = null;
    helpIsOfflineFallback = false;
    stage = "signals";
    focusMainHeading();
  }

  function handleGoHome() {
    stopSpeech();
    stage = "home";
    activePlan = null;
    stepIndex = 0;
    answers = {};
    openHelpOnStep = false;
    helpResult = null;
    focusMainHeading();
  }

  async function handleSelectImageFile(file: File) {
    if (isUploading) return;
    stopSpeech();
    uploadError = null;

    if (!isSupportedImageFile(file)) {
      uploadError = copy.errors.invalidFileType;
      return;
    }

    isUploading = true;
    try {
      const prepared = await prepareImageForUpload(file);
      const plan = await analyzeDocumentApi({
        imageBase64: prepared.imageBase64,
        mimeType: prepared.mimeType,
        language: prefs.language
      });
      startGuideWithPlan(plan);
      isPhotoResult = true;
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "UNSUPPORTED_IMAGE") {
        uploadError = copy.errors.invalidFileType;
      } else if (code === "IMAGE_TOO_LARGE" || code === "CANVAS_UNAVAILABLE") {
        uploadError = copy.errors.imageResizeFailed;
      } else if (code && !code.startsWith("Failed to fetch") && !code.includes("AbortError")) {
        uploadError = code;
      } else {
        uploadError = copy.home.uploadErrorFallback;
      }
    } finally {
      isUploading = false;
    }
  }

  function handleSubmitPastedText(text: string) {
    const plan = buildPlanFromPastedText(text, prefs.language);
    startGuideWithPlan(plan);
  }

  async function handleRequestHelp(step: GuideStep, question?: string) {
    if (!activePlan) return;
    isHelpLoading = true;
    helpIsOfflineFallback = false;

    const offlineAnswer = activePlan.offlineStepHelp?.[step.id] ?? {
      explanation: step.plainExplanation,
      example:
        step.alertText ||
        (prefs.language === "es"
          ? "Si tienes dudas, consulta por el teléfono oficial de la entidad."
          : "If you have doubts, check using the organization's official phone number.")
    };

    try {
      const result = await explainStepApi({
        step,
        planTitle: activePlan.title,
        question,
        language: prefs.language
      });
      helpResult = result;
      helpIsOfflineFallback = false;
    } catch {
      helpResult = offlineAnswer;
      helpIsOfflineFallback = true;
    } finally {
      isHelpLoading = false;
    }
  }
</script>

<div class="app-shell interactive-app">
  <div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
    {announcement}
  </div>

  <Header
    {copy}
    language={prefs.language}
    highContrast={prefs.highContrast}
    fontScale={prefs.fontScale}
    speechRate={prefs.speechRate}
    onGoHome={handleGoHome}
    onChangeLanguage={handleChangeLanguage}
    onToggleHighContrast={handleToggleHighContrast}
    onDecreaseFont={handleDecreaseFont}
    onIncreaseFont={handleIncreaseFont}
    onChangeSpeechRate={handleChangeSpeechRate}
  />

  <main class="container">
    {#if stage === "home" || !activePlan}
      <HomeStage
        {copy}
        {presets}
        {isUploading}
        {uploadError}
        onSelectPreset={startGuideWithPlan}
        onSelectImageFile={handleSelectImageFile}
        onClearUploadError={() => { uploadError = null; }}
        onSubmitPastedText={handleSubmitPastedText}
      />
    {:else if stage === "signals"}
      <SignalsStage
        {copy}
        plan={activePlan}
        language={prefs.language}
        {isPhotoResult}
        {exportData}
        {isSpeaking}
        onListen={handleToggleListen}
        onAnnounce={announce}
        onBack={handleGoHome}
      />
    {:else if stage === "explanation"}
      <ExplanationStage
        {copy}
        plan={activePlan}
        {stepIndex}
        {answers}
        initialHelpOpen={openHelpOnStep}
        {isSpeaking}
        {helpResult}
        {helpIsOfflineFallback}
        {isHelpLoading}
        onAnswerChange={(fieldName, value) => {
          answers = { ...answers, [fieldName]: value };
        }}
        onListen={handleToggleListen}
        onRequestHelp={handleRequestHelp}
        onClearHelp={() => {
          helpResult = null;
          helpIsOfflineFallback = false;
        }}
        onAnnounce={announce}
        onBack={() => {
          stopSpeech();
          openHelpOnStep = false;
          if (stepIndex > 0) {
            stepIndex -= 1;
          } else {
            stage = "signals";
          }
          focusMainHeading();
        }}
        onNext={() => {
          stopSpeech();
          openHelpOnStep = false;
          if (activePlan && stepIndex < activePlan.steps.length - 1) {
            stepIndex += 1;
          } else {
            stage = "plan";
          }
          focusMainHeading();
        }}
      />
    {:else if stage === "plan"}
      <ActionPlanStage
        {copy}
        plan={activePlan}
        {answers}
        {isSpeaking}
        onListen={handleToggleListen}
        onAnnounce={announce}
        onBack={() => {
          stopSpeech();
          stepIndex = Math.max(0, activePlan ? activePlan.steps.length - 1 : 0);
          openHelpOnStep = false;
          stage = "explanation";
          focusMainHeading();
        }}
        onRestart={handleGoHome}
      />
    {/if}
  </main>

  {#if prefs.highContrast}
    <div class="hc-status-pill" aria-hidden="true">
      {copy.highContrastBadge}
    </div>
  {/if}
</div>
{#if exportData && stage === "signals"}<PrintGuide data={exportData} />{/if}
