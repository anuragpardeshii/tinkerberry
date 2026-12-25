import assert from "node:assert/strict";
import { getTransformedRoutes } from "@vercel/routing-utils";
import { test } from "node:test";
const configFile = new URL("../frontend/vercel.mjs", import.meta.url).href;
let importNumber = 0;
async function load(value) {
  const previous = process.env.BACKEND_URL;
  try {
    if (value === undefined) delete process.env.BACKEND_URL;
    else process.env.BACKEND_URL = value;
    return (await import(configFile + "?case=" + importNumber++)).config;
  } finally {
    if (previous === undefined) delete process.env.BACKEND_URL;
    else process.env.BACKEND_URL = previous;
  }
}
test("Vercel forwards API and images before the SPA fallback and disables private caching", async () => {
  const config = await load("https://example.onrender.com/");
  assert.equal(
    config.rewrites[0].destination,
    "https://example.onrender.com/api/:path*",
  );
  assert.equal(
    config.rewrites[1].destination,
    "https://example.onrender.com/uploads/:path*",
  );
  assert.equal(config.rewrites[2].destination, "/index.html");
  const result = getTransformedRoutes(config);
  assert.equal(result.error, null, JSON.stringify(result.error));
  const spa = result.routes.find((r) => r.dest === "/index.html");
  for (const path of ["/admin/products/new", "/shop", "/products/some-wonder"])
    assert(new RegExp(spa.src).test(path));
  for (const path of [
    "/api/v1/products",
    "/uploads/private.jpg",
    "/art/hero.svg",
    "/fonts/font.ttf",
    "/assets/app.js",
  ])
    assert(!new RegExp(spa.src).test(path));
  for (const rule of config.headers.slice(0, 2))
    assert(
      rule.headers.some(
        (h) => h.key === "Vercel-CDN-Cache-Control" && h.value === "no-store",
      ),
    );
});
test("Vercel fails early for missing, insecure or credential-bearing backend addresses", async () => {
  for (const url of [
    undefined,
    "http://api.example.com",
    "https://name:password@api.example.com",
    "https://api.example.com/api",
    "https://api.example.com?token=x",
  ])
    await assert.rejects(() => load(url));
});
