<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import type { GuidePlan, Language, SampleHighlight } from "../types/guide";
  import { createGuideExport, formatGuideExport, type GuideExport } from "../lib/guideExport";
  import RiskNotice from "./RiskNotice.svelte";
  import RecoveryNotice from "./RecoveryNotice.svelte";

  let { copy, plan, language, isPhotoResult, exportData, isSpeaking, onListen, onAnnounce, onBack }: {
    copy: UiCopy;
    plan: GuidePlan;
    language: Language;
    isPhotoResult: boolean;
    exportData: GuideExport | null;
    isSpeaking: boolean;
    onListen: (text: string) => void;
    onAnnounce: (message: string) => void;
    onBack: () => void;
  } = $props();

  const guidance = $derived(createGuideExport(plan.riskLevel, language, ""));
  const speechText = $derived([
    guidance.risk, guidance.reason, guidance.avoid.heading, ...guidance.avoid.items,
    ...(guidance.recovery ? [guidance.recovery.heading, ...guidance.recovery.items] : []),
    guidance.steps.heading, ...guidance.steps.items
  ].join(". "));
  const photoTitle = $derived(language === "es" ? "Resultado de la foto" : "Photo result");
  const title = $derived(isPhotoResult ? photoTitle : plan.title);

  async function copyGuide() {
    if (!exportData) return;
    try {
      await navigator.clipboard.writeText(formatGuideExport(exportData));
      onAnnounce(copy.plan.copiedAnnouncement);
    } catch {
      onAnnounce(copy.plan.copyFailedAnnouncement);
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

<section class="sheet result">
  <h1 id="main-heading" tabindex="-1">{title}</h1>
  <RiskNotice level={plan.riskLevel} {language} />
  {#if plan.riskLevel !== "low"}
    <RecoveryNotice {language} />
  {/if}
  <section aria-labelledby="result-actions">
    <h2 id="result-actions">{guidance.steps.heading}</h2>
    <ol>
      {#each guidance.steps.items as action}<li>{action}</li>{/each}
    </ol>
    <h3>{guidance.avoid.heading}</h3>
    <ul>{#each guidance.avoid.items as item}<li>{item}</li>{/each}</ul>
  </section>
  {#if !isPhotoResult && (plan.sampleMessage || plan.signalDetails?.length)}
    <details>
      <summary>{language === "es" ? "Ver señales y mensaje" : "See signals and message"}</summary>
      {#if plan.signalDetails?.length}
        <ol>{#each plan.signalDetails as signal}<li><strong>{signal.title}</strong> {signal.detail}</li>{/each}</ol>
      {/if}
      {#if plan.sampleMessage}
        <p>{plan.sourceType === "preset" ? copy.signals.sampleMessageHeader : copy.signals.pastedMessageHeader}</p>
        <p class="evidence">{#each messageSegments as segment}{#if segment.signalIndex !== undefined}<mark>{segment.text}<sup>{segment.signalIndex}</sup></mark>{:else}{segment.text}{/if}{/each}</p>
        <p>{plan.sampleMessage.sender}</p>
      {/if}
    </details>
  {/if}
  <details>
    <summary>{language === "es" ? "No entiendo esto" : "I don't understand this"}</summary>
    <p>{language === "es" ? "Para verificar, busca el teléfono en tu tarjeta o factura, o entra al sitio oficial que ya conoces. No uses el enlace del mensaje." : "To verify, look for the phone number on your card or bill, or visit the official website you already know. Do not use the link in the message."}</p>
  </details>
  <div class="audio-actions">
    <button type="button" class="btn btn-secondary" aria-pressed={isSpeaking} onclick={() => onListen(speechText)}>
      {#if isSpeaking}{language === "es" ? "Detener audio" : "Stop audio"}{:else}{language === "es" ? "Escuchar la guía" : "Listen to the guide"}{/if}
    </button>
    <p>{language === "es" ? "Para generar la voz, se envía a Amazon Polly solo esta orientación general; no se envía tu mensaje. Si no está disponible, se usa la voz del navegador cuando sea posible." : "To generate speech, only this general guidance is sent to Amazon Polly; your message is not sent. If unavailable, your browser's voice is used when possible."}</p>
  </div>
  <div class="export-actions">
    <button type="button" class="btn btn-secondary" onclick={() => window.print()}>{language === "es" ? "Guardar esta guía (PDF)" : "Save this guide (PDF)"}</button>
    <button type="button" class="btn btn-secondary" onclick={copyGuide}>{language === "es" ? "Copiar pasos" : "Copy steps"}</button>
  </div>
  <p>{language === "es" ? "Clara te ayuda a detectar señales. Confirma por un canal oficial antes de actuar." : copy.footerDisclaimer}</p>
  <button type="button" class="btn btn-secondary" onclick={onBack}>{copy.plan.restartButton}</button>
</section>

<style>
  .result { display: grid; gap: 1.5rem; }
  .export-actions { display: flex; flex-wrap: wrap; gap: .75rem; }
  .audio-actions { display: grid; gap: .5rem; justify-items: start; }
  .result h1, .result h2, .result h3 { margin: 0 0 .5rem; }
  .result p { margin: 0; }
  li + li { margin-top: .6rem; }
  summary { cursor: pointer; min-height: 3rem; font-weight: 700; }
  .evidence { white-space: pre-wrap; overflow-wrap: anywhere; margin: .75rem 0; }
</style>
