import { expect, test } from "@playwright/test";

const filler = "En la biblioteca hay libros para consultar. ".repeat(100).slice(0, 3999) + " ";
const request = "Entregá tu PIN.";
const controls = [request + " " + filler.trimEnd(), filler + request] as const;

for (const language of ["es", "en"] as const) {
  const labels = language === "es"
    ? { open: "Pegar texto", submit: "Revisar este texto", empty: "Falta pegar o escribir un mensaje para poder revisarlo.", limit: "El límite es de 4.000 caracteres. Sobra 1 carácter. Revisa el texto por partes.", control: "El límite es de 4.000 caracteres. Sobran 15 caracteres. Revisa el texto por partes." }
    : { open: "Paste text", submit: "Check this text", empty: "Please paste or type a message first.", limit: "The limit is 4,000 characters. 1 character over the limit. Check the text in sections.", control: "The limit is 4,000 characters. 15 characters over the limit. Check the text in sections." };

  test.describe(language, () => {
    test.beforeEach(async ({ page, context, baseURL }) => {
      test.skip(!baseURL || !["127.0.0.1", "localhost", "[::1]"].includes(new URL(baseURL).hostname), "Local-only: paste-limit tests must not navigate to an external service.");
      await context.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (route.request().method() === "GET" && url.origin === new URL(baseURL!).origin) await route.continue();
        else await route.abort();
      });
      await page.goto("/");
      if (language === "en") await page.getByRole("button", { name: /EN · English/ }).click();
      await page.getByRole("button", { name: labels.open }).click();
    });

    for (const length of [3999, 4000]) {
      test(`accepts ${length} characters locally`, async ({ page }) => {
        const requests: string[] = [];
        page.on("request", req => requests.push(`${req.method()} ${req.url()}`));
        const text = "a".repeat(length - 4) + " PIN";
        await page.locator("#pasted-message-input").fill(text);
        await page.getByRole("button", { name: labels.submit }).click();
        await expect(page.locator(".interactive-app .risk-band strong")).toHaveText(language === "es" ? "Peligro" : "Danger");
        expect(requests).toEqual([]);
        expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(text);
      });
    }

    for (const [name, text, error] of [
      ["4001", "a".repeat(4001), labels.limit],
      ["control leading", controls[0], labels.control],
      ["control trailing", controls[1], labels.control]
    ] as const) {
      test(`rejects ${name}, preserves text, then accepts correction`, async ({ page }) => {
        const requests: string[] = [];
        page.on("request", req => requests.push(`${req.method()} ${req.url()}`));
        const field = page.locator("#pasted-message-input");
        const storage = await page.evaluate(() => JSON.stringify(localStorage));
        await field.fill(text);
        await page.getByRole("button", { name: labels.submit }).click();
        await expect(field).toHaveValue(text);
        await expect(field).toBeFocused();
        await expect(field).toHaveAttribute("aria-invalid", "true");
        await expect(field).toHaveAttribute("aria-describedby", /pasted-message-error/);
        await expect(page.locator("#pasted-message-error")).toHaveText(error);
        await expect(page.locator(".interactive-app .risk-band")).toHaveCount(0);
        expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(storage);
        expect(requests).toEqual([]);
        await field.fill("PIN");
        await expect(field).toHaveAttribute("aria-invalid", "false");
        await page.getByRole("button", { name: labels.submit }).click();
        await expect(page.locator(".interactive-app .risk-band strong")).toHaveText(language === "es" ? "Peligro" : "Danger");
        expect(requests).toEqual([]);
      });
    }

    test("retains empty validation", async ({ page }) => {
      await page.getByRole("button", { name: labels.submit }).click();
      await expect(page.locator("#pasted-message-error")).toHaveText(labels.empty);
      await expect(page.locator("#pasted-message-input")).toBeFocused();
      await expect(page.locator(".interactive-app .risk-band")).toHaveCount(0);
    });
  });
}
