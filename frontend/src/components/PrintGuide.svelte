<script lang="ts">
  import type { GuideExport } from "../lib/guideExport";
  import ClaraSymbol from "./ClaraSymbol.svelte";

  let { data }: { data: GuideExport } = $props();
</script>

<article class="print-guide" lang={data.language}>
  <header>
    <div class="brand-lockup">
      <ClaraSymbol className="print-symbol" />
      <span class="brand">Clara</span>
    </div>
    <div class="meta"><p>{data.date}</p><p>{data.scope}</p></div>
  </header>

  {#if data.isSample}
    <p class="sample-tag">{data.sampleTag}</p>
  {/if}
  <h1>{data.title}</h1>

  <p class="risk risk--{data.level}">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      {#if data.level === "high"}
        <path d="M12 2.5 22 21H2L12 2.5Z" /><path d="M12 9v5" /><path d="M12 17.5h.01" stroke-width="3" />
      {:else if data.level === "medium"}
        <circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" />
      {:else}
        <circle cx="12" cy="12" r="9.5" /><path d="m7.5 12 3 3 6-6" />
      {/if}
    </svg>
    <span>{data.risk}</span>
  </p>
  <p>{data.reason}</p>

  {#if data.signals}
    <section class="signals">
      <h2>{data.signals.heading}</h2>
      <ul>{#each data.signals.items as item}<li>{item}</li>{/each}</ul>
    </section>
  {/if}

  {#if data.recovery}
    <section class="recovery">
      <h2>{data.recovery.heading}</h2>
      <ul>{#each data.recovery.items as item}<li>{item}</li>{/each}</ul>
    </section>
  {/if}

  <section>
    <h2>{data.steps.heading}</h2>
    <ol>{#each data.steps.items as item}<li>{item}</li>{/each}</ol>
  </section>

  <section>
    <h2>{data.avoid.heading}</h2>
    <ul>{#each data.avoid.items as item}<li>{item}</li>{/each}</ul>
  </section>

  <footer>{data.footer}</footer>
</article>

<style>
  .print-guide { display: none; }
  @media print {
    .print-guide { display: block; color: #1c1917; background: #fff; font: 12pt/1.5 var(--font-sans, sans-serif); overflow-wrap: anywhere; }
    header { display: flex; justify-content: space-between; align-items: end; gap: 1rem; border-bottom: 2px solid #1c1917; padding-bottom: .6rem; }
    .brand-lockup { display: inline-flex; align-items: center; gap: .45rem; }
    .brand-lockup :global(.print-symbol) { width: 18pt; height: 18pt; flex: none; }
    .brand { font: 700 italic 18pt/1 var(--font-serif, serif); color: #1c1917; }
    .meta { text-align: right; font-size: 9.5pt; }
    .sample-tag { margin: .8rem 0 0; font-size: 9.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: #57534e; }
    p { margin: 0 0 .4rem; }
    h1, h2 { font-family: var(--font-serif, serif); color: #1c1917; }
    h1 { font-size: 20pt; line-height: 1.2; margin: .45rem 0 .45rem; }
    h2 { font-size: 12.5pt; line-height: 1.3; border-bottom: 1px solid #777; margin: 1rem 0 .4rem; }
    .risk { display: inline-flex; align-items: center; gap: .4rem; border: 2px solid #1c1917; padding: .2rem .65rem; font-weight: 700; margin-bottom: .45rem; }
    .risk svg { width: 13pt; height: 13pt; flex: none; }
    .risk--high { border-width: 3px; border-color: #b91c1c; }
    .risk--medium { border-color: #b45309; }
    .risk--low { border-color: #0e5a6d; }
    ul, ol { padding-left: 1.3rem; margin: 0; }
    li { margin-bottom: .3rem; }
    .recovery { border: 1.5px solid #1c1917; padding: .55rem .75rem; margin-top: 1rem; break-inside: avoid; }
    .recovery h2 { margin-top: 0; }
    footer { border-top: 1px solid #777; margin-top: 1.2rem; padding-top: .5rem; font-size: 9.5pt; }
  }
</style>
