import type { UiCopy } from "../i18n/copy";
import type { RiskLevel } from "../types/guide";
import { IconAlert, IconLook, IconOk } from "./Icons";

interface RiskBadgeProps {
  riskLevel: RiskLevel;
  copy: UiCopy;
  variant?: "badge" | "label";
}

export function RiskBadge({ riskLevel, copy, variant = "badge" }: RiskBadgeProps) {
  const icon =
    riskLevel === "high" ? (
      <IconAlert />
    ) : riskLevel === "medium" ? (
      <IconLook />
    ) : (
      <IconOk />
    );

  const label = copy.riskLabels[riskLevel];

  if (variant === "label") {
    return (
      <span className={`risk-label risk-label--${riskLevel}`}>
        {icon}
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className={`risk-badge risk-badge--${riskLevel}`}>
      {icon}
      <span>{label}</span>
    </span>
  );
}
