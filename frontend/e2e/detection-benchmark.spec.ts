/* Opt-in only, from frontend/ against a fresh local dist preview:
 * CI=1 DETECTION_BENCHMARK=baseline npx playwright test e2e/detection-benchmark.spec.ts --project=chromium --reporter=list --output=/tmp/clara-benchmark-results
 * Use DETECTION_BENCHMARK=report for future versions: differences are reported,
 * not asserted as correctness. The JSON attachment contains each visible action.
 * The annex recorded verdicts, not historical recommendation text.
 */
import { expect, test } from "@playwright/test";
import baseline from "./fixtures/detection-baseline.json" with { type: "json" };

declare const process: { env: Record<string, string | undefined> };

test.use({ serviceWorkers: "block" });

const mode = process.env.DETECTION_BENCHMARK;
const historicalMatrix = {
  D: { Peligro: 8, Cuidado: 1, "Trámite habitual": 11 },
  B: { Peligro: 5, Cuidado: 1, "Trámite habitual": 6 },
  A: { Peligro: 0, Cuidado: 3, "Trámite habitual": 5 }
};

test("measures the original detection sample via the visible UI", async ({ page, context, baseURL, browser }, testInfo) => {
  test.skip(mode !== "baseline" && mode !== "report", "Opt in with DETECTION_BENCHMARK=baseline or report");
  test.setTimeout(120_000);
  const base = new URL(baseURL!);
  expect(["127.0.0.1", "localhost", "[::1]"]).toContain(base.hostname);
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if ((url.protocol === "http:" || url.protocol === "https:") && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
      await route.continue();
    } else {
      await route.abort();
    }
  });
  const results: { id: string; group: string; historicalRisk: string; observedFirstRecommendation: string; risk: string; firstRecommendation: string }[] = [];
  expect(baseline).toHaveLength(40);
  expect(new Set(baseline.map(item => item.id)).size).toBe(40);
  for (const item of baseline) {
    await page.goto("/");
    await page.getByRole("button", { name: "Pegar texto" }).click();
    await page.getByLabel(/Pega aquí el texto/i).fill(item.text);
    await page.getByRole("button", { name: "Revisar este texto" }).click();
    const risk = page.locator(".interactive-app .risk-band strong");
    const recommendation = page.locator(".interactive-app .plan-list .action-text").first();
    await expect(risk).toBeVisible();
    await expect(recommendation).toBeVisible();
    results.push({ id: item.id, group: item.group, historicalRisk: item.historicalRisk,
      observedFirstRecommendation: item.observedFirstRecommendation,
      risk: (await risk.innerText()).trim(), firstRecommendation: (await recommendation.innerText()).trim() });
  }
  const lowBucket = (risk: string) => risk === "Sin señales claras" ? "Trámite habitual" : risk;
  const matrix = structuredClone(historicalMatrix);
  for (const group of Object.values(matrix)) for (const risk of Object.keys(group)) group[risk as keyof typeof group] = 0;
  for (const item of results) {
    expect(["D", "B", "A"]).toContain(item.group);
    const bucket = lowBucket(item.risk);
    expect(["Peligro", "Cuidado", "Trámite habitual"]).toContain(bucket);
    matrix[item.group as keyof typeof matrix][bucket as keyof typeof matrix.D]++;
  }
  const differences = results.filter(item => lowBucket(item.risk) !== lowBucket(item.historicalRisk));
  const report = { mode, browser: browser.browserType().name(), browserVersion: browser.version(), matrix, historicalMatrix, differences, results };
  console.log(JSON.stringify(report, null, 2));
  await testInfo.attach("detection-benchmark.json", { body: JSON.stringify(report, null, 2), contentType: "application/json" });
  if (mode === "baseline") {
    expect(differences, "Investigate differences from historical observations").toEqual([]);
    expect(matrix).toEqual(historicalMatrix);
  }
});
