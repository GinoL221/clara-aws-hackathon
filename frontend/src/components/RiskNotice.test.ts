import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import RiskNotice from "./RiskNotice.svelte";

const cases = [
  ["high", "es", "Peligro", "Hay señales importantes de posible estafa. No actúes sin verificar."],
  ["medium", "es", "Cuidado", "Hay señales que requieren revisión. Verifica antes de actuar."],
  ["low", "es", "Sin señales claras", "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje."],
  ["high", "en", "Danger", "There are significant signs of a possible scam. Verify before acting."],
  ["medium", "en", "Caution", "Some signs need review. Verify before acting."],
  ["low", "en", "No clear warning signs", "This does not confirm authenticity. Verify through an official channel you already know, independently of the message."]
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
