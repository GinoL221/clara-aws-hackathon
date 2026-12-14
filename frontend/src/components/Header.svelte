<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import { followMainHeading } from "../lib/mainHeading";
  import type { FontScale } from "../lib/preferences";
  import type { Language } from "../types/guide";
  import ClaraSymbol from "./ClaraSymbol.svelte";
  import Icon from "./Icon.svelte";

  interface Props {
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

  let {
    copy,
    language,
    highContrast,
    fontScale,
    onGoHome,
    onChangeLanguage,
    onToggleHighContrast,
    onDecreaseFont,
    onIncreaseFont
  }: Props = $props();

  const canDecrease = $derived(fontScale > 0);
  const canIncrease = $derived(fontScale < 2);
</script>

<header class="site-header container">
  <a href="#main-heading" class="skip-link visually-hidden" onclick={followMainHeading}>
    {copy.skipToContent}
  </a>

  <button
    type="button"
    class="brand-btn"
    onclick={onGoHome}
    aria-label={copy.brandHomeAria}
  >
    <ClaraSymbol />
    <span class="brand-name">Clara</span>
    <span class="brand-tagline">{copy.brandTagline}</span>
  </button>

  <div class="toolbar" role="group" aria-label={copy.toolbarLabel}>
    <div class="lang-group" role="group" aria-label={copy.languageLabel}>
      <button
        type="button"
        class="lang-btn"
        aria-pressed={language === "es"}
        onclick={() => onChangeLanguage("es")}
      >
        ES<span class="visually-hidden"> · Español</span>
      </button>
      <button
        type="button"
        class="lang-btn"
        aria-pressed={language === "en"}
        onclick={() => onChangeLanguage("en")}
      >
        EN<span class="visually-hidden"> · English</span>
      </button>
    </div>

    <button
      type="button"
      class="tool-btn"
      aria-pressed={highContrast}
      onclick={onToggleHighContrast}
    >
      <Icon name="contrast" />
      <span>{copy.highContrastLabel}</span>
    </button>

    <button
      type="button"
      class="tool-btn"
      aria-disabled={!canDecrease}
      onclick={() => {
        if (canDecrease) onDecreaseFont();
      }}
    >
      <span aria-hidden="true">A−</span>
      <span class="visually-hidden">A− · {copy.decreaseFontLabel}</span>
    </button>

    <button
      type="button"
      class="tool-btn"
      aria-disabled={!canIncrease}
      onclick={() => {
        if (canIncrease) onIncreaseFont();
      }}
    >
      <span aria-hidden="true">A+</span>
      <span class="visually-hidden">A+ · {copy.increaseFontLabel}</span>
    </button>
  </div>
</header>
