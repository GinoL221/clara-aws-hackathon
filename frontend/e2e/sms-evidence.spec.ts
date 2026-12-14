import { expect, test } from "@playwright/test";

const cases = [
  {
    language: "es",
    action: "Si crees que podrías necesitar avisar al banco, toma una captura del mensaje sin tocar el enlace antes de borrarlo.",
    previous: "No toques el enlace: borra el mensaje cuando termines."
  },
  {
    language: "en",
    action: "If you may need to report it to your bank, take a screenshot of the message without tapping the link before deleting it.",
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
    await expect(page.getByText(action, { exact: true })).toBeVisible();
    await expect(page.getByText(previous, { exact: true })).toHaveCount(0);
  });
}
