<script lang="ts">
  import { onDestroy } from "svelte";
  import Footer from "./components/Footer.svelte";
  import Header from "./components/Header.svelte";
  import HomeStage from "./components/HomeStage.svelte";
  import PrintGuide from "./components/PrintGuide.svelte";
  import { createGuideExport } from "./lib/guideExport";
  import SignalsStage from "./components/SignalsStage.svelte";
  import { COPY } from "./i18n/copy";
  import { analyzeDocumentApi, analyzeTextApi } from "./lib/api";
  import { buildPlanFromPastedText } from "./lib/clientScamRules";
  import { applyAiSecondOpinion } from "./lib/secondOpinion";
  import { pastedTextExcess } from "./lib/pastedText";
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
    GuidePlan,
    Language,
    SpeakRate,
    TextSecondOpinionResponse
  } from "./types/guide";

  let prefs = $state<UserPreferences>(loadPreferences());
  let stage = $state<AppStage>("home");
  let activePlan = $state<GuidePlan | null>(null);
  let isPhotoResult = $state(false);
  let pastedRawText = $state<string | null>(null);
  let resultDate = $state<Date | null>(null);
  const exportData = $derived(
    activePlan && resultDate
      ? createGuideExport(
          activePlan.riskLevel,
          prefs.language,
          resultDate.toLocaleDateString(prefs.language === "es" ? "es-AR" : "en-US"),
          {
            source: isPhotoResult
              ? "upload"
              : activePlan.sourceType === "preset"
                ? "preset"
                : "paste",
            presetId: !isPhotoResult && activePlan.sourceType === "preset" ? activePlan.id : undefined,
            criticalRequest: !isPhotoResult && activePlan.sourceType !== "preset" ? activePlan.criticalRequest : undefined,
            evidence: { signalCodes: (isPhotoResult ? activePlan.photoEvidence : activePlan.detectedEvidence)?.signalCodes ?? [] }
          }
        )
      : null
  );

  let isUploading = $state(false);
  let uploadError = $state<string | null>(null);
  let secondOpinionResult = $state<TextSecondOpinionResponse | null>(null);
  let isSecondOpinionLoading = $state(false);
  let secondOpinionError = $state<string | null>(null);

  let isSpeaking = $state(false);
  let isSpeechLoading = $state(false);
  let isSpeechFallback = $state(false);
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
      document.title = `${copy.result.photoTitle} — Clara`;
    } else {
      document.title = copy.signals.pageTitle(activePlan.title);
    }
  });

  const handlePopState = () => {
    if (stage !== "home") {
      resetToHome();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("popstate", handlePopState);
  }

  onDestroy(() => {
    speech.stop();
    if (typeof window !== "undefined") {
      window.removeEventListener("popstate", handlePopState);
    }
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
    isSpeechLoading = false;
    isSpeechFallback = false;
  }

  async function handleToggleListen(text: string) {
    if (isSpeaking) {
      stopSpeech();
      announce(copy.speech.stoppedAnnouncement);
      return;
    }

    if (isSpeechLoading) return;
    isSpeechLoading = true;
    try {
      await speech.playText(text, prefs.language, {
        onStart: (usedFallback) => {
          isSpeechLoading = false;
          isSpeaking = true;
          isSpeechFallback = usedFallback;
          announce(
            usedFallback ? copy.speech.fallbackAnnouncement : copy.speech.playingAnnouncement
          );
        },
        onEnd: () => {
          isSpeechLoading = false;
          isSpeaking = false;
          isSpeechFallback = false;
        }
      }, prefs.speechRate);
    } finally {
      isSpeechLoading = false;
    }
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
    } else if (activePlan && !isPhotoResult && pastedRawText !== null) {
      const localPlan = buildPlanFromPastedText(pastedRawText, nextLang);
      activePlan = secondOpinionResult
        ? applyAiSecondOpinion(localPlan, secondOpinionResult, nextLang)
        : localPlan;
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

  function startGuideWithPlan(plan: GuidePlan, rawPastedText: string | null = null) {
    const wasHome = stage === "home";
    stopSpeech();
    uploadError = null;
    activePlan = plan;
    resultDate = new Date();
    isPhotoResult = false;
    pastedRawText = rawPastedText;
    secondOpinionResult = null;
    isSecondOpinionLoading = false;
    secondOpinionError = null;
    stage = "signals";
    if (wasHome && typeof window !== "undefined") {
      try {
        window.history.pushState({ claraStage: "signals" }, "");
      } catch {
        // Ignore history restrictions in constrained environments
      }
    }
    focusMainHeading();
  }

  function resetToHome() {
    stopSpeech();
    stage = "home";
    activePlan = null;
    isPhotoResult = false;
    pastedRawText = null;
    secondOpinionResult = null;
    isSecondOpinionLoading = false;
    secondOpinionError = null;
    focusMainHeading();
  }

  function handleGoHome() {
    const hadSignalHistory =
      stage !== "home" &&
      typeof window !== "undefined" &&
      window.history.state?.claraStage === "signals";
    resetToHome();
    if (hadSignalHistory) {
      try {
        window.history.back();
      } catch {
        // Ignore history restrictions in constrained environments
      }
    }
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
    if (!text.trim() || pastedTextExcess(text) > 0) return;
    const plan = buildPlanFromPastedText(text, prefs.language);
    startGuideWithPlan(plan, text);
  }

  async function handleRequestSecondOpinion(redactedText: string) {
    if (!activePlan || isPhotoResult || isSecondOpinionLoading) return;
    const trimmed = redactedText.trim();
    if (!trimmed || pastedTextExcess(trimmed) > 0) return;
    isSecondOpinionLoading = true;
    secondOpinionError = null;
    try {
      const response = await analyzeTextApi({ text: trimmed, language: prefs.language });
      secondOpinionResult = response;
      const localBase =
        pastedRawText !== null ? buildPlanFromPastedText(pastedRawText, prefs.language) : activePlan;
      activePlan = applyAiSecondOpinion(localBase, response, prefs.language);
      announce(copy.result.secondOpinion.appliedNotice);
    } catch {
      secondOpinionError = copy.result.secondOpinion.errorNotice;
      announce(copy.result.secondOpinion.errorNotice);
    } finally {
      isSecondOpinionLoading = false;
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
    onGoHome={handleGoHome}
    onChangeLanguage={handleChangeLanguage}
    onToggleHighContrast={handleToggleHighContrast}
    onDecreaseFont={handleDecreaseFont}
    onIncreaseFont={handleIncreaseFont}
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
    {:else}
      <SignalsStage
        {copy}
        plan={activePlan}
        language={prefs.language}
        {isPhotoResult}
        {exportData}
        {isSpeaking}
        {isSpeechLoading}
        {isSpeechFallback}
        speechRate={prefs.speechRate}
        onChangeSpeechRate={handleChangeSpeechRate}
        onListen={handleToggleListen}
        onAnnounce={announce}
        onBack={handleGoHome}
        canRequestSecondOpinion={!isPhotoResult && activePlan.sourceType !== "preset" && pastedRawText !== null}
        {pastedRawText}
        hasSecondOpinion={secondOpinionResult !== null}
        {isSecondOpinionLoading}
        {secondOpinionError}
        onRequestSecondOpinion={handleRequestSecondOpinion}
        onClearSecondOpinionError={() => { secondOpinionError = null; }}
      />
    {/if}
  </main>

  <Footer {copy} />
</div>
{#if exportData && stage === "signals"}<PrintGuide data={exportData} />{/if}
