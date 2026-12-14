import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import RiskNotice from "./RiskNotice.svelte";

const cases = [
  ["high", "es", "Peligro", "Hay señales importantes de posible estafa. No actúes sin verificar."],
  ["medium", "es", "Cuidado", "Hay señales que requieren revisión. Verifica antes de actuar."],
  ["low", "es", "Trámite habitual", "No encontramos señales de estafa. Confirma por un canal oficial."],
  ["high", "en", "Danger", "There are significant signs of a possible scam. Verify before acting."],
  ["medium", "en", "Caution", "Some signs need review. Verify before acting."],
  ["low", "en", "Routine matter", "We found no signs of a scam. Confirm through an official channel."]
] as const;

describe("RiskNotice", () => {
  it.each(cases)("shows %s in %s as a non-interactive readable band", (level, language, label, message) => {
    const { container } = render(RiskNotice, { level, language });
    expect(screen.getByText(label)).toBeVisible();
    expect(screen.getByText(message)).toBeVisible();
    expect(container.querySelector("svg[aria-hidden='true']")).toBeInTheDocument();
    expect(container.querySelector("button, a, input, [tabindex], [role='button'], [role='alert']")).toBeNull();
  });
});
