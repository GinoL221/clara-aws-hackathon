import { render, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import PrintGuide from "../components/PrintGuide.svelte";
import { createGuideExport, formatGuideExport } from "./guideExport";

const cases = [
  ["high", "es", "Peligro", "Solo abrí el enlace", "Compartí una contraseña", "Pagué o compartí datos de tarjeta", "Qué hacer ahora"],
  ["medium", "es", "Cuidado", "Solo abrí el enlace", "Compartí una contraseña", "Pagué o compartí datos de tarjeta", "Qué hacer ahora"],
  ["low", "es", "Trámite habitual", null, null, null, "Qué hacer ahora"],
  ["high", "en", "Danger", "I only opened the link", "I shared a password", "I paid or shared card details", "What to do now"],
  ["medium", "en", "Caution", "I only opened the link", "I shared a password", "I paid or shared card details", "What to do now"],
  ["low", "en", "Routine matter", null, null, null, "What to do now"]
] as const;

describe("safe guide export", () => {
  it.each(cases)("shares fixed %s content in %s between text and semantic print", (level, language, risk, opened, password, card, steps) => {
    const data = createGuideExport(level, language, "14/12/2026");
    const text = formatGuideExport(data);
    const { container } = render(PrintGuide, { data });
    const article = container.querySelector("article")!;
    const printed = article.textContent!.replace(/\s+/g, " ");
    expect(text).toContain(risk);
    expect(text).toContain("14/12/2026");
    expect(printed).toContain(risk);
    expect(printed).toContain("14/12/2026");
    expect(within(article).getByRole("heading", { level: 1, hidden: true })).toBeTruthy();
    expect(within(article).getAllByRole("list", { hidden: true }).length).toBeGreaterThanOrEqual(2);
    expect(article.querySelector("button, input, select, textarea, a, [tabindex]")).toBeNull();
    expect(text).toContain(steps);
    for (const recovery of [opened, password, card]) {
      if (recovery) {
        expect(text).toContain(recovery);
        expect(printed).toContain(recovery);
        expect(text.indexOf(recovery)).toBeLessThan(text.indexOf(steps));
        expect(printed.indexOf(recovery)).toBeLessThan(printed.indexOf(steps));
      }
    }
    if (!opened) expect(text).not.toContain("Solo abrí el enlace");
    for (const sentinel of ["PRIVATE MODEL TITLE", "PRIVATE ANSWER", "secret.example", "PRIVATE SOURCE"]) {
      expect(text).not.toContain(sentinel);
      expect(printed).not.toContain(sentinel);
    }
    for (const line of text.split("\n").map(line => line.replace(/^[-\d. ]+/, "").trim()).filter(Boolean)) {
      expect(printed).toContain(line);
    }
  });
});
