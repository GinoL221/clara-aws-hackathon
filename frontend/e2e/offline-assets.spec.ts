import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("loads the interface and its fonts without third-party requests", async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "data:" || url.origin === origin) return route.continue();
    external.push(`${route.request().method()} ${url.origin}`);
    return route.abort();
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() =>
    ["400 16px \"Noto Sans\"", "700 16px \"Noto Sans\"", "700 16px \"Noto Serif\"", "italic 700 16px \"Noto Serif\""].map(
      (font) => [...document.fonts].some((face) => face.status === "loaded" && document.fonts.check(font, "Clara"))
    )
  );
  expect(external).toEqual([]);
  expect(fonts).toEqual([true, true, true, true]);
});
