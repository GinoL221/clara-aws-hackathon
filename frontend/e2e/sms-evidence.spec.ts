import { expect, test } from "@playwright/test";

const cases = [
  {
    language: "es",
    action: "Si necesitas avisar al banco, toma una captura sin tocar el enlace antes de borrar el SMS.",
    previous: "No toques el enlace: borra el mensaje cuando termines."
  },
  {
    language: "en",
    action: "If you need to report it to your bank, take a screenshot without tapping the link before deleting the SMS.",
    previous: "Do not tap the link: delete the text message when you finish."
  }
];

for (const { language, action, previous } of cases) {
  test(`preserves SMS evidence before deletion (${language})`, async ({ page }) => {
    await page.goto("/");
    if (language === "en") {
      await page.getByRole("button", { name: /^EN · English$/i }).click();
    }
    await page.getByRole("button", { name: language === "es" ? /SMS de cuenta bloqueada/i : /Blocked account SMS/i }).click();
    await expect(page.getByRole("main").getByText(action, { exact: true })).toBeVisible();
    await expect(page.getByText(previous, { exact: true })).toHaveCount(0);
  });
}
