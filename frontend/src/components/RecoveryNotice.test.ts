import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import RecoveryNotice from "./RecoveryNotice.svelte";

describe("RecoveryNotice", () => {
  it.each([
    ["es", "¿Ya entraste al enlace, diste datos o pagaste?", "Solo abrí el enlace", "Compartí una contraseña", "Pagué o compartí datos de tarjeta", "No ingreses más datos ni descargues nada.", "Cambia la contraseña desde la aplicación o web oficial.", "Contacta a tu banco por un número oficial y consulta cómo proteger tu tarjeta."],
    ["en", "Did you open the link, share information, or pay?", "I only opened the link", "I shared a password", "I paid or shared card details", "Do not enter more information or download anything.", "Change your password using the official app or website.", "Contact your bank using an official number and ask how to protect your card."]
  ] as const)("shows separate contextual recovery paths in %s", (language, title, opened, credentials, card, openedAction, credentialsAction, cardAction) => {
    const { container } = render(RecoveryNotice, { language });
    expect(screen.getByRole("heading", { name: title })).toBeVisible();
    for (const [heading, action] of [[opened, openedAction], [credentials, credentialsAction], [card, cardAction]] as const) {
      const section = screen.getByRole("heading", { name: heading }).parentElement!;
      expect(within(section).getByText(action)).toBeVisible();
    }
    expect(container.querySelector("[role='alert']")).toBeNull();
    expect(container.querySelector("button, a, input, [tabindex]")).toBeNull();
  });

  it("applies distinct level class for high and medium risk", () => {
    const high = render(RecoveryNotice, { language: "es", level: "high" });
    expect(high.container.querySelector("section.recovery--high")).toBeInTheDocument();

    const medium = render(RecoveryNotice, { language: "es", level: "medium" });
    expect(medium.container.querySelector("section.recovery--medium")).toBeInTheDocument();
  });
});
