<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import type { AppStage } from "../types/guide";

  interface Props {
    copy: UiCopy;
    stage: AppStage;
  }

  const STAGE_INDEX: Record<AppStage, number> = {
    home: 0,
    signals: 1,
    explanation: 2,
    plan: 3
  };

  let { copy, stage }: Props = $props();
  const activeIdx = $derived(STAGE_INDEX[stage]);
</script>

<nav class="progress-nav" aria-label={copy.progressLabel}>
  <ol class="progress-list" role="list">
    {#each copy.stages as label, idx (label)}
      <li
        class={["progress-step", idx < activeIdx ? "done" : "", idx === activeIdx ? "current" : ""]
          .filter(Boolean)
          .join(" ")}
        aria-current={idx === activeIdx ? "step" : undefined}
      >
        {label}
      </li>
    {/each}
  </ol>
</nav>
