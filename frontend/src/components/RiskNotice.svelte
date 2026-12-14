<script lang="ts">
  import type { Language, RiskLevel } from "../types/guide";

  let { level, language }: { level: RiskLevel; language: Language } = $props();

  const messages = {
    es: {
      high: ["Peligro", "Hay señales importantes de posible estafa. No actúes sin verificar."],
      medium: ["Cuidado", "Hay señales que requieren revisión. Verifica antes de actuar."],
      low: ["Sin señales claras", "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje."]
    },
    en: {
      high: ["Danger", "There are significant signs of a possible scam. Verify before acting."],
      medium: ["Caution", "Some signs need review. Verify before acting."],
      low: ["No clear warning signs", "This does not confirm authenticity. Verify through an official channel you already know, independently of the message."]
    }
  } as const;
  let message = $derived(messages[language][level]);
</script>

<div class="risk-band risk-band--{level}">
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    {#if level === "high"}
      <path d="M12 2.5 22 21H2L12 2.5Z" /><path d="M12 9v5" /><path d="M12 17.5h.01" stroke-width="3" />
    {:else if level === "medium"}
      <circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" />
    {:else}
      <circle cx="12" cy="12" r="9.5" /><path d="m7.5 12 3 3 6-6" />
    {/if}
  </svg>
  <div class="risk-band__text">
    <strong>{message[0]}</strong>
    <p>{message[1]}</p>
  </div>
</div>

<style>
  .risk-band { display: grid; grid-template-columns: 2.2rem minmax(0, 1fr); gap: .7rem; align-items: start; padding: .85rem .95rem; border-radius: .35rem; overflow-wrap: anywhere; font-family: var(--font-sans, sans-serif); }
  svg { width: 2.2rem; height: 2.2rem; }
  strong { display: block; font-size: 1rem; font-weight: 800; line-height: 1.25; }
  p { margin: .2rem 0 0; font: 700 1.15rem/1.3 var(--font-serif, serif); }
  .risk-band--high { background: #b91c1c; color: #fff; border: 3px solid #b91c1c; }
  .risk-band--medium { background: #fef3c7; color: #78350f; border: 2px solid #b45309; }
  .risk-band--low { background: var(--color-low-soft, #eef7f8); color: var(--color-low, #0e5a6d); border: 1px solid var(--color-low, #0e5a6d); }
  :global(html[data-theme="high-contrast"]) .risk-band--high { background: #000; color: #fca5a5; border: 4px double #fca5a5; }
  :global(html[data-theme="high-contrast"]) .risk-band--medium { background: #000; color: #fde68a; border: 2px solid #fde68a; }
  :global(html[data-theme="high-contrast"]) .risk-band--low { background: #000; color: var(--color-low, #7dd3fc); border: 1.5px solid var(--color-low, #7dd3fc); }
  @media (forced-colors: active) {
    .risk-band { forced-color-adjust: auto; border-color: CanvasText; }
    .risk-band--high { border-style: double; border-width: 5px; }
    .risk-band--medium { border-style: solid; border-width: 3px; }
    .risk-band--low { border-style: solid; border-width: 1px; }
  }
</style>
