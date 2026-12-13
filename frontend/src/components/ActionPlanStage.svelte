<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import type { GuidePlan } from "../types/guide";
  import Icon from "./Icon.svelte";
  import RiskBadge from "./RiskBadge.svelte";

  interface Props {
    copy: UiCopy;
    plan: GuidePlan;
    answers: Record<string, string | boolean>;
    isSpeaking: boolean;
    onListen: (text: string) => void;
    onAnnounce: (message: string) => void;
    onBack: () => void;
    onRestart: () => void;
  }

  let { copy, plan, answers, isSpeaking, onListen, onAnnounce, onBack, onRestart }: Props =
    $props();

  const answerEntries = $derived.by(() => {
    return plan.steps
      .filter((step) => step.kind === "input" && step.field)
      .map((step) => {
        const field = step.field!;
        const raw = answers[field.name];
        let formatted = "";
        if (typeof raw === "boolean") {
          formatted = raw
            ? plan.language === "es"
              ? "Sí"
              : "Yes"
            : plan.language === "es"
              ? "No"
              : "No";
        } else if (typeof raw === "string") {
          formatted = raw.trim();
        }
        return {
          label: field.label,
          value: formatted
        };
      })
      .filter((entry) => entry.value.length > 0);
  });

  const planSpeech = $derived(
    [
      copy.plan.heading,
      plan.title,
      copy.riskLabels[plan.riskLevel],
      plan.riskLevel === "low" ? copy.lowRiskNuance : "",
      ...plan.recommendedActions.map((action, idx) => `${idx + 1}. ${action}`)
    ]
      .filter(Boolean)
      .join(". ")
  );

  async function handleCopyForFamily() {
    const header = copy.plan.familyShareHeader(plan.title, copy.riskLabels[plan.riskLevel]);
    const actionsText = plan.recommendedActions
      .map((item, idx) => `${idx + 1}. ${item}`)
      .join("\n");
    const answersText =
      answerEntries.length > 0
        ? `\n${copy.plan.answersHeading}:\n${answerEntries
            .map((entry) => `- ${entry.label}: ${entry.value}`)
            .join("\n")}`
        : "";
    const fullText = `${header}\n${actionsText}${answersText}`;

    try {
      await navigator.clipboard.writeText(fullText);
      onAnnounce(copy.plan.copiedAnnouncement);
    } catch {
      onAnnounce(copy.plan.copyFailedAnnouncement);
    }
  }
</script>

<section class="sheet">
  <div class="sheet-split sheet-split--plan">
    <div>
      <div class="sheet-top-meta">
        <RiskBadge riskLevel={plan.riskLevel} {copy} />
        <span class="step-kicker">{copy.stepOfFour(4)}</span>
      </div>

      <h1 id="main-heading" tabindex="-1">
        {copy.plan.heading}
      </h1>

      <p class="test-guide-note">{copy.plan.testGuideLabel}</p>

      {#if plan.riskLevel === "low"}
        <div class="status-banner status-banner--low" role="note">
          <Icon name="ok" />
          <p>{copy.lowRiskNuance}</p>
        </div>
      {/if}

      <ol class="plan-list">
        {#each plan.recommendedActions as action, idx (`${action}-${idx}`)}
          <li class="action-item">
            <span class="action-num-box" aria-hidden="true">
              {idx + 1}
            </span>
            <span class="action-text">{action}</span>
          </li>
        {/each}
      </ol>

      <div class="answers-summary">
        <h2>{copy.plan.answersHeading}</h2>
        {#if answerEntries.length > 0}
          <dl class="answers-dl">
            {#each answerEntries as entry (entry.label)}
              <div>
                <dt>{entry.label}</dt>
                <dd>{entry.value}</dd>
              </div>
            {/each}
          </dl>
        {:else}
          <p class="hint-copy">{copy.plan.noAnswersNote}</p>
        {/if}
      </div>
    </div>

    <aside class="print-card">
      <span class="print-card-kicker">{copy.plan.paperCardKicker}</span>

      <div class="print-mini" aria-hidden="true">
        <strong>
          {copy.plan.heading} · {plan.title}
        </strong>
        {#each plan.recommendedActions.slice(0, 3) as action, idx (idx)}
          <div>
            {idx + 1}. {action}
            <i class="print-mini-bar"></i>
          </div>
        {/each}
      </div>

      <div class="actions-col">
        <button type="button" class="btn btn-primary btn-full" onclick={() => window.print()}>
          <Icon name="print" />
          <span>{copy.plan.printButton}</span>
        </button>

        <button
          type="button"
          class="btn btn-secondary btn-full"
          aria-pressed={isSpeaking}
          onclick={() => onListen(planSpeech)}
        >
          <Icon name="sound" />
          <span>{isSpeaking ? copy.plan.pausePlanButton : copy.plan.listenPlanButton}</span>
        </button>

        <button type="button" class="btn btn-subtle btn-full" onclick={handleCopyForFamily}>
          <Icon name="copy" />
          <span>{copy.plan.copyFamilyButton}</span>
        </button>
      </div>

      <p class="hint-copy" style="margin-top: 0.85rem">
        {copy.plan.paperHelperNote}
      </p>
    </aside>
  </div>
</section>

<footer class="stage-footer">
  <button type="button" class="btn btn-subtle" onclick={onBack}>
    <Icon name="back" />
    <span>{copy.plan.backButton}</span>
  </button>

  <p class="stage-footer-note">{copy.footerDisclaimer}</p>

  <button type="button" class="btn btn-secondary" onclick={onRestart}>
    <Icon name="paste" />
    <span>{copy.plan.restartButton}</span>
  </button>
</footer>
