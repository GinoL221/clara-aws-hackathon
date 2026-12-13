import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActionPlanStage } from "./components/ActionPlanStage";
import { ExplanationStage } from "./components/ExplanationStage";
import { Header } from "./components/Header";
import { HomeStage } from "./components/HomeStage";
import { ProgressBar } from "./components/ProgressBar";
import { SignalsStage } from "./components/SignalsStage";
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
  Language
} from "./types/guide";

export function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [stage, setStage] = useState<AppStage>("home");
  const [activePlan, setActivePlan] = useState<GuidePlan | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
  const [openHelpOnStep, setOpenHelpOnStep] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [helpResult, setHelpResult] = useState<ExplainStepResponse | null>(null);
  const [helpIsOfflineFallback, setHelpIsOfflineFallback] = useState(false);
  const [isHelpLoading, setIsHelpLoading] = useState(false);

  const [announcement, setAnnouncement] = useState("");
  const speechRef = useRef<ReturnType<typeof createSpeechController> | null>(null);
  if (!speechRef.current) {
    speechRef.current = createSpeechController();
  }

  const copy = COPY[prefs.language];
  const presets = useMemo(() => getPresets(prefs.language), [prefs.language]);

  useEffect(() => {
    applyPreferencesToDom(prefs);
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    return () => {
      speechRef.current?.stop();
    };
  }, []);

  // Update document title on stage or language change (WCAG 2.4.2)
  useEffect(() => {
    if (stage === "home" || !activePlan) {
      document.title = copy.home.pageTitle;
    } else if (stage === "signals") {
      document.title = copy.signals.pageTitle(activePlan.title);
    } else if (stage === "explanation") {
      document.title = copy.explanation.pageTitle(activePlan.title);
    } else {
      document.title = copy.plan.pageTitle(activePlan.title);
    }
  }, [stage, activePlan, copy]);

  const focusMainHeading = useCallback(() => {
    window.setTimeout(() => {
      const heading = document.getElementById("main-heading");
      heading?.focus();
    }, 0);
  }, []);

  const announce = useCallback((message: string) => {
    setAnnouncement("");
    window.setTimeout(() => setAnnouncement(message), 30);
  }, []);

  const stopSpeech = useCallback(() => {
    speechRef.current?.stop();
    setIsSpeaking(false);
  }, []);

  const handleToggleListen = useCallback(
    async (text: string) => {
      if (isSpeaking) {
        stopSpeech();
        announce(copy.speech.stoppedAnnouncement);
        return;
      }

      await speechRef.current?.playText(text, prefs.language, {
        onStart: (usedFallback) => {
          setIsSpeaking(true);
          announce(
            usedFallback ? copy.speech.fallbackAnnouncement : copy.speech.playingAnnouncement
          );
        },
        onEnd: () => {
          setIsSpeaking(false);
        }
      });
    },
    [isSpeaking, stopSpeech, announce, copy.speech, prefs.language]
  );

  const handleChangeLanguage = (nextLang: Language) => {
    if (nextLang === prefs.language) return;
    stopSpeech();
    setPrefs((prev) => ({ ...prev, language: nextLang }));
    setUploadError(null);

    if (activePlan && activePlan.sourceType === "preset") {
      const translated = getPresetById(activePlan.id, nextLang);
      if (translated) {
        setActivePlan(translated);
      }
    }
  };

  const handleToggleHighContrast = () => {
    setPrefs((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  };

  const handleDecreaseFont = () => {
    setPrefs((prev) => ({
      ...prev,
      fontScale: (Math.max(0, prev.fontScale - 1) as FontScale)
    }));
  };

  const handleIncreaseFont = () => {
    setPrefs((prev) => ({
      ...prev,
      fontScale: (Math.min(2, prev.fontScale + 1) as FontScale)
    }));
  };

  const startGuideWithPlan = (plan: GuidePlan) => {
    stopSpeech();
    setUploadError(null);
    setActivePlan(plan);
    setStepIndex(0);
    setAnswers({});
    setOpenHelpOnStep(false);
    setHelpResult(null);
    setHelpIsOfflineFallback(false);
    setStage("signals");
    focusMainHeading();
  };

  const handleGoHome = () => {
    stopSpeech();
    setStage("home");
    setActivePlan(null);
    setStepIndex(0);
    setAnswers({});
    setOpenHelpOnStep(false);
    setHelpResult(null);
    focusMainHeading();
  };

  const handleSelectImageFile = async (file: File) => {
    stopSpeech();
    setUploadError(null);

    if (!isSupportedImageFile(file)) {
      setUploadError(copy.errors.invalidFileType);
      return;
    }

    setIsUploading(true);
    try {
      const prepared = await prepareImageForUpload(file);
      const plan = await analyzeDocumentApi({
        imageBase64: prepared.imageBase64,
        mimeType: prepared.mimeType,
        language: prefs.language
      });
      startGuideWithPlan(plan);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "UNSUPPORTED_IMAGE") {
        setUploadError(copy.errors.invalidFileType);
      } else if (code === "IMAGE_TOO_LARGE" || code === "CANVAS_UNAVAILABLE") {
        setUploadError(copy.errors.imageResizeFailed);
      } else if (code && !code.startsWith("Failed to fetch") && !code.includes("AbortError")) {
        setUploadError(code);
      } else {
        setUploadError(copy.home.uploadErrorFallback);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitPastedText = (text: string) => {
    const plan = buildPlanFromPastedText(text, prefs.language);
    startGuideWithPlan(plan);
  };

  const handleRequestHelp = async (step: GuideStep, question?: string) => {
    if (!activePlan) return;
    setIsHelpLoading(true);
    setHelpIsOfflineFallback(false);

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
      setHelpResult(result);
      setHelpIsOfflineFallback(false);
    } catch {
      setHelpResult(offlineAnswer);
      setHelpIsOfflineFallback(true);
    } finally {
      setIsHelpLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <Header
        copy={copy}
        language={prefs.language}
        highContrast={prefs.highContrast}
        fontScale={prefs.fontScale}
        onGoHome={handleGoHome}
        onChangeLanguage={handleChangeLanguage}
        onToggleHighContrast={handleToggleHighContrast}
        onDecreaseFont={handleDecreaseFont}
        onIncreaseFont={handleIncreaseFont}
      />

      <main className="container">
        <ProgressBar copy={copy} stage={stage} />

        {stage === "home" || !activePlan ? (
          <HomeStage
            copy={copy}
            presets={presets}
            isUploading={isUploading}
            uploadError={uploadError}
            onSelectPreset={startGuideWithPlan}
            onSelectImageFile={handleSelectImageFile}
            onSubmitPastedText={handleSubmitPastedText}
          />
        ) : null}

        {stage === "signals" && activePlan ? (
          <SignalsStage
            copy={copy}
            plan={activePlan}
            isSpeaking={isSpeaking}
            onListen={handleToggleListen}
            onBack={handleGoHome}
            onGoToExplanation={(openHelp) => {
              stopSpeech();
              setOpenHelpOnStep(openHelp);
              setStepIndex(0);
              setStage("explanation");
              focusMainHeading();
            }}
          />
        ) : null}

        {stage === "explanation" && activePlan ? (
          <ExplanationStage
            copy={copy}
            plan={activePlan}
            stepIndex={stepIndex}
            answers={answers}
            initialHelpOpen={openHelpOnStep}
            isSpeaking={isSpeaking}
            helpResult={helpResult}
            helpIsOfflineFallback={helpIsOfflineFallback}
            isHelpLoading={isHelpLoading}
            onAnswerChange={(fieldName, value) => {
              setAnswers((prev) => ({ ...prev, [fieldName]: value }));
            }}
            onListen={handleToggleListen}
            onRequestHelp={handleRequestHelp}
            onClearHelp={() => {
              setHelpResult(null);
              setHelpIsOfflineFallback(false);
            }}
            onAnnounce={announce}
            onBack={() => {
              stopSpeech();
              setOpenHelpOnStep(false);
              if (stepIndex > 0) {
                setStepIndex((prev) => prev - 1);
              } else {
                setStage("signals");
              }
              focusMainHeading();
            }}
            onNext={() => {
              stopSpeech();
              setOpenHelpOnStep(false);
              if (stepIndex < activePlan.steps.length - 1) {
                setStepIndex((prev) => prev + 1);
              } else {
                setStage("plan");
              }
              focusMainHeading();
            }}
          />
        ) : null}

        {stage === "plan" && activePlan ? (
          <ActionPlanStage
            copy={copy}
            plan={activePlan}
            answers={answers}
            isSpeaking={isSpeaking}
            onListen={handleToggleListen}
            onAnnounce={announce}
            onBack={() => {
              stopSpeech();
              setStepIndex(Math.max(0, activePlan.steps.length - 1));
              setOpenHelpOnStep(false);
              setStage("explanation");
              focusMainHeading();
            }}
            onRestart={handleGoHome}
          />
        ) : null}
      </main>

      {prefs.highContrast ? (
        <div className="hc-status-pill" aria-hidden="true">
          {copy.highContrastBadge}
        </div>
      ) : null}
    </div>
  );
}

export default App;
