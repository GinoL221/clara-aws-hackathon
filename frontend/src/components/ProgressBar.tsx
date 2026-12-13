import type { UiCopy } from "../i18n/copy";
import type { AppStage } from "../types/guide";

interface ProgressBarProps {
  copy: UiCopy;
  stage: AppStage;
}

const STAGE_INDEX: Record<AppStage, number> = {
  home: 0,
  signals: 1,
  explanation: 2,
  plan: 3
};

export function ProgressBar({ copy, stage }: ProgressBarProps) {
  const activeIdx = STAGE_INDEX[stage];

  return (
    <nav className="progress-nav" aria-label={copy.progressLabel}>
      <ol className="progress-list" role="list">
        {copy.stages.map((label, idx) => {
          const isDone = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          const cls = [
            "progress-step",
            isDone ? "done" : "",
            isCurrent ? "current" : ""
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <li
              key={label}
              className={cls}
              aria-current={isCurrent ? "step" : undefined}
            >
              {label}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
