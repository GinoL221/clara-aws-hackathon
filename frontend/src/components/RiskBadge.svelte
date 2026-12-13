<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import type { RiskLevel } from "../types/guide";
  import Icon from "./Icon.svelte";

  interface Props {
    riskLevel: RiskLevel;
    copy: UiCopy;
    variant?: "badge" | "label";
  }

  let { riskLevel, copy, variant = "badge" }: Props = $props();

  const iconName = $derived(
    riskLevel === "high" ? "alert" : riskLevel === "medium" ? "look" : "ok"
  );
  const label = $derived(copy.riskLabels[riskLevel]);
</script>

{#if variant === "label"}
  <span class={`risk-label risk-label--${riskLevel}`}>
    <Icon name={iconName} />
    <span>{label}</span>
  </span>
{:else}
  <span class={`risk-badge risk-badge--${riskLevel}`}>
    <Icon name={iconName} />
    <span>{label}</span>
  </span>
{/if}
