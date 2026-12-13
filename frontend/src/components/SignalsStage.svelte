<script lang="ts">
  import type { UiCopy } from "../i18n/copy";
  import type { GuidePlan, SampleHighlight, SignalDetail } from "../types/guide";
  import Icon, { type IconName } from "./Icon.svelte";
  import RiskBadge from "./RiskBadge.svelte";

  interface Props {
    copy: UiCopy;
    plan: GuidePlan;
    isSpeaking: boolean;
    onListen: (text: string) => void;
    onBack: () => void;
    onGoToExplanation: (openHelp: boolean) => void;
  }

  let { copy, plan, isSpeaking, onListen, onBack, onGoToExplanation }: Props = $props();

  const isMedium = $derived(plan.riskLevel === "medium");
  const isLow = $derived(plan.riskLevel === "low");

  const signalItems: SignalDetail[] = $derived.by(() => {
    if (plan.signalDetails && plan.signalDetails.length > 0) {
      return plan.signalDetails;
    }
    return plan.redFlags.map((flag) => ({
      title: flag,
      detail: "",
      icon: isMedium ? "look" : "link"
    }));
  });

  const speechText = $derived(
    [
      plan.title,
      copy.riskLabels[plan.riskLevel],
      isLow ? copy.lowRiskNuance : plan.riskSummary,
      ...plan.redFlags
    ].join(". ")
  );

  function signalIconName(icon: SignalDetail["icon"]): IconName {
    if (icon === "clock") return "clock";
    if (icon === "pin") return "pin";
    if (icon === "card") return "card";
    if (icon === "look") return "look";
    return "link";
  }

  function splitHighlightedText(
    text: string,
    highlights?: SampleHighlight[]
  ): Array<{ text: string; signalIndex?: number }> {
    if (!highlights || highlights.length === 0) {
      return [{ text }];
    }

    let segments: Array<{ text: string; signalIndex?: number }> = [{ text }];

    for (const item of highlights) {
      const nextSegments: Array<{ text: string; signalIndex?: number }> = [];
      for (const seg of segments) {
        if (seg.signalIndex !== undefined || !item.phrase) {
          nextSegments.push(seg);
          continue;
        }
        const idx = seg.text.toLowerCase().indexOf(item.phrase.toLowerCase());
        if (idx === -1) {
          nextSegments.push(seg);
          continue;
        }
        if (idx > 0) {
          nextSegments.push({ text: seg.text.slice(0, idx) });
        }
        nextSegments.push({
          text: seg.text.slice(idx, idx + item.phrase.length),
          signalIndex: item.signalIndex
        });
        if (idx + item.phrase.length < seg.text.length) {
          nextSegments.push({ text: seg.text.slice(idx + item.phrase.length) });
        }
      }
      segments = nextSegments;
    }

    return segments;
  }

  const messageSegments = $derived(
    plan.sampleMessage
      ? splitHighlightedText(plan.sampleMessage.text, plan.sampleMessage.highlights)
      : []
  );
</script>

<section class="sheet">
  <div class="sheet-split">
    <div>
      <div class="sheet-top-meta">
        <RiskBadge riskLevel={plan.riskLevel} {copy} />
        <span class="step-kicker">{copy.stepOfFour(2)}</span>
      </div>

      <h1 id="main-heading" tabindex="-1">
        {plan.title}
      </h1>
      <p class="plain-copy">{plan.summary}</p>

      {#if isLow}
        <div class="status-banner status-banner--low" role="note">
          <Icon name="ok" />
          <p>{copy.lowRiskNuance}</p>
        </div>
      {:else if signalItems.length > 0}
        <h2 class="visually-hidden">{copy.signals.signalsHeading}</h2>
        <ol class="signals-list">
          {#each signalItems as sig, idx (`${sig.title}-${idx}`)}
            <li class="signal-item">
              <span
                class={`signal-icon-wrap${isMedium ? " signal-icon-wrap--medium" : ""}`}
                aria-hidden="true"
              >
                <Icon name={signalIconName(sig.icon)} />
                <em class={`signal-num${isMedium ? " signal-num--medium" : ""}`}>
                  {idx + 1}
                </em>
              </span>
              <div>
                <strong>{sig.title}</strong>
                {#if sig.detail}
                  <p class="hint-copy" style="margin-top: 0.15rem">
                    {sig.detail}
                  </p>
                {/if}
              </div>
            </li>
          {/each}
        </ol>
      {/if}

      {#if plan.detectedDomains.length > 0}
        <div class="domain-chips">
          <span class="step-kicker">{copy.signals.domainsLabel}:</span>
          {#each plan.detectedDomains as domain (domain)}
            <span class="domain-chip">{domain}</span>
          {/each}
        </div>
      {/if}

      {#if plan.checklistRequirements.length > 0}
        <div class="checklist-box">
          <h2>{copy.signals.checklistHeading}</h2>
          <ul>
            {#each plan.checklistRequirements as item (item)}
              <li>{item}</li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>

    <aside>
      {#if plan.sampleMessage}
        <div class="slip-card">
          <span class="slip-header">
            <Icon name="msg" />
            <span>
              {plan.sourceType === "preset"
                ? copy.signals.sampleMessageHeader
                : copy.signals.pastedMessageHeader}
            </span>
          </span>
          <p class="slip-bubble">
            {#each messageSegments as seg, idx (idx)}
              {#if seg.signalIndex !== undefined}
                <mark>{seg.text}<sup>{seg.signalIndex}</sup></mark>
              {:else}
                <span>{seg.text}</span>
              {/if}
            {/each}
          </p>
          <p class="slip-from">{plan.sampleMessage.sender}</p>
        </div>
      {/if}

      <p class="aside-ask">{copy.signals.listenQuestion}</p>

      <div class="actions-col">
        <button
          type="button"
          class="btn btn-primary btn-full"
          aria-pressed={isSpeaking}
          onclick={() => onListen(speechText)}
        >
          <Icon name="sound" />
          <span>{isSpeaking ? copy.signals.pauseButton : copy.signals.listenButton}</span>
        </button>

        <button
          type="button"
          class="btn btn-secondary btn-full"
          onclick={() => onGoToExplanation(true)}
        >
          <Icon name="help" />
          <span>{copy.signals.notUnderstandButton}</span>
        </button>
      </div>
    </aside>
  </div>
</section>

<footer class="stage-footer">
  <button type="button" class="btn btn-subtle" onclick={onBack}>
    <Icon name="back" />
    <span>{copy.signals.backButton}</span>
  </button>

  <p class="stage-footer-note">{copy.footerDisclaimer}</p>

  <button type="button" class="btn btn-primary" onclick={() => onGoToExplanation(false)}>
    <span>{copy.signals.nextButton}</span>
    <Icon name="arrow" />
  </button>
</footer>
