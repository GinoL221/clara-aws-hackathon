import type { UiCopy } from "../i18n/copy";
import type { GuidePlan } from "../types/guide";
import { IconBack, IconCopy, IconOk, IconPaste, IconPrint, IconSound } from "./Icons";
import { RiskBadge } from "./RiskBadge";

interface ActionPlanStageProps {
  copy: UiCopy;
  plan: GuidePlan;
  answers: Record<string, string | boolean>;
  isSpeaking: boolean;
  onListen: (text: string) => void;
  onAnnounce: (message: string) => void;
  onBack: () => void;
  onRestart: () => void;
}

export function ActionPlanStage({
  copy,
  plan,
  answers,
  isSpeaking,
  onListen,
  onAnnounce,
  onBack,
  onRestart
}: ActionPlanStageProps) {
  const answerEntries = plan.steps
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

  const planSpeech = [
    copy.plan.heading,
    plan.title,
    copy.riskLabels[plan.riskLevel],
    plan.riskLevel === "low" ? copy.lowRiskNuance : "",
    ...plan.recommendedActions.map((action, idx) => `${idx + 1}. ${action}`)
  ]
    .filter(Boolean)
    .join(". ");

  const handleCopyForFamily = async () => {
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
  };

  return (
    <>
      <section className="sheet">
        <div className="sheet-split sheet-split--plan">
          <div>
            <div className="sheet-top-meta">
              <RiskBadge riskLevel={plan.riskLevel} copy={copy} />
              <span className="step-kicker">{copy.stepOfFour(4)}</span>
            </div>

            <h1 id="main-heading" tabIndex={-1}>
              {copy.plan.heading}
            </h1>

            <p className="test-guide-note">{copy.plan.testGuideLabel}</p>

            {plan.riskLevel === "low" ? (
              <div className="status-banner status-banner--low" role="note">
                <IconOk />
                <p>{copy.lowRiskNuance}</p>
              </div>
            ) : null}

            <ol className="plan-list">
              {plan.recommendedActions.map((action, idx) => (
                <li key={`${action}-${idx}`} className="action-item">
                  <span className="action-num-box" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span className="action-text">{action}</span>
                </li>
              ))}
            </ol>

            <div className="answers-summary">
              <h2>{copy.plan.answersHeading}</h2>
              {answerEntries.length > 0 ? (
                <dl className="answers-dl">
                  {answerEntries.map((entry) => (
                    <div key={entry.label}>
                      <dt>{entry.label}</dt>
                      <dd>{entry.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="hint-copy">{copy.plan.noAnswersNote}</p>
              )}
            </div>
          </div>

          <aside className="print-card">
            <span className="print-card-kicker">{copy.plan.paperCardKicker}</span>

            <div className="print-mini" aria-hidden="true">
              <strong>
                {copy.plan.heading} · {plan.title}
              </strong>
              {plan.recommendedActions.slice(0, 3).map((action, idx) => (
                <div key={idx}>
                  {idx + 1}. {action}
                  <i className="print-mini-bar" />
                </div>
              ))}
            </div>

            <div className="actions-col">
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => window.print()}
              >
                <IconPrint />
                <span>{copy.plan.printButton}</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-full"
                aria-pressed={isSpeaking}
                onClick={() => onListen(planSpeech)}
              >
                <IconSound />
                <span>
                  {isSpeaking
                    ? copy.plan.pausePlanButton
                    : copy.plan.listenPlanButton}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-subtle btn-full"
                onClick={handleCopyForFamily}
              >
                <IconCopy />
                <span>{copy.plan.copyFamilyButton}</span>
              </button>
            </div>

            <p className="hint-copy" style={{ marginTop: "0.85rem" }}>
              {copy.plan.paperHelperNote}
            </p>
          </aside>
        </div>
      </section>

      <footer className="stage-footer">
        <button type="button" className="btn btn-subtle" onClick={onBack}>
          <IconBack />
          <span>{copy.plan.backButton}</span>
        </button>

        <p className="stage-footer-note">{copy.footerDisclaimer}</p>

        <button type="button" className="btn btn-secondary" onClick={onRestart}>
          <IconPaste />
          <span>{copy.plan.restartButton}</span>
        </button>
      </footer>
    </>
  );
}
