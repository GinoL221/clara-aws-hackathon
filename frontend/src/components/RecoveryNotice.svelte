<script lang="ts">
  import type { Language } from "../types/guide";

  let { language, level = "high", recovery = null }: { language: Language; level?: "high" | "medium"; recovery?: { heading: string; items: readonly string[] } | null } = $props();
  const titleId = $props.id();
  const content = {
    es: {
      title: "¿Ya entraste al enlace, diste datos o pagaste?",
      intro: "Haz esto ahora según lo que ocurrió:",
      paths: [
        { title: "Solo abrí el enlace", action: "No ingreses más datos ni descargues nada." },
        { title: "Compartí una contraseña", action: "Cambia la contraseña desde la aplicación o web oficial." },
        { title: "Pagué o compartí datos de tarjeta", action: "Contacta a tu banco por un número oficial y consulta cómo proteger tu tarjeta." }
      ],
      footer: "No respondas al mensaje. Guarda una copia por si necesitas denunciarlo."
    },
    en: {
      title: "Did you open the link, share information, or pay?",
      intro: "Take these steps now based on what happened:",
      paths: [
        { title: "I only opened the link", action: "Do not enter more information or download anything." },
        { title: "I shared a password", action: "Change your password using the official app or website." },
        { title: "I paid or shared card details", action: "Contact your bank using an official number and ask how to protect your card." }
      ],
      footer: "Do not reply to the message. Keep a copy in case you need to report it."
    }
  } as const;
  let text = $derived(content[language]);
</script>

<section class={`recovery recovery--${level}`} aria-labelledby={titleId}>
  <div class="recovery__header">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <circle cx="12" cy="12" r="9.5" /><path d="M12 6.5v7" /><path d="M12 17h.01" stroke-width="3" />
    </svg>
    <h2 id={titleId}>{text.title}</h2>
  </div>
  <div class="recovery__body">
    <p class="intro">{text.intro}</p>
    {#each recovery ? recovery.items : text.paths.map((path) => `${path.title}: ${path.action}`) as item}
      {@const separator = item.indexOf(": ")}
      <div class="path">
        <h3>{item.slice(0, separator)}</h3>
        <p>{item.slice(separator + 2)}</p>
      </div>
    {/each}
    <p class="footer">{text.footer}</p>
  </div>
</section>

<style>
  .recovery { border: 2px solid #b91c1c; border-radius: .35rem; background: #fff; color: #1c1917; overflow-wrap: anywhere; font-family: var(--font-sans, sans-serif); }
  .recovery__header { display: flex; align-items: start; gap: .6rem; padding: .7rem .9rem; background: #fef2f2; color: #991b1b; border-bottom: 2px solid #b91c1c; }
  .recovery--medium { border-color: #b45309; }
  .recovery--medium .recovery__header { background: #fef3c7; color: #78350f; border-bottom-color: #b45309; }
  svg { flex: none; width: 1.5rem; height: 1.5rem; }
  h2 { margin: 0; font: 700 1.08rem/1.3 var(--font-serif, serif); }
  .recovery__body { padding: .8rem .9rem 1rem; }
  p { margin: 0; line-height: 1.5; }
  .intro { font-weight: 700; }
  .path { margin-top: .85rem; }
  h3 { margin: 0 0 .15rem; font-size: 1rem; line-height: 1.3; }
  .footer { margin-top: 1rem; }
  :global(html[data-theme="high-contrast"]) .recovery { border-color: #fff; background: #000; color: #fff; }
  :global(html[data-theme="high-contrast"]) .recovery__header { background: #000; color: #facc15; border-bottom: 2px solid #facc15; }
  @media (forced-colors: active) {
    .recovery { forced-color-adjust: auto; border-color: CanvasText; }
    .recovery__header { border-bottom: 2px solid CanvasText; }
  }
</style>
