import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const base = process.env.E2E_BASE_URL || "http://127.0.0.1:5174";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const suffix = Date.now();
let productID, orderID;
async function call(path, method = "GET", body) {
  const r = await context.request.fetch(base + "/api/v1" + path, {
    method,
    headers: { Origin: base },
    data: body,
  });
  assert(r.ok(), `${method} ${path}: ${r.status()} ${await r.text()}`);
  return r.json();
}
try {
  await mkdir("test-results", { recursive: true });
  await page.goto(base);
  await page.locator(".product-card").first().waitFor();
  assert.equal(await page.locator(".product-card").count(), 4);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/home-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Save Little World Explorers", exact: true })
    .click();
  await page.getByRole("link", { name: "Saved wonders (1)" }).click();
  await page.waitForURL("**/wishlist");
  await page.getByRole("heading", { name: "Your saved wonders." }).waitFor();
  assert.equal(await page.locator(".product-card").count(), 1);
  await page.goto(base + "/shop");
  await page.locator(".product-card").first().waitFor();
  await page
    .getByRole("textbox", { name: "Search the catalogue" })
    .fill("rocket");
  await page.waitForTimeout(150);
  assert.equal(await page.locator(".product-card").count(), 1);
  await page
    .getByRole("button", { name: "Compare Ready, Set, Rocket!" })
    .click();
  await page.getByRole("link", { name: /Compare your wonders/ }).click();
  await page.getByRole("heading", { name: "Ready, Set, Rocket!" }).waitFor();
  await page.goto(base + "/gift-finder");
  await page
    .getByRole("button", { name: "A little closer", exact: true })
    .click();
  await page
    .getByRole("button", { name: "A little closer", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Find their little wonder", exact: true })
    .click();
  await page.locator(".quiz-results").waitFor();
  assert((await page.locator(".product-card").count()) > 0);
  await page.goto(base + "/admin");
  await page.getByRole("button", { name: "Enter demo studio" }).click();
  await page.getByRole("heading", { name: "Hello, little dreamer." }).waitFor();
  await page.screenshot({
    path: "test-results/admin-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Add a little wonder" }).click();
  await page
    .getByLabel("Product name", { exact: true })
    .fill("Browser Test Wonder " + suffix);
  await page.getByLabel("Product URL").fill("browser-wonder-" + suffix);
  await page.getByLabel("SKU", { exact: true }).fill("BROWSER-" + suffix);
  await page
    .getByLabel("A little one-liner")
    .fill("Made by a curious browser tester.");
  await page
    .getByLabel("Tell its story")
    .fill(
      "An original sample product for testing the complete listing and checkout journey.",
    );
  await page
    .getByRole("button", { name: "Play & learning", exact: true })
    .click();
  await page
    .getByLabel("Inside the box")
    .fill("Paper shapes\nColourful stickers");
  await page
    .getByLabel("How to play")
    .fill("Choose a shape\nMake your own creature");
  await page.getByLabel("Materials", { exact: true }).fill("Paper and card");
  await page
    .getByLabel("Age, safety & supervision notes")
    .fill("Adult supervision recommended. Sample product only.");
  await page
    .getByLabel("Skills to explore")
    .fill("Creativity\nFine motor practice");
  await page
    .getByRole("button", { name: "Price & stock", exact: true })
    .click();
  await page.getByLabel("Selling price").fill("599");
  await page.getByLabel("MRP").fill("699");
  await page.getByLabel("Available units").fill("4");
  await page.getByRole("button", { name: "Photography", exact: true }).click();
  await page
    .getByLabel("Or choose a preview illustration")
    .selectOption("/art/gift.svg");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page.waitForURL(/\/admin\/products\/[a-f0-9]{32}$/);
  productID = page.url().split("/").pop();
  await page.getByRole("button", { name: "Publish to the toy box" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "now on the shelf" })
    .waitFor();
  await page.screenshot({
    path: "test-results/editor-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "The essentials", exact: true })
    .click();
  await page
    .getByLabel("Product name", { exact: true })
    .fill("Private edited title " + suffix);
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Draft saved" }).waitFor();
  const publicPs = await call("/products");
  assert.equal(
    publicPs.find((p) => p.id === productID).name,
    "Browser Test Wonder " + suffix,
  );
  await page.goto(base + "/products/browser-wonder-" + suffix);
  await page
    .getByRole("heading", { name: "Browser Test Wonder " + suffix })
    .waitFor();
  await page
    .getByRole("button", { name: "Add a little wonder to my bag", exact: true })
    .click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("link", { name: "Let's wrap up" }).click();
  await page.getByRole("button", { name: "Use sample details" }).click();
  await page
    .getByRole("checkbox", { name: "Add a little gift-wrap magic" })
    .check();
  await page.getByLabel("A note from you").fill("A joyful little test!");
  await page
    .getByRole("checkbox", { name: /I understand this is a demo order/ })
    .check();
  await page.getByRole("button", { name: /Place demo order/ }).click();
  await page.waitForURL(/\/orders\/[a-f0-9]{32}$/);
  orderID = page.url().split("/").pop();
  await page
    .getByText("Your demo order is saved. No money has been charged.")
    .waitFor();
  await page.screenshot({
    path: "test-results/order-desktop.png",
    fullPage: true,
  });
  const order = (await call("/admin/orders")).find((o) => o.id === orderID);
  assert.equal(order.total, 72700);
  assert.equal(order.giftFee, 4900);
  assert.equal(order.giftMessage, "A joyful little test!");
  assert.equal(
    (await call("/admin/products")).find((p) => p.id === productID).stock,
    3,
  );
  const unauth = await browser.newContext();
  const denied = await unauth.request.get(base + "/api/v1/orders/" + orderID);
  assert.equal(denied.status(), 404);
  await unauth.close();
  await page.goto(base + "/admin/orders");
  await page.getByRole("button", { name: order.number }).click();
  await page.getByRole("button", { name: "Mark packing" }).click();
  await page.getByLabel("Shipment reference").waitFor();
  await page.getByLabel("Shipment reference").fill("DEMO-TRACK-001");
  await page.getByRole("button", { name: "Mark shipped" }).click();
  await page.getByRole("button", { name: "Mark delivered" }).waitFor();
  await page.getByRole("button", { name: "Mark delivered" }).click();
  await page.getByRole("button", { name: "Mark refunded" }).waitFor();
  await page.goto(base + "/support");
  await page.getByLabel("Your name", { exact: true }).fill("Test Parent");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("test@example.com");
  await page
    .getByLabel("Your little note")
    .fill(
      "Browser test: I would like to learn more about these lovely little kits.",
    );
  await page.getByRole("button", { name: "Send a little hello" }).click();
  await page.locator(".contact-success").waitFor();
  await page.goto(base + "/admin/inbox");
  await page.getByRole("heading", { name: "Test Parent" }).first().waitFor();
  await page.getByRole("button", { name: "Mark resolved" }).first().click();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/",
    "/shop",
    "/products/little-world-explorers",
    "/gift-finder",
    "/our-story",
    "/support",
    "/admin",
    "/admin/products",
  ]) {
    await page.goto(base + path);
    await page.waitForTimeout(250);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      "Horizontal overflow: " + path,
    );
    if (path === "/")
      await page.screenshot({
        path: "test-results/home-mobile.png",
        fullPage: true,
      });
    if (path === "/shop") {
      await page.getByRole("button", { name: "Filters", exact: true }).click();
      await page
        .getByRole("radio", { name: "Art & craft", exact: true })
        .click();
      await page.waitForURL(/category=Art/);
      await page.getByRole("button", { name: "Close filters" }).click();
      assert((await page.locator(".product-card").count()) > 0);
      await page.screenshot({
        path: "test-results/shop-mobile.png",
        fullPage: true,
      });
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS: browsing, wishlist, search, comparison, gift finder, listing creation/publishing/draft isolation, checkout, private orders, fulfilment, inbox, and 8 mobile routes.",
  );
} finally {
  if (productID) {
    const p = (await call("/admin/products")).find((p) => p.id === productID);
    if (p)
      await call(`/admin/products/${productID}/archive`, "POST", {
        revision: p.revision,
      });
  }
  await browser.close();
}
