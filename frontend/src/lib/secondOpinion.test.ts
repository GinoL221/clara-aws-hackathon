import { describe, expect, it } from "vitest";
import { buildPlanFromPastedText } from "./clientScamRules";
import { applyAiSecondOpinion } from "./secondOpinion";

describe("applyAiSecondOpinion", () => {
  it("never lowers the deterministic local riskLevel or drops local criticalRequest", () => {
    const localPlan = buildPlanFromPastedText("Pasame tu contraseña ahora.", "es");
    expect(localPlan.riskLevel).toBe("high");
    expect(localPlan.criticalRequest).toBe("credentials");

    const merged = applyAiSecondOpinion(
      localPlan,
      { riskLevel: "low", signalCodes: [], criticalRequest: "none" },
      "es"
    );

    expect(merged.riskLevel).toBe("high");
    expect(merged.criticalRequest).toBe("credentials");
    expect(merged.detectedEvidence?.signalCodes).toContain("SENSITIVE_DATA_REQUEST");
  });

  it("upgrades a local low plan to high with closed-catalog details and specific criticalRequest", () => {
    const localPlan = buildPlanFromPastedText("Reply with the password you use to sign in.", "en");
    expect(localPlan.riskLevel).toBe("low");

    const merged = applyAiSecondOpinion(
      localPlan,
      {
        riskLevel: "high",
        signalCodes: ["SENSITIVE_DATA_REQUEST"],
        criticalRequest: "credentials"
      },
      "en"
    );

    expect(merged.riskLevel).toBe("high");
    expect(merged.criticalRequest).toBe("credentials");
    expect(merged.detectedEvidence?.signalCodes).toEqual(["SENSITIVE_DATA_REQUEST"]);
    expect(merged.signalDetails?.length).toBe(1);
    expect(merged.signalDetails?.[0]?.title).toBe("Sensitive data request");
    expect(merged.redFlags.length).toBe(1);
    expect(merged.riskSummary).toMatch(/possible scam/i);
  });

  it("upgrades a local low plan to medium without setting a criticalRequest when none is returned", () => {
    const localPlan = buildPlanFromPastedText("Please confirm before closing.", "en");
    const merged = applyAiSecondOpinion(
      localPlan,
      {
        riskLevel: "medium",
        signalCodes: ["ARTIFICIAL_URGENCY"],
        criticalRequest: "none"
      },
      "en"
    );

    expect(merged.riskLevel).toBe("medium");
    expect(merged.criticalRequest).toBeUndefined();
    expect(merged.detectedEvidence?.signalCodes).toEqual(["ARTIFICIAL_URGENCY"]);
  });
});
