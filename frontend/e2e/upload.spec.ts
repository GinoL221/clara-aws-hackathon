import { expect, test, type Page } from "@playwright/test";

const IS_LIVE_API =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.PLAYWRIGHT_LIVE_API === "1";

function fixturePath(name: string): string {
  return decodeURIComponent(new URL(`./fixtures/${name}`, import.meta.url).pathname);
}

async function walkDynamicStepsToPlan(page: Page) {
  for (let guard = 0; guard < 12; guard += 1) {
    const heading = (await page.locator("#main-heading").textContent())?.trim();
    if (heading === "Qué hacer ahora") {
      return;
    }

    const select = page.locator("select.field-control");
    if ((await select.count()) > 0) {
      await select.selectOption({ index: 1 });
    } else {
      const dateInput = page.locator('input.field-control[type="date"]');
      if ((await dateInput.count()) > 0) {
        await dateInput.fill("2026-12-22");
      } else {
        const textInput = page.locator('input.field-control[type="text"]');
        if ((await textInput.count()) > 0) {
          await textInput.fill("Dato de prueba");
        } else {
          const checkbox = page.locator('.checkbox-row input[type="checkbox"]');
          if ((await checkbox.count()) > 0) {
            await checkbox.check();
          }
        }
      }
    }

    const toPlanBtn = page.getByRole("button", { name: "Siguiente: qué hacer ahora" });
    if ((await toPlanBtn.count()) > 0) {
      await toPlanBtn.click();
    } else {
      await page.getByRole("button", { name: "Siguiente paso" }).click();
    }
  }

  throw new Error("Exceeded max step transitions while walking to action plan");
}

test.describe("Clara photo upload and OCR pipeline", () => {
  test("resizes PNG upload and completes full 4-stage flow (mocked API)", async ({ page }) => {
    let capturedBody: { imageBase64?: string; mimeType?: string; language?: string } = {};

    await page.route("**/api/analyze-document", async (route) => {
      capturedBody = route.request().postDataJSON() as typeof capturedBody;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "upload-mock-1",
          sourceType: "upload",
          language: "es",
          title: "SMS bancario sospechoso",
          summary: "El texto capturado pide entrar a un enlace acortado y confirmar tu PIN.",
          riskLevel: "high",
          riskSummary: "Riesgo alto por enlace acortado, urgencia y pedido de PIN.",
          redFlags: [
            "Enlace acortado oculta el destino real (bit.ly)",
            "Pide claves o PIN por mensaje"
          ],
          detectedDomains: ["bit.ly"],
          recommendedActions: [
            "No abras bit.ly/c-banco ni ingreses tu PIN.",
            "Llama al número impreso en tu tarjeta bancaria."
          ],
          checklistRequirements: ["Teléfono oficial de tu tarjeta"],
          steps: [
            {
              id: "u1",
              kind: "info",
              title: "Por qué frenar antes de actuar",
              plainExplanation: "Tu banco nunca pide confirmar el PIN en un enlace de SMS.",
              alertText: "No toques el enlace."
            },
            {
              id: "u2",
              kind: "input",
              title: "Confirma tu situación",
              plainExplanation: "Anota si ya tocaste el enlace para incluirlo en tu hoja.",
              field: {
                name: "clickedLink",
                label: "¿Tocaste el enlace del mensaje?",
                inputType: "select",
                options: ["No toqué el enlace", "Sí, ya lo toqué"],
                required: true,
                validationHint: "Elige una opción para continuar."
              }
            }
          ]
        })
      });
    });

    await page.goto("/");
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(fixturePath("sms-estafa-sintetico.png"));

    await expect(page.locator("#main-heading")).toHaveText("SMS bancario sospechoso");
    expect(capturedBody.language).toBe("es");
    expect(["image/png", "image/jpeg"]).toContain(capturedBody.mimeType);
    expect((capturedBody.imageBase64 ?? "").length).toBeGreaterThan(100);
    const decodedBytes = Math.floor(((capturedBody.imageBase64 ?? "").length * 3) / 4);
    expect(decodedBytes).toBeLessThanOrEqual(3 * 1024 * 1024);

    await expect(page.getByText("Riesgo alto")).toBeVisible();
    await expect(page.getByText("bit.ly", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Siguiente: explicación" }).click();
    await expect(page.locator("#main-heading")).toHaveText("Por qué frenar antes de actuar");
    await walkDynamicStepsToPlan(page);
    await expect(page.locator("#main-heading")).toHaveText("Qué hacer ahora");
  });

  test("rejects unsupported non-image files with a human message", async ({ page }) => {
    let apiCalled = false;
    await page.route("**/api/analyze-document", async (route) => {
      apiCalled = true;
      await route.abort();
    });

    await page.goto("/");
    await page.locator('input[type="file"]').setInputFiles(fixturePath("documento-sintetico.pdf"));

    await expect(page.getByRole("alert")).toContainText(
      "Solo se aceptan fotos en formato JPG o PNG."
    );
    expect(apiCalled).toBe(false);
  });

  test.describe("Live AWS Textract + scamRules + Bedrock uploads (O-03)", () => {
    test.skip(!IS_LIVE_API, "Set PLAYWRIGHT_LIVE_API=1 to run live AWS OCR+Bedrock tests");

    test("analyzes synthetic scam SMS image via Textract + Bedrock in <= 20s", async ({
      page
    }) => {
      await page.goto("/");
      const startedAt = Date.now();
      await page.locator('input[type="file"]').setInputFiles(fixturePath("sms-estafa-sintetico.png"));

      await expect(page.getByRole("button", { name: "Siguiente: explicación" })).toBeVisible({
        timeout: 20_000
      });
      const elapsedMs = Date.now() - startedAt;
      console.log(`LIVE_UPLOAD_MS sms-estafa-sintetico: ${elapsedMs}`);
      expect(elapsedMs).toBeLessThanOrEqual(20_000);

      await expect(page.getByText("Riesgo alto")).toBeVisible();
      await expect(page.getByText(/bit\.ly/i).first()).toBeVisible();

      await page.getByRole("button", { name: "Siguiente: explicación" }).click();
      await walkDynamicStepsToPlan(page);
      await expect(page.locator("#main-heading")).toHaveText("Qué hacer ahora");
    });

    test("analyzes synthetic routine medical appointment image via Textract + Bedrock in <= 20s", async ({
      page
    }) => {
      await page.goto("/");
      const startedAt = Date.now();
      await page
        .locator('input[type="file"]')
        .setInputFiles(fixturePath("turno-medico-sintetico.png"));

      await expect(page.getByRole("button", { name: "Siguiente: explicación" })).toBeVisible({
        timeout: 20_000
      });
      const elapsedMs = Date.now() - startedAt;
      console.log(`LIVE_UPLOAD_MS turno-medico-sintetico: ${elapsedMs}`);
      expect(elapsedMs).toBeLessThanOrEqual(20_000);

      await expect(page.getByText("Trámite habitual")).toBeVisible();
      await expect(
        page.getByText(
          "No encontramos señales de alerta en este mensaje. Si tienes dudas, verifica por un canal oficial."
        )
      ).toBeVisible();

      await page.getByRole("button", { name: "Siguiente: explicación" }).click();
      await walkDynamicStepsToPlan(page);
      await expect(page.locator("#main-heading")).toHaveText("Qué hacer ahora");
    });

    test("analyzes synthetic held-parcel image via Textract + Bedrock in <= 20s", async ({
      page
    }) => {
      await page.goto("/");
      const startedAt = Date.now();
      await page.locator('input[type="file"]').setInputFiles(fixturePath("paquete-sintetico.png"));

      await expect(page.getByRole("button", { name: "Siguiente: explicación" })).toBeVisible({
        timeout: 20_000
      });
      const elapsedMs = Date.now() - startedAt;
      console.log(`LIVE_UPLOAD_MS paquete-sintetico: ${elapsedMs}`);
      expect(elapsedMs).toBeLessThanOrEqual(20_000);

      await expect(page.getByText(/Riesgo alto|Revisar con cuidado/).first()).toBeVisible();
      await expect(page.getByText(/rapido\.info/i).first()).toBeVisible();

      await page.getByRole("button", { name: "Siguiente: explicación" }).click();
      await walkDynamicStepsToPlan(page);
      await expect(page.locator("#main-heading")).toHaveText("Qué hacer ahora");
    });
  });
});
