import type { ReactNode } from "react";
import type { UiCopy } from "../i18n/copy";
import type { GuidePlan, SampleHighlight, SignalDetail } from "../types/guide";
import {
  IconArrow,
  IconBack,
  IconCard,
  IconClock,
  IconHelp,
  IconLink,
  IconLook,
  IconMsg,
  IconOk,
  IconPin,
  IconSound
} from "./Icons";
import { RiskBadge } from "./RiskBadge";

interface SignalsStageProps {
  copy: UiCopy;
  plan: GuidePlan;
  isSpeaking: boolean;
  onListen: (text: string) => void;
  onBack: () => void;
  onGoToExplanation: (openHelp: boolean) => void;
}

function SignalIcon({ icon }: { icon: SignalDetail["icon"] }) {
  if (icon === "clock") return <IconClock />;
  if (icon === "pin") return <IconPin />;
  if (icon === "card") return <IconCard />;
  if (icon === "look") return <IconLook />;
  return <IconLink />;
}

function renderHighlightedText(text: string, highlights?: SampleHighlight[]): ReactNode {
  if (!highlights || highlights.length === 0) {
    return text;
  }

  let segments: Array<{ text: string; signalIndex?: number }> = [{ text }];

  for (const item of highlights) {
    const nextSegments: Array<{ text: string; signalIndex?: number }> = [];
    for (const seg of segments) {
      if (seg.signalIndex !== undefined || !item.phrase) {
        nextSegments.push(seg);
        continue;
      }
      const lowerSeg = seg.text.toLowerCase();
      const lowerPhrase = item.phrase.toLowerCase();
      const idx = lowerSeg.indexOf(lowerPhrase);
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

  return segments.map((seg, idx) =>
    seg.signalIndex !== undefined ? (
      <mark key={`${seg.signalIndex}-${idx}`}>
        {seg.text}
        <sup>{seg.signalIndex}</sup>
      </mark>
    ) : (
      <span key={idx}>{seg.text}</span>
    )
  );
}

export function SignalsStage({
  copy,
  plan,
  isSpeaking,
  onListen,
  onBack,
  onGoToExplanation
}: SignalsStageProps) {
  const isMedium = plan.riskLevel === "medium";
  const isLow = plan.riskLevel === "low";

  const signalItems: SignalDetail[] =
    plan.signalDetails && plan.signalDetails.length > 0
      ? plan.signalDetails
      : plan.redFlags.map((flag) => ({
          title: flag,
          detail: "",
          icon: isMedium ? "look" : "link"
        }));

  const speechText = [
    plan.title,
    copy.riskLabels[plan.riskLevel],
    isLow ? copy.lowRiskNuance : plan.riskSummary,
    ...plan.redFlags
  ].join(". ");

  return (
    <>
      <section className="sheet">
        <div className="sheet-split">
          <div>
            <div className="sheet-top-meta">
              <RiskBadge riskLevel={plan.riskLevel} copy={copy} />
              <span className="step-kicker">{copy.stepOfFour(2)}</span>
            </div>

            <h1 id="main-heading" tabIndex={-1}>
              {plan.title}
            </h1>
            <p className="plain-copy">{plan.summary}</p>

            {isLow ? (
              <div className="status-banner status-banner--low" role="note">
                <IconOk />
                <p>{copy.lowRiskNuance}</p>
              </div>
            ) : signalItems.length > 0 ? (
              <>
                <h2 className="visually-hidden">{copy.signals.signalsHeading}</h2>
                <ol className="signals-list">
                  {signalItems.map((sig, idx) => (
                    <li key={`${sig.title}-${idx}`} className="signal-item">
                      <span
                        className={`signal-icon-wrap${isMedium ? " signal-icon-wrap--medium" : ""}`}
                        aria-hidden="true"
                      >
                        <SignalIcon icon={sig.icon} />
                        <em className={`signal-num${isMedium ? " signal-num--medium" : ""}`}>
                          {idx + 1}
                        </em>
                      </span>
                      <div>
                        <strong>{sig.title}</strong>
                        {sig.detail ? (
                          <p className="hint-copy" style={{ marginTop: "0.15rem" }}>
                            {sig.detail}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}

            {plan.detectedDomains.length > 0 ? (
              <div className="domain-chips">
                <span className="step-kicker">{copy.signals.domainsLabel}:</span>
                {plan.detectedDomains.map((domain) => (
                  <span key={domain} className="domain-chip">
                    {domain}
                  </span>
                ))}
              </div>
            ) : null}

            {plan.checklistRequirements.length > 0 ? (
              <div className="checklist-box">
                <h2>{copy.signals.checklistHeading}</h2>
                <ul>
                  {plan.checklistRequirements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <aside>
            {plan.sampleMessage ? (
              <div className="slip-card">
                <span className="slip-header">
                  <IconMsg />
                  <span>
                    {plan.sourceType === "preset"
                      ? copy.signals.sampleMessageHeader
                      : copy.signals.pastedMessageHeader}
                  </span>
                </span>
                <p className="slip-bubble">
                  {renderHighlightedText(
                    plan.sampleMessage.text,
                    plan.sampleMessage.highlights
                  )}
                </p>
                <p className="slip-from">{plan.sampleMessage.sender}</p>
              </div>
            ) : null}

            <p className="aside-ask">{copy.signals.listenQuestion}</p>

            <div className="actions-col">
              <button
                type="button"
                className="btn btn-primary btn-full"
                aria-pressed={isSpeaking}
                onClick={() => onListen(speechText)}
              >
                <IconSound />
                <span>
                  {isSpeaking ? copy.signals.pauseButton : copy.signals.listenButton}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => onGoToExplanation(true)}
              >
                <IconHelp />
                <span>{copy.signals.notUnderstandButton}</span>
              </button>
            </div>
          </aside>
        </div>
      </section>

      <footer className="stage-footer">
        <button type="button" className="btn btn-subtle" onClick={onBack}>
          <IconBack />
          <span>{copy.signals.backButton}</span>
        </button>

        <p className="stage-footer-note">{copy.footerDisclaimer}</p>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onGoToExplanation(false)}
        >
          <span>{copy.signals.nextButton}</span>
          <IconArrow />
        </button>
      </footer>
    </>
  );
}
