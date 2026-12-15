import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectZeroAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

async function expectAccessibleStructure(page: Page) {
  await expect(page.locator(".site-header")).toHaveCount(1);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.locator(".interactive-app footer.site-footer")).toHaveCount(1);
  await expect(page.locator(".interactive-app h1")).toHaveCount(1);
  await expect(page.locator('[aria-live="polite"]')).toHaveCount(1);
}

async function expectNoOverflowAndLargeTargets(page: Page) {
  const metrics = await page.evaluate(() => {
    const scrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;
    const controls = [
      ...document.querySelectorAll("button, input:not([hidden]), select, textarea")
    ];
    const smallControls = controls
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        };
      })
      .filter((c) => c.width > 0 && c.height > 0 && (c.width < 48 || c.height < 48));

    return { scrollWidth, innerWidth, smallControls };
  });

  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
  expect(metrics.smallControls).toEqual([]);
}

test.describe("Clara accessible E2E flows", () => {
  test("shows all 3 fictional preset results in ES and EN", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    await expect(page.locator("#main-heading")).toHaveText("SMS de cuenta bloqueada");
    await expect(page.locator(".interactive-app").getByText("Peligro", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Qué hacer ahora" })).toBeVisible();
    await page.getByRole("button", { name: "Revisar otro mensaje" }).click();
    await page.getByRole("button", { name: /Aviso de paquete retenido/i }).click();
    await expect(page.locator(".interactive-app").getByText("Cuidado", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Revisar otro mensaje" }).click();
    await page.getByRole("button", { name: /Turno médico de prueba/i }).click();
    await expect(page.locator(".interactive-app").getByText("Sin señales claras", { exact: true })).toBeVisible();
    await expect(page.locator(".risk-band").getByText("Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje.")).toBeVisible();
    await page.getByRole("button", { name: /^EN · English$/i }).click();
    await expect(page.locator(".interactive-app").getByText("No clear warning signs", { exact: true })).toBeVisible();
    await expect(page.locator(".risk-band").getByText("This does not confirm authenticity. Verify through an official channel you already know, independently of the message.")).toBeVisible();
    await expect(page.getByLabel(/^Appointment date$/i)).toHaveCount(0);
  });

  test("replaces the medium-risk tailored plan for each optional answer", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Aviso de paquete retenido/i }).click();
    const plan = page.locator(".adjusted-guidance");
    await expect(plan).toHaveCount(0);
    const choices = [
      { button: "No esperaba este mensaje", heading: "Pasos si no lo esperabas", steps: [
        "Ignora el mensaje: no respondas ni abras ningún enlace.",
        "Borra el aviso de tu teléfono o correo para evitar tocarlo por error.",
        "Bloquea el número o remitente si sigue insistiendo."
      ] },
      { button: "Sí, esperaba un aviso o envío parecido", heading: "Pasos si sí esperabas algo parecido", steps: [
        "No uses el enlace ni el teléfono que figura en este aviso.",
        "Abre directamente la app o el sitio oficial donde hiciste la compra o trámite.",
        "Revisa el estado real desde allí o llama al teléfono impreso en tu comprobante."
      ] },
      { button: "No sé", heading: "Pasos si tienes dudas", steps: [
        "Frena por ahora: no toques enlaces ni hagas ningún pago.",
        "Consulta antes con un familiar o una persona de confianza.",
        "Si decides verificar, busca el canal oficial por fuera de este mensaje."
      ] }
    ];
    for (const choice of choices) {
      await page.getByRole("button", { name: choice.button, exact: true }).click();
      await expect(page.getByRole("button", { name: choice.button, exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect(plan).toHaveCount(1);
      await expect(plan.getByText(choice.heading, { exact: true })).toBeVisible();
      await expect(plan.locator("li")).toHaveText(choice.steps);
      for (const other of choices.filter((item) => item !== choice)) {
        await expect(plan.getByText(other.heading, { exact: true })).toHaveCount(0);
      }
    }
  });

  test("prioritizes visible recovery actions for a synthetic high-risk message", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Pegar texto" }).click();
    await page.getByLabel(/Pega aquí el texto/i).fill("Urgente: cuenta bloqueada. Ingrese su clave en bit.ly/prueba");
    await page.getByRole("button", { name: "Revisar este texto" }).click();
    await expect(page.locator(".interactive-app").getByText("Peligro", { exact: true })).toBeVisible();
    const recovery = page.getByRole("region", { name: "¿Ya entraste al enlace, diste datos o pagaste?" });
    await expect(recovery).toBeVisible();
    for (const action of [
      "No ingreses más datos ni descargues nada.",
      "Cambia la contraseña desde la aplicación o web oficial.",
      "Contacta a tu banco por un número oficial y consulta cómo proteger tu tarjeta."
    ]) await expect(recovery.getByText(action, { exact: true })).toBeVisible();
    const generalHeading = page.getByRole("heading", { name: "Qué hacer ahora" });
    await expect(generalHeading).toBeVisible();
    expect(await recovery.evaluate((element, heading) => Boolean(element.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING), await generalHeading.elementHandle())).toBe(true);
  });

  test("keeps the result when using the in-page heading links and still allows browser Back", async ({ page }) => {
    await page.goto("/");
    const heading = page.getByRole("main").getByRole("heading", { level: 1 });
    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    await expect(heading).toHaveText("SMS de cuenta bloqueada");
    const resultUrl = page.url();

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.getByRole("link", { name: "Volver arriba" }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(heading).toHaveText("SMS de cuenta bloqueada");
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(page).toHaveURL(resultUrl);

    await page.getByRole("link", { name: "Saltar al contenido principal" }).press("Enter");
    await expect(heading).toHaveText("SMS de cuenta bloqueada");
    await expect(heading).toBeFocused();
    await expect(page).toHaveURL(resultUrl);

    await page.goBack();
    await expect(heading).toHaveText(/¿Recibiste un mensaje o aviso dudoso\?/);
    await expect(heading).toBeFocused();
  });

  test("supports keyboard-only navigation, heading focus, and visible focus outlines", async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => { document.documentElement.dataset.printCalled = "yes"; };
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { document.documentElement.dataset.copied = "yes"; } }, configurable: true });
    });
    await page.goto("/");
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : "none")).not.toBe("none");
    await page.getByRole("button", { name: /Aviso de paquete retenido/i }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("main-heading");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "No esperaba este mensaje" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main").getByText("Pasos si no lo esperabas", { exact: true })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Sí, esperaba un aviso o envío parecido" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "No sé" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByText("Ver señales y mensaje")).toBeFocused();
    expect(await page.evaluate(() => document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : "none")).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(page.locator("details").first()).toHaveAttribute("open", "");
    await page.keyboard.press("Tab");
    await expect(page.getByText("No entiendo esto")).toBeFocused();
    expect(await page.evaluate(() => document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : "none")).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(page.getByText(/direcciones inventadas como envio-rapido\.info/i)).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Escuchar la guía" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /0,8×/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /^1×/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /1,25×/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Guardar esta guía (PDF)" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-print-called", "yes");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Copiar pasos" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-copied", "yes");
    await expect(page.getByText("Pasos copiados.")).toBeVisible();
    await page.getByRole("button", { name: /^Volver al inicio$/i }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("main-heading");
  });

  test("persists black/yellow high contrast across reload and passes WCAG 2.2 AA axe-core", async ({ page }) => {
    await page.goto("/");
    await expectAccessibleStructure(page);
    await expectZeroAxeViolations(page);
    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    await expectAccessibleStructure(page);
    await expectZeroAxeViolations(page);
    await page.getByRole("button", { name: "Revisar otro mensaje" }).click();
    await page.getByRole("button", { name: /Alto contraste/i }).click();
    await page.reload({ waitUntil: "networkidle" });
    const hcState = await page.evaluate(() => {
      const btn = document.querySelector(".btn-primary");
      return { stored: localStorage.getItem("clara:highContrast"), themeAttr: document.documentElement.getAttribute("data-theme"),
        bodyBg: getComputedStyle(document.body).backgroundColor, btnBg: btn ? getComputedStyle(btn).backgroundColor : null,
        btnColor: btn ? getComputedStyle(btn).color : null };
    });
    expect(hcState).toEqual({ stored: "true", themeAttr: "high-contrast", bodyBg: "rgb(0, 0, 0)", btnBg: "rgb(250, 204, 21)", btnColor: "rgb(0, 0, 0)" });
    await expectZeroAxeViolations(page);
    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    const resultHcState = await page.evaluate(() => {
      const btn = document.querySelector(".btn-primary");
      const risk = document.querySelector(".risk-band--high");
      return {
        btnBg: btn ? getComputedStyle(btn).backgroundColor : null,
        btnColor: btn ? getComputedStyle(btn).color : null,
        riskBg: risk ? getComputedStyle(risk).backgroundColor : null
      };
    });
    expect(resultHcState).toEqual({
      btnBg: "rgb(250, 204, 21)",
      btnColor: "rgb(0, 0, 0)",
      riskBg: "rgb(0, 0, 0)"
    });
    await expectZeroAxeViolations(page);
  });

  test("reflows cleanly at 360px with max A+ font size and >= 48px targets", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    const incBtn = page.getByRole("button", { name: /A\+/i });
    await incBtn.click();
    await incBtn.click();
    await expect(page.locator("html")).toHaveAttribute("data-font-scale", "2");
    await expectNoOverflowAndLargeTargets(page);
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    }
    await page.getByRole("button", { name: /Aviso de paquete retenido/i }).click();
    await page.getByRole("button", { name: "No esperaba este mensaje" }).click();
    await expectNoOverflowAndLargeTargets(page);
  });

  test("analyzes pasted text locally and shows the result", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Pegar texto" }).click();
    await page.getByLabel(/Pega aquí el texto/i).fill("Urgente: cuenta bloqueada en 2 horas. Ingrese su clave en bit.ly/prueba");
    await page.getByRole("button", { name: "Revisar este texto" }).click();
    await expect(page.locator(".interactive-app").getByText("Peligro", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Qué hacer ahora" })).toBeVisible();
    await page.locator("summary").filter({ hasText: /^Ver señales y mensaje$/ }).click();
    await expect(page.locator("mark").filter({ hasText: "bit.ly/prueba" })).toBeVisible();
  });

  test("exposes a meta description and a crawlable robots.txt (Lighthouse SEO)", async ({
    page,
    request
  }) => {
    await page.goto("/");
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description?.trim().length ?? 0).toBeGreaterThanOrEqual(50);

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(robots.headers()["content-type"]).toContain("text/plain");
    const body = await robots.text();
    expect(body).toMatch(/^User-agent: \*$/m);
    expect(body).toMatch(/^Allow: \/$/m);
  });
});
