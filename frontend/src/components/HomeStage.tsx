import { useRef, useState, type DragEvent, type FormEvent } from "react";
import type { UiCopy } from "../i18n/copy";
import type { GuidePlan } from "../types/guide";
import { IconBox, IconCal, IconInfo, IconMsg, IconPaste, IconPhoto } from "./Icons";
import { RiskBadge } from "./RiskBadge";

interface HomeStageProps {
  copy: UiCopy;
  presets: GuidePlan[];
  isUploading: boolean;
  uploadError: string | null;
  onSelectPreset: (preset: GuidePlan) => void;
  onSelectImageFile: (file: File) => void;
  onSubmitPastedText: (text: string) => void;
}

function PresetCardIcon({ icon }: { icon: GuidePlan["cardIcon"] }) {
  if (icon === "box") return <IconBox />;
  if (icon === "cal") return <IconCal />;
  return <IconMsg />;
}

export function HomeStage({
  copy,
  presets,
  isUploading,
  uploadError,
  onSelectPreset,
  onSelectImageFile,
  onSubmitPastedText
}: HomeStageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pasteTextareaRef = useRef<HTMLTextAreaElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [showPasteForm, setShowPasteForm] = useState(false);
  const [pastedText, setPastedText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onSelectImageFile(file);
    }
  };

  const handleTogglePaste = () => {
    setShowPasteForm((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => pasteTextareaRef.current?.focus(), 0);
      } else {
        setPasteError(null);
      }
      return next;
    });
  };

  const handlePasteSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pastedText.trim()) {
      setPasteError(copy.home.pasteEmptyError);
      pasteTextareaRef.current?.focus();
      return;
    }
    setPasteError(null);
    onSubmitPastedText(pastedText);
  };

  return (
    <>
      <div className="desk-grid">
        <aside className="margin-note" aria-label={copy.home.marginStepKicker}>
          <span className="margin-kicker">{copy.home.marginStepKicker}</span>
          {copy.home.marginStepText}
        </aside>

        <section className="sheet sheet--ruled">
          <h1 id="main-heading" tabIndex={-1}>
            {copy.home.heading}
          </h1>
          <p className="lead">{copy.home.lead}</p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                onSelectImageFile(file);
                event.target.value = "";
              }
            }}
          />

          <div className="actions-row">
            <button
              type="button"
              className="btn btn-primary"
              aria-disabled={isUploading}
              onClick={() => {
                if (!isUploading) handleOpenFilePicker();
              }}
            >
              <IconPhoto />
              <span>{copy.home.choosePhoto}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              aria-expanded={showPasteForm}
              aria-controls="paste-text-form"
              onClick={handleTogglePaste}
            >
              <IconPaste />
              <span>{copy.home.pasteText}</span>
            </button>
          </div>

          <p className="hint-copy">{copy.home.uploadHint}</p>

          <div
            className={`dropzone${isDragging ? " is-dragging" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <p className="hint-copy" style={{ marginTop: 0 }}>
              {copy.home.dropzoneHint}
            </p>
            {isUploading ? (
              <div role="status" aria-live="polite">
                <p className="plain-copy">{copy.home.analyzingPhoto}</p>
                <progress className="upload-progress" aria-label={copy.home.analyzingPhoto} />
              </div>
            ) : null}
          </div>

          {uploadError ? (
            <div className="status-banner status-banner--error" role="alert">
              <p>{uploadError}</p>
            </div>
          ) : null}

          {showPasteForm ? (
            <form
              id="paste-text-form"
              className="paste-form"
              onSubmit={handlePasteSubmit}
              noValidate
            >
              <label htmlFor="pasted-message-input" className="field-label">
                {copy.home.pasteLabel}
              </label>
              <span id="pasted-message-hint" className="field-hint">
                {copy.home.pasteHint}
              </span>
              <textarea
                ref={pasteTextareaRef}
                id="pasted-message-input"
                className="field-control"
                value={pastedText}
                placeholder={copy.home.pastePlaceholder}
                aria-invalid={pasteError ? "true" : "false"}
                aria-describedby={
                  pasteError
                    ? "pasted-message-hint pasted-message-error"
                    : "pasted-message-hint"
                }
                onChange={(event) => {
                  setPastedText(event.target.value);
                  if (pasteError && event.target.value.trim()) {
                    setPasteError(null);
                  }
                }}
              />
              {pasteError ? (
                <p id="pasted-message-error" className="field-error">
                  <IconInfo />
                  <span>{pasteError}</span>
                </p>
              ) : null}

              <div className="actions-row">
                <button type="submit" className="btn btn-primary">
                  <IconPaste />
                  <span>{copy.home.pasteSubmit}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-subtle"
                  onClick={() => {
                    setShowPasteForm(false);
                    setPasteError(null);
                  }}
                >
                  {copy.home.pasteCancel}
                </button>
              </div>
            </form>
          ) : null}

          <div className="notice-box">
            <IconInfo />
            <p>
              <strong>{copy.home.noticeStrong}</strong> {copy.home.noticeBody}
            </p>
          </div>
        </section>

        <aside className="margin-note" aria-label={copy.home.marginListenKicker}>
          <span className="margin-kicker">{copy.home.marginListenKicker}</span>
          {copy.home.marginListenText}
        </aside>
      </div>

      <section className="samples-section">
        <h2 id="samples-heading" className="samples-heading">
          {copy.home.samplesHeading}
          <small>{copy.home.samplesSubheading}</small>
        </h2>

        <div className="samples-grid">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="practice-card"
              onClick={() => onSelectPreset(preset)}
            >
              <div className="practice-card-top">
                <RiskBadge riskLevel={preset.riskLevel} copy={copy} variant="label" />
                <span className={`practice-pill practice-pill--${preset.riskLevel}`}>
                  <PresetCardIcon icon={preset.cardIcon} />
                </span>
              </div>
              <h3>{preset.title}</h3>
              <p>{preset.cardSummary ?? preset.summary}</p>
              <span className="practice-card-cta">{copy.home.openSampleCta}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
