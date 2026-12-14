import { describe, expect, it } from "vitest";
import { getClosedQuestionForRisk, getGuidanceAdjustment } from "./closedQuestions";

describe("closedQuestions catalog", () => {
  it("omits any question on low and high risk results so it only appears when there is genuine doubt", () => {
    for (const level of ["low", "high"] as const) {
      expect(getClosedQuestionForRisk(level, "es")).toBeNull();
      expect(getClosedQuestionForRisk(level, "en")).toBeNull();
    }
  });

  it("offers the optional expected-message question with helper text and 'No sé' option only for medium risk", () => {
    const es = getClosedQuestionForRisk("medium", "es");
    expect(es?.id).toBe("expected-message");
    expect(es?.optionalLabel).toBe("Opcional");
    expect(es?.helperText).toMatch(/adaptar los pasos/i);
    expect(es?.options.map((o) => o.id)).toEqual(["no", "yes", "unsure"]);
    expect(es?.options[2]?.label).toBe("No sé");

    const en = getClosedQuestionForRisk("medium", "en");
    expect(en?.id).toBe("expected-message");
    expect(en?.optionalLabel).toBe("Optional");
    expect(en?.helperText).toMatch(/tailor the steps/i);
    expect(en?.options.map((o) => o.id)).toEqual(["no", "yes", "unsure"]);
    expect(en?.options[2]?.label).toBe("I'm not sure");
  });

  it("returns distinct headings and 3 concrete steps for 'no', 'yes', and 'unsure', and null only for null", () => {
    const noEs = getGuidanceAdjustment("no", "es");
    const yesEs = getGuidanceAdjustment("yes", "es");
    const unsureEs = getGuidanceAdjustment("unsure", "es");
    expect(noEs?.steps).toHaveLength(3);
    expect(yesEs?.steps).toHaveLength(3);
    expect(unsureEs?.steps).toHaveLength(3);
    expect(noEs?.heading).not.toBe(yesEs?.heading);
    expect(unsureEs?.heading).not.toBe(noEs?.heading);
    expect(noEs?.steps.join(" ")).toMatch(/ignora|borra/i);
    expect(yesEs?.steps.join(" ")).toMatch(/app|sitio oficial/i);
    expect(unsureEs?.steps.join(" ")).toMatch(/confianza|oficial/i);
    expect(getGuidanceAdjustment(null, "es")).toBeNull();

    const noEn = getGuidanceAdjustment("no", "en");
    const yesEn = getGuidanceAdjustment("yes", "en");
    const unsureEn = getGuidanceAdjustment("unsure", "en");
    expect(noEn?.steps).toHaveLength(3);
    expect(yesEn?.steps).toHaveLength(3);
    expect(unsureEn?.steps).toHaveLength(3);
    expect(noEn?.steps.join(" ")).toMatch(/ignore|delete/i);
    expect(yesEn?.steps.join(" ")).toMatch(/official app|website/i);
    expect(unsureEn?.steps.join(" ")).toMatch(/someone you trust|official/i);
    expect(getGuidanceAdjustment(null, "en")).toBeNull();
  });
});
