import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { writeFile, mkdir } from "node:fs/promises";
const base = process.env.E2E_BASE_URL || "http://127.0.0.1:5174";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext();
const page = await context.newPage();
const findings = [];
try {
  for (const route of [
    "/",
    "/shop",
    "/products/little-world-explorers",
    "/gift-finder",
    "/support",
    "/admin",
  ]) {
    await page.goto(base + route);
    await page.waitForTimeout(500);
    if (route === "/admin") {
      await page.getByRole("button", { name: "Enter demo studio" }).click();
      await page
        .getByRole("heading", { name: "Hello, little dreamer." })
        .waitFor();
    }
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    findings.push({
      route,
      violations: result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
    });
  }
} finally {
  await browser.close();
}
await mkdir("test-results", { recursive: true });
await writeFile(
  "test-results/accessibility.json",
  JSON.stringify(findings, null, 2),
);
for (const r of findings) console.log(r.route, JSON.stringify(r.violations));
if (findings.some((r) => r.violations.length)) process.exitCode = 1;
else
  console.log("PASS: no automated WCAG A/AA violations on six primary routes.");
