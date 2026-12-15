<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import { scrollToTopAndFocusHeading } from "../lib/mainHeading";
  import Icon from "./Icon.svelte";

  interface Props {
    copy: UiCopy;
  }

  let { copy }: Props = $props();
</script>

<footer class="site-footer container">
  <div class="site-footer-inner">
    <details class="footer-help">
      <summary>
        <Icon name="help" />
        <span>{copy.footer.howToTitle}</span>
      </summary>
      <ol class="footer-steps">
        {#each copy.footer.howToSteps as step}
          <li>{step}</li>
        {/each}
      </ol>
    </details>

    <p class="footer-privacy">{copy.footer.privacySummary}</p>

    <div class="footer-meta-row">
      <p class="footer-disclaimer">{copy.footerDisclaimer}</p>
      <a href="#main-heading" class="footer-top-link" onclick={scrollToTopAndFocusHeading}>{copy.footer.backToTop}</a>
    </div>
  </div>
</footer>

<style>
  .site-footer {
    margin-top: 2.5rem;
  }

  .site-footer-inner {
    width: 100%;
    max-width: 58rem;
    margin-inline: auto;
    padding-top: 1.5rem;
    border-top: 1px solid var(--color-hairline);
    display: grid;
    gap: 1rem;
  }

  .footer-help {
    border: 1.5px solid var(--color-hairline);
    border-radius: 0.5rem;
    background: var(--color-paper);
    padding: 0.2rem 1rem;
  }

  .footer-help summary {
    cursor: pointer;
    min-height: 3rem;
    font-weight: 700;
    color: var(--color-ink);
    display: flex;
    align-items: center;
    gap: 0.55rem;
    list-style: none;
  }

  .footer-help summary::-webkit-details-marker {
    display: none;
  }

  .footer-help summary::after {
    content: "";
    margin-left: auto;
    width: 0.55rem;
    height: 0.55rem;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(45deg);
    transition: transform 140ms ease;
  }

  .footer-help[open] summary::after {
    transform: rotate(-135deg);
  }

  .footer-steps {
    margin: 0;
    padding: 0.5rem 0 0.9rem 1.35rem;
    border-top: 1px solid var(--color-hairline);
    display: grid;
    gap: 0.45rem;
    color: var(--color-body);
    line-height: 1.5;
  }

  .footer-privacy,
  .footer-disclaimer {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.5;
    color: var(--color-stone);
    text-wrap: pretty;
  }

  .footer-meta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1.25rem;
  }

  .footer-top-link {
    min-block-size: 3rem;
    display: inline-flex;
    align-items: center;
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--color-brand);
    text-decoration: underline;
    text-underline-offset: 4px;
    padding-inline: 0.25rem;
  }

  :global(html[data-theme="high-contrast"]) .site-footer-inner {
    border-top-color: #ffffff;
  }

  :global(html[data-theme="high-contrast"]) .footer-help {
    background: #000000;
    border: 2px solid #ffffff;
  }

  :global(html[data-theme="high-contrast"]) .footer-steps {
    border-top-color: #ffffff;
  }

  :global(html[data-theme="high-contrast"]) .footer-top-link {
    color: #facc15;
    text-decoration-thickness: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .footer-help summary::after {
      transition: none;
    }
  }
</style>
