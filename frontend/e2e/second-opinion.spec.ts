import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test.describe("M7 opt-in AI second opinion for pasted text", () => {
  test("requires explicit consent, supports redaction, upgrades guidance safely, and passes WCAG 2.2 AA at 360px", async ({
    page,
    context,
    baseURL
  }) => {
    const origin = new URL(baseURL!).origin;
    expect(["127.0.0.1", "localhost", "[::1]"]).toContain(new URL(baseURL!).hostname);

    const apiPayloads: Array<{ text: string; language: string }> = [];
    await context.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin !== origin) {
        return route.abort();
      }
      if (url.pathname === "/api/analyze-text" && req.method() === "POST") {
        const body = req.postDataJSON() as { text: string; language: string };
        apiPayloads.push(body);
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            riskLevel: "high",
            signalCodes: ["SENSITIVE_DATA_REQUEST"],
            criticalRequest: "credentials"
          })
        });
      }
      return route.continue();
    });

    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/");

    // Initial pasted-text check stays 100% local (0 calls to /api/analyze-text)
    await page.getByRole("button", { name: "Pegar texto" }).click();
    await page.locator("#pasted-message-input").fill("Reply with the password you use to sign in. Juan");
    await page.getByRole("button", { name: "Revisar este texto" }).click();

    await expect(page.locator(".interactive-app .risk-band strong")).toHaveText("Sin señales claras");
    expect(apiPayloads).toEqual([]);

    // Opening opt-in shows disclosure + editable autocomplete="off" field without sending yet
    await page.getByRole("button", { name: /Pedir segunda opinión con IA/i }).click();
    expect(apiPayloads).toEqual([]);
    await expect(page.getByText(/Amazon Bedrock/i)).toBeVisible();

    const redactBox = page.locator("#second-opinion-input");
    await expect(redactBox).toHaveAttribute("autocomplete", "off");
    await expect(redactBox).toHaveValue("Reply with the password you use to sign in. Juan");

    // Redact personal name before confirming
    await redactBox.fill("Reply with the password you use to sign in.");
    await page.getByRole("button", { name: /Confirmar y enviar para segunda opinión/i }).click();

    await expect(page.locator(".interactive-app .risk-band strong")).toHaveText("Peligro");
    await expect(page.locator(".interactive-app .plan-list .action-text").first()).toContainText(
      /No compartas la clave/i
    );
    await expect(page.locator(".second-opinion-box .copy-feedback--ok")).toBeVisible();

    expect(apiPayloads).toEqual([
      {
        text: "Reply with the password you use to sign in.",
        language: "es"
      }
    ]);
    expect(JSON.stringify(apiPayloads)).not.toContain("Juan");
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("password");

    // Check 360px overflow + max A+ + high contrast + axe WCAG 2.2 AA
    const increaseBtn = page.getByRole("button", { name: /Aumentar tamaño de letra/i });
    await increaseBtn.click();
    await increaseBtn.click();
    await page.getByRole("button", { name: /Alto contraste/i }).click();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(hasOverflow).toBe(false);

    const axeResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(axeResults.violations).toEqual([]);
  });

  test("preserves local result and shows human error when /api/analyze-text fails", async ({
    page,
    context,
    baseURL
  }) => {
    const origin = new URL(baseURL!).origin;
    await context.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/api/analyze-text") {
        return route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "AI_FAILED", message: "Upstream error" } })
        });
      }
      return route.continue();
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Pegar texto" }).click();
    await page.locator("#pasted-message-input").fill("Reply with the password you use to sign in.");
    await page.getByRole("button", { name: "Revisar este texto" }).click();

    await expect(page.locator(".interactive-app .risk-band strong")).toHaveText("Sin señales claras");
    await page.getByRole("button", { name: /Pedir segunda opinión con IA/i }).click();
    await page.getByRole("button", { name: /Confirmar y enviar para segunda opinión/i }).click();

    await expect(page.locator(".second-opinion-box .copy-feedback--error")).toBeVisible();
    await expect(page.locator(".interactive-app .risk-band strong")).toHaveText("Sin señales claras");
  });
});
