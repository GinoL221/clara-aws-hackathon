import { expect, test, type Page } from "@playwright/test";

const marker = "PRIVATE_SYNTHETIC_MARKER";
const words = {
  es: {
    label: "Sin señales claras",
    disclaimer: "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje.",
    paste: "Pegar texto", submit: "Revisar este texto", preset: /Turno médico de prueba/i,
    photo: "Enviar foto para revisar", listen: "Escuchar la guía", copy: "Copiar pasos"
  },
  en: {
    label: "No clear warning signs",
    disclaimer: "This does not confirm authenticity. Verify through an official channel you already know, independently of the message.",
    paste: "Paste text", submit: "Check this text", preset: /Sample medical appointment/i,
    photo: "Send photo for review", listen: "Listen to the guide", copy: "Copy steps"
  }
} as const;

async function checkVerdict(page: Page, language: keyof typeof words) {
  const band = page.locator(".interactive-app .risk-band");
  await expect(band.locator("strong")).toHaveText(words[language].label);
  await expect(band.locator("p")).toHaveText(words[language].disclaimer);
}

for (const language of ["es", "en"] as const) {
  for (const source of ["paste", "preset", "photo"] as const) {
    test(`${language}: low ${source} gives limited, independently verifiable guidance`, async ({ page, context, baseURL }) => {
      const origin = new URL(baseURL!).origin;
      expect(["127.0.0.1", "localhost", "[::1]"]).toContain(new URL(baseURL!).hostname);
      let speech: { text: string; language: string } | undefined;
      let analysisCalls = 0;
      await context.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === "/api/speak") {
          speech = route.request().postDataJSON();
          return route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
        }
        if (url.pathname === "/api/analyze-document") {
          analysisCalls++;
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
            id: "synthetic-photo", sourceType: "upload", language, title: marker,
            summary: marker, riskLevel: "low", riskSummary: marker, redFlags: [], detectedDomains: [],
            recommendedActions: [marker], checklistRequirements: [], steps: [],
            photoEvidence: { signalCodes: [], flaggedDomains: [] }
          }) });
        }
        return route.continue();
      });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
          writeText: async (text: string) => { document.documentElement.dataset.copiedGuide = text; }
        } });
      });
      await page.goto("/");
      if (language === "en") await page.getByRole("button", { name: /^EN · English$/ }).click();
      if (source === "paste") {
        await page.getByRole("button", { name: words[language].paste }).click();
        await page.locator("#pasted-message-input").fill(`The library is open today. ${marker}`);
        await page.getByRole("button", { name: words[language].submit }).click();
        expect(analysisCalls).toBe(0);
      } else if (source === "preset") {
        await page.getByRole("button", { name: words[language].preset }).click();
      } else {
        const file = decodeURIComponent(new URL("./fixtures/turno-medico-sintetico.png", import.meta.url).pathname);
        await page.locator('input[type="file"]').setInputFiles(file);
        await page.getByRole("button", { name: words[language].photo }).click();
        await expect.poll(() => analysisCalls).toBe(1);
      }
      await checkVerdict(page, language);
      if (source === "paste") {
        const actions = await page.locator(".plan-list").innerText();
        expect(actions).not.toMatch(/turno|trámite|appointment|procedure/i);
      }
      await page.getByRole("button", { name: words[language].listen }).click();
      await expect.poll(() => speech?.text).toBeTruthy();
      expect(speech!.language).toBe(language);
      expect(speech!.text).toContain(words[language].label);
      expect(speech!.text).toContain(words[language].disclaimer);
      expect(speech!.text).not.toContain(marker);
      await page.getByRole("button", { name: words[language].copy }).click();
      const copied = await page.locator("html").getAttribute("data-copied-guide");
      expect(copied).toContain(words[language].disclaimer);
      expect(copied).not.toContain(marker);
      const printed = await page.locator("article.print-guide").innerText();
      expect(printed).toContain(words[language].disclaimer);
      expect(printed).not.toContain(marker);
    });
  }
}
