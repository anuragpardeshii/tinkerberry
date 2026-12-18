import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
page.on("pageerror", (e) => console.error("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5174/");
await page.waitForSelector(".product-card");
await page.evaluate(() => document.fonts.ready);
await page.screenshot({
  path: "test-results/home-desktop.png",
  fullPage: true,
});
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "test-results/home-mobile.png", fullPage: true });
await page.goto("http://127.0.0.1:5174/admin");
await page.getByRole("button", { name: "Enter demo studio" }).click();
await page.getByRole("heading", { name: "Hello, little dreamer." }).waitFor();
await page.setViewportSize({ width: 1440, height: 1000 });
await page.screenshot({
  path: "test-results/admin-desktop.png",
  fullPage: true,
});
console.log("Captured desktop, mobile and studio.");
await browser.close();
