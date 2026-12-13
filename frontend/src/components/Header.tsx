import type { UiCopy } from "../i18n/copy";
import type { FontScale } from "../lib/preferences";
import type { Language } from "../types/guide";
import { ClaraSymbol, IconContrast } from "./Icons";

interface HeaderProps {
  copy: UiCopy;
  language: Language;
  highContrast: boolean;
  fontScale: FontScale;
  onGoHome: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleHighContrast: () => void;
  onDecreaseFont: () => void;
  onIncreaseFont: () => void;
}

export function Header({
  copy,
  language,
  highContrast,
  fontScale,
  onGoHome,
  onChangeLanguage,
  onToggleHighContrast,
  onDecreaseFont,
  onIncreaseFont
}: HeaderProps) {
  const canDecrease = fontScale > 0;
  const canIncrease = fontScale < 2;

  return (
    <header className="site-header container">
      <a href="#main-heading" className="skip-link visually-hidden">
        {copy.skipToContent}
      </a>

      <button
        type="button"
        className="brand-btn"
        onClick={onGoHome}
        aria-label={copy.brandHomeAria}
      >
        <ClaraSymbol />
        <span className="brand-name">Clara</span>
        <span className="brand-tagline">{copy.brandTagline}</span>
      </button>

      <div className="toolbar" role="group" aria-label={copy.toolbarLabel}>
        <div className="lang-group" role="group" aria-label={copy.languageLabel}>
          <button
            type="button"
            className="lang-btn"
            aria-pressed={language === "es"}
            onClick={() => onChangeLanguage("es")}
          >
            ES<span className="visually-hidden"> · Español</span>
          </button>
          <button
            type="button"
            className="lang-btn"
            aria-pressed={language === "en"}
            onClick={() => onChangeLanguage("en")}
          >
            EN<span className="visually-hidden"> · English</span>
          </button>
        </div>

        <button
          type="button"
          className="tool-btn"
          aria-pressed={highContrast}
          onClick={onToggleHighContrast}
        >
          <IconContrast />
          <span>{copy.highContrastLabel}</span>
        </button>

        <button
          type="button"
          className="tool-btn"
          aria-disabled={!canDecrease}
          onClick={() => {
            if (canDecrease) onDecreaseFont();
          }}
        >
          <span aria-hidden="true">A−</span>
          <span className="visually-hidden">A− · {copy.decreaseFontLabel}</span>
        </button>

        <button
          type="button"
          className="tool-btn"
          aria-disabled={!canIncrease}
          onClick={() => {
            if (canIncrease) onIncreaseFont();
          }}
        >
          <span aria-hidden="true">A+</span>
          <span className="visually-hidden">A+ · {copy.increaseFontLabel}</span>
        </button>
      </div>
    </header>
  );
}
