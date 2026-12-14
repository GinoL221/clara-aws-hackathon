import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectZeroAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

async function expectAccessibleStructure(page: Page) {
  await expect(page.locator("header")).toHaveCount(1);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCount(1);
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
  test("completes all 3 fictional presets (ES & EN) with both comp corrections", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#main-heading")).toContainText(/Sube una foto o pega un mensaje/i);

    // 1. SMS de cuenta bloqueada + Comp Correction #1 (Step 2 -> Step 3)
    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    await expect(page.locator("#main-heading")).toHaveText("SMS de cuenta bloqueada");

    const step2Next = page.getByRole("button", { name: "Siguiente: explicación" });
    await expect(step2Next).toBeVisible();
    await step2Next.click();

    await expect(page.locator("#main-heading")).toHaveText("Qué significa este mensaje");
    await page.getByRole("button", { name: "Siguiente paso" }).click();

    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).click();
    await expect(
      page.getByText("Elige una opción para preparar tu plan de acción.", { exact: true })
    ).toBeVisible();

    await page
      .getByLabel(/¿Llegaste a abrir el enlace/i)
      .selectOption("Todavía no abrí el enlace ni compartí mi PIN");
    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).click();

    await expect(page.locator("#main-heading")).toHaveText("Qué hacer ahora");
    await expect(page.getByText("Todavía no abrí el enlace ni compartí mi PIN")).toBeVisible();

    // 2. Aviso de paquete retenido
    await page.getByRole("button", { name: "Revisar otro mensaje" }).click();
    await page.getByRole("button", { name: /Aviso de paquete retenido/i }).click();
    await expect(page.getByText("Revisar con cuidado")).toBeVisible();
    await page.getByRole("button", { name: "Siguiente: explicación" }).click();
    await page.getByRole("button", { name: "Siguiente paso" }).click();
    await page
      .getByLabel(/¿Esperabas algún paquete esta semana\?/i)
      .selectOption("No esperaba ningún paquete");
    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).click();
    await expect(page.getByText("No esperaba ningún paquete")).toBeVisible();

    // 3. Turno médico de prueba + Comp Correction #2 + EN toggle
    await page.getByRole("button", { name: "Revisar otro mensaje" }).click();
    await page.getByRole("button", { name: /Turno médico de prueba/i }).click();

    await expect(page.getByText("Trámite habitual")).toBeVisible();
    await expect(
      page.getByText(
        "No encontramos señales de alerta en este mensaje. Si tienes dudas, verifica por un canal oficial."
      )
    ).toBeVisible();

    await page.getByRole("button", { name: /^EN · English$/i }).click();
    await expect(page.getByText("Routine procedure")).toBeVisible();
    await expect(
      page.getByText(
        "We did not find warning signs in this message. If you have any doubts, verify through an official channel."
      )
    ).toBeVisible();

    await page.getByRole("button", { name: "Next: explanation" }).click();
    await page.getByRole("button", { name: "Next step" }).click();
    await page.getByLabel(/^Appointment date$/i).fill("2026-12-22");
    await page.getByRole("button", { name: "Next step" }).click();
    await page.getByRole("button", { name: "Next: what to do now" }).click();

    await expect(page.locator("#main-heading")).toHaveText("What to do now");
    await expect(page.getByText("2026-12-22")).toBeVisible();
  });

  test("supports keyboard-only navigation, #main-heading focus, and visible focus outlines", async ({
    page
  }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");
    const firstFocusOutline = await page.evaluate(() => {
      const el = document.activeElement;
      return el ? getComputedStyle(el).outlineStyle : "none";
    });
    expect(firstFocusOutline).not.toBe("none");

    const smsCard = page.getByRole("button", { name: /SMS de cuenta bloqueada/i });
    await smsCard.focus();
    await page.keyboard.press("Enter");

    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("main-heading");

    await page.getByRole("button", { name: "Siguiente: explicación" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("main-heading");

    await page.getByRole("button", { name: "Siguiente paso" }).focus();
    await page.keyboard.press("Enter");

    // Failed submit must focus the invalid field
    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe("SELECT");
  });

  test("persists black/yellow high contrast across reload and passes WCAG 2.2 AA axe-core", async ({
    page
  }) => {
    await page.goto("/");
    await expectAccessibleStructure(page);
    await expectZeroAxeViolations(page);

    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    await expectAccessibleStructure(page);
    await expectZeroAxeViolations(page);

    await page.getByRole("button", { name: "Siguiente: explicación" }).click();
    await expectAccessibleStructure(page);
    await expectZeroAxeViolations(page);

    await page.getByRole("button", { name: "Siguiente paso" }).click();
    await page
      .getByLabel(/¿Llegaste a abrir el enlace/i)
      .selectOption("Todavía no abrí el enlace ni compartí mi PIN");
    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).click();
    await expectAccessibleStructure(page);
    await expectZeroAxeViolations(page);

    // Enable High Contrast, reload, and verify persistence + palette + axe
    await page.getByRole("button", { name: "Revisar otro mensaje" }).click();
    await page.getByRole("button", { name: /Alto contraste/i }).click();
    await page.reload({ waitUntil: "networkidle" });

    const hcState = await page.evaluate(() => {
      const btn = document.querySelector(".btn-primary");
      return {
        stored: window.localStorage.getItem("clara:highContrast"),
        themeAttr: document.documentElement.getAttribute("data-theme"),
        bodyBg: getComputedStyle(document.body).backgroundColor,
        btnBg: btn ? getComputedStyle(btn).backgroundColor : null,
        btnColor: btn ? getComputedStyle(btn).color : null
      };
    });
    expect(hcState.stored).toBe("true");
    expect(hcState.themeAttr).toBe("high-contrast");
    expect(hcState.bodyBg).toBe("rgb(0, 0, 0)");
    expect(hcState.btnBg).toBe("rgb(250, 204, 21)");
    expect(hcState.btnColor).toBe("rgb(0, 0, 0)");

    await expectZeroAxeViolations(page);
    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    await expectZeroAxeViolations(page);
    await page.getByRole("button", { name: "Siguiente: explicación" }).click();
    await expectZeroAxeViolations(page);
    await page.getByRole("button", { name: "Siguiente paso" }).click();
    await page
      .getByLabel(/¿Llegaste a abrir el enlace/i)
      .selectOption("Todavía no abrí el enlace ni compartí mi PIN");
    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).click();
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
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow).toBe(false);
    }

    await page.getByRole("button", { name: /SMS de cuenta bloqueada/i }).click();
    await expectNoOverflowAndLargeTargets(page);

    await page.getByRole("button", { name: "Siguiente: explicación" }).click();
    await expectNoOverflowAndLargeTargets(page);

    await page.getByRole("button", { name: "Siguiente paso" }).click();
    await expectNoOverflowAndLargeTargets(page);

    await page
      .getByLabel(/¿Llegaste a abrir el enlace/i)
      .selectOption("Todavía no abrí el enlace ni compartí mi PIN");
    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).click();
    await expectNoOverflowAndLargeTargets(page);
  });

  test("analyzes pasted text locally across the 4-stage flow", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Pegar texto" }).click();
    await page
      .getByLabel(/Pega aquí el texto/i)
      .fill("Urgente: cuenta bloqueada en 2 horas. Ingrese su clave en bit.ly/prueba");
    await page.getByRole("button", { name: "Revisar este texto" }).click();

    await expect(page.getByText("Riesgo alto")).toBeVisible();
    await page.getByRole("button", { name: "Siguiente: explicación" }).click();
    await page.getByRole("button", { name: "Siguiente paso" }).click();
    await page
      .getByLabel(/¿Qué decides hacer con este mensaje\?/i)
      .selectOption("No toqué ningún enlace y voy a verificar por canal oficial");
    await page.getByRole("button", { name: "Siguiente: qué hacer ahora" }).click();

    await expect(page.locator("#main-heading")).toHaveText("Qué hacer ahora");
    await expect(
      page.getByText("No toqué ningún enlace y voy a verificar por canal oficial")
    ).toBeVisible();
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
