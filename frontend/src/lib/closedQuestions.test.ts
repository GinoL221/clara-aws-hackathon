import { describe, expect, it } from "vitest";
import { getClosedQuestionForRisk, getGuidanceAdjustment } from "./closedQuestions";

describe("closedQuestions catalog", () => {
  it("omits any question on low-risk results so nothing unnecessary is asked", () => {
    expect(getClosedQuestionForRisk("low", "es")).toBeNull();
    expect(getClosedQuestionForRisk("low", "en")).toBeNull();
  });

  it("offers the optional expected-message question with a 'No sé' option for medium and high risk", () => {
    for (const level of ["medium", "high"] as const) {
      const es = getClosedQuestionForRisk(level, "es");
      expect(es?.id).toBe("expected-message");
      expect(es?.optionalLabel).toBe("Opcional");
      expect(es?.options.map((o) => o.id)).toEqual(["no", "yes", "unsure"]);
      expect(es?.options[2]?.label).toBe("No sé");

      const en = getClosedQuestionForRisk(level, "en");
      expect(en?.id).toBe("expected-message");
      expect(en?.optionalLabel).toBe("Optional");
      expect(en?.options.map((o) => o.id)).toEqual(["no", "yes", "unsure"]);
      expect(en?.options[2]?.label).toBe("I'm not sure");
    }
  });

  it("returns distinct orientation adjustments for 'no' and 'yes', and null for 'unsure' or null", () => {
    const noEs = getGuidanceAdjustment("no", "es");
    const yesEs = getGuidanceAdjustment("yes", "es");
    expect(noEs).toMatch(/ignorarlo/i);
    expect(yesEs).toMatch(/app, sitio o número oficial/i);
    expect(noEs).not.toBe(yesEs);
    expect(getGuidanceAdjustment("unsure", "es")).toBeNull();
    expect(getGuidanceAdjustment(null, "es")).toBeNull();

    const noEn = getGuidanceAdjustment("no", "en");
    const yesEn = getGuidanceAdjustment("yes", "en");
    expect(noEn).toMatch(/ignore it/i);
    expect(yesEn).toMatch(/official app, site, or number/i);
    expect(noEn).not.toBe(yesEn);
    expect(getGuidanceAdjustment("unsure", "en")).toBeNull();
    expect(getGuidanceAdjustment(null, "en")).toBeNull();
  });
});
