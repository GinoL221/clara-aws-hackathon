import { expect, test } from "@playwright/test";

const IS_LIVE_API =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.PLAYWRIGHT_LIVE_API === "1";

function fixturePath(name: string): string {
  return decodeURIComponent(new URL(`./fixtures/${name}`, import.meta.url).pathname);
}

test.describe("Clara photo upload and OCR pipeline", () => {
  test("asks for confirmation before sending a photo and allows cancellation", async ({ page }) => {
    let requests = 0;
    await page.addInitScript(() => {
      const revoke = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = (url) => {
        document.documentElement.dataset.revokedPreviews = String(Number(document.documentElement.dataset.revokedPreviews || 0) + 1);
        revoke(url);
      };
    });
    await page.route("**/api/analyze-document", async (route) => {
      requests += 1;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
        id: "synthetic", sourceType: "upload", language: "es", title: "Mensaje de prueba",
        summary: "Prueba", riskLevel: "high", riskSummary: "Prueba", redFlags: [],
        detectedDomains: [], recommendedActions: [], checklistRequirements: [], steps: []
      }) });
    });

    await page.goto("/");
    await page.locator('input[type="file"]').setInputFiles(fixturePath("sms-estafa-sintetico.png"));
    await expect(page.getByRole("img", { name: /vista previa/i })).toBeVisible();
    await expect(page.getByText(/Amazon Bedrock/i)).toBeVisible();
    await expect(page.getByText(/tapa.*datos/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /enviar foto/i })).toBeFocused();
    expect(requests).toBe(0);
    await page.getByRole("button", { name: /cancelar/i }).click();
    await expect(page.getByRole("img", { name: /vista previa/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Elegir foto" })).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("data-revoked-previews", "1");
    expect(requests).toBe(0);
    await page.locator('input[type="file"]').setInputFiles(fixturePath("sms-estafa-sintetico.png"));
    await page.getByRole("button", { name: /enviar foto/i }).click();
    await expect(page.locator("#main-heading")).toHaveText("Resultado de la foto");
    await expect.poll(() => requests).toBe(1);
    await expect(page.locator("html")).toHaveAttribute("data-revoked-previews", "2");
  });

  test("resizes PNG upload and shows the result (mocked API)", async ({ page }) => {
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
          photoEvidence: {
            signalCodes: ["URL_SHORTENER", "SENSITIVE_DATA_REQUEST"],
            flaggedDomains: ["bit.ly"]
          },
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
    await page.getByRole("button", { name: /enviar foto/i }).click();

    await expect(page.locator("#main-heading")).toHaveText("Resultado de la foto");
    expect(capturedBody.language).toBe("es");
    expect(["image/png", "image/jpeg"]).toContain(capturedBody.mimeType);
    expect((capturedBody.imageBase64 ?? "").length).toBeGreaterThan(100);
    const decodedBytes = Math.floor(((capturedBody.imageBase64 ?? "").length * 3) / 4);
    expect(decodedBytes).toBeLessThanOrEqual(3 * 1024 * 1024);

    await expect(page.locator(".interactive-app").getByText("Peligro", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Qué hacer ahora" })).toBeVisible();
    await expect(page.getByText("Por qué frenar antes de actuar")).toHaveCount(0);
    await expect(page.getByText("No abras bit.ly/c-banco ni ingreses tu PIN.")).toHaveCount(0);
    await expect(page.getByLabel("¿Tocaste el enlace del mensaje?")).toHaveCount(0);
    await page.locator("summary").filter({ hasText: /^Ver señales encontradas$/ }).click();
    await expect(page.locator("details.result-details").getByText("bit.ly")).toBeVisible();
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

      await page.getByRole("button", { name: /enviar foto/i }).click();
      await expect(page.getByRole("heading", { name: "Qué hacer ahora" })).toBeVisible({
        timeout: 20_000
      });
      const elapsedMs = Date.now() - startedAt;
      console.log(`LIVE_UPLOAD_MS sms-estafa-sintetico: ${elapsedMs}`);
      expect(elapsedMs).toBeLessThanOrEqual(20_000);

      await expect(page.locator(".interactive-app").getByText("Peligro", { exact: true })).toBeVisible();
    });

    test("analyzes synthetic routine medical appointment image via Textract + Bedrock in <= 20s", async ({
      page
    }) => {
      await page.goto("/");
      const startedAt = Date.now();
      await page
        .locator('input[type="file"]')
        .setInputFiles(fixturePath("turno-medico-sintetico.png"));

      await page.getByRole("button", { name: /enviar foto/i }).click();
      await expect(page.getByRole("heading", { name: "Qué hacer ahora" })).toBeVisible({
        timeout: 20_000
      });
      const elapsedMs = Date.now() - startedAt;
      console.log(`LIVE_UPLOAD_MS turno-medico-sintetico: ${elapsedMs}`);
      expect(elapsedMs).toBeLessThanOrEqual(20_000);

      await expect(page.locator(".interactive-app").getByText("Sin señales claras", { exact: true })).toBeVisible();
      await expect(page.locator(".risk-band").getByText("Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje.")).toBeVisible();
    });

    test("analyzes synthetic held-parcel image via Textract + Bedrock in <= 20s", async ({
      page
    }) => {
      await page.goto("/");
      const startedAt = Date.now();
      await page.locator('input[type="file"]').setInputFiles(fixturePath("paquete-sintetico.png"));

      await page.getByRole("button", { name: /enviar foto/i }).click();
      await expect(page.getByRole("heading", { name: "Qué hacer ahora" })).toBeVisible({
        timeout: 20_000
      });
      const elapsedMs = Date.now() - startedAt;
      console.log(`LIVE_UPLOAD_MS paquete-sintetico: ${elapsedMs}`);
      expect(elapsedMs).toBeLessThanOrEqual(20_000);

      await expect(page.getByText(/Peligro|Cuidado/).first()).toBeVisible();
    });
  });
});
