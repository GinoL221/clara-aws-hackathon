<script lang="ts">
  import type { GuideExport } from "../lib/guideExport";
  let { data }: { data: GuideExport } = $props();
</script>

<article class="print-guide" lang={data.language}>
  <header>
    <span class="brand">Clara</span>
    <div class="meta"><p>{data.date}</p><p>{data.scope}</p></div>
  </header>
  <h1>{data.title}</h1>
  <p class="risk">{data.risk}</p>
  <p>{data.reason}</p>
  <section>
    <h2>{data.avoid.heading}</h2>
    <ul>{#each data.avoid.items as item}<li>{item}</li>{/each}</ul>
  </section>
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
  <footer>{data.footer}</footer>
</article>

<style>
  .print-guide { display: none; }
  @media print {
    .print-guide { display: block; color: #1c1917; background: #fff; font: 12pt/1.5 var(--font-sans, sans-serif); overflow-wrap: anywhere; }
    header { display: flex; justify-content: space-between; align-items: end; gap: 1rem; border-bottom: 2px solid #1c1917; padding-bottom: .6rem; }
    .brand { font: 700 18pt/1 var(--font-serif, serif); border-bottom: 4px solid #6d28d9; }
    .meta { text-align: right; font-size: 9.5pt; }
    p { margin: 0 0 .4rem; }
    h1, h2 { font-family: var(--font-serif, serif); color: #1c1917; }
    h1 { font-size: 20pt; line-height: 1.2; margin: 1rem 0 .4rem; }
    h2 { font-size: 12.5pt; line-height: 1.3; border-bottom: 1px solid #777; margin: 1rem 0 .4rem; }
    .risk { display: inline-block; border: 2px solid #1c1917; padding: .1rem .6rem; font-weight: 700; }
    ul, ol { padding-left: 1.3rem; margin: 0; }
    li { margin-bottom: .3rem; }
    .recovery { border: 1.5px solid #1c1917; padding: .5rem .7rem; margin-top: 1rem; break-inside: avoid; }
    .recovery h2 { margin-top: 0; }
    footer { border-top: 1px solid #777; margin-top: 1.2rem; padding-top: .5rem; font-size: 9.5pt; }
  }
</style>
