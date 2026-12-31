// Optional browser integration test (requires playwright-core and local app).
// All requests for the production-shaped origin are fulfilled from localhost;
// contact POSTs and the analytics script are stubbed. No live lead or GA hit.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const local = process.env.APP_ORIGIN || "http://127.0.0.1:3000";
const localUrl = new URL(local);
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(localUrl.hostname) && localUrl.protocol === "http:",
  "Test app must be a loopback HTTP server");
const origin = "https://spectrerex.com";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ["--no-sandbox", "--host-resolver-rules=MAP spectrerex.com 127.0.0.1"],
});
try {
  const context = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block" });
  // Route the dev HMR socket too, if present (do not connect to production).
  if (typeof context.routeWebSocket === "function") await context.routeWebSocket(/.*/, (ws) => ws.close());
  let requests = 0;
  let tagFetches = 0;
  let stub = { status: 200, body: { ok: true } };
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "https://www.googletagmanager.com" && url.pathname === "/gtag/js") {
      tagFetches++;
      return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
    }
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/contact" && route.request().method() === "POST") {
      requests++;
      // Enough delay to exercise synchronous duplicate-submit protection.
      const response = stub;
      await new Promise((resolve) => setTimeout(resolve, 125));
      return route.fulfill({ status: response.status, contentType: "application/json", body: JSON.stringify(response.body) });
    }
    if (!["GET", "HEAD"].includes(route.request().method())) return route.abort();
    const target = new URL(url.pathname + url.search, local);
    const response = await route.fetch({ url: target.href, maxRedirects: 0 });
    return route.fulfill({ response });
  });
  const page = await context.newPage();
  page.on("pageerror", (err) => console.error("pageerror", err));
  page.on("console", (msg) => { if (msg.type() === "error") console.error("console", msg.text()); });
  page.on("requestfailed", (req) => { if (req.url().startsWith(origin)) console.error("requestfailed", new URL(req.url()).pathname, req.failure()?.errorText); });
  page.on("response", (response) => { if (response.status() >= 400) console.error("response", response.status(), new URL(response.url()).pathname); });
  const queued = async () => page.evaluate(() => (window.dataLayer || []).map((item) => Array.from(item)));
  const events = async () => (await queued()).filter(([action, event]) =>
    action === "event" && ["contact_click", "generate_lead"].includes(event));
  async function fill() {
    await page.locator("#name").fill("Fixture Name");
    await page.locator("#email").fill("private@example.test");
    await page.locator("#subject").fill("Fixture Subject");
    await page.locator("#message").fill("This fixture never sends real email.");
    await page.getByRole("button", { name: "Business", exact: true }).click();
  }
  async function send() {
    await page.getByRole("button", { name: "Send transmission", exact: true }).click();
    await page.getByRole("heading", { name: "Transmission received." }).waitFor();
  }
  async function another() {
    await page.getByRole("button", { name: "Send another" }).click();
    await page.locator("#email").waitFor();
  }
  await page.goto(origin + "/contact?utm_source=linkedin&utm_medium=social&utm_campaign=studio_profile&email=private%40example.test");
  console.log("Loaded", await page.title());
  await page.waitForFunction(() => document.querySelectorAll("script[src]").length > 0);
  await page.getByRole("button", { name: "Necessary only", exact: true }).click();
  await fill(); await send();
  assert.equal((await events()).length, 0, "necessary only must not measure delivery");
  assert.equal(tagFetches, 0, "necessary only must not load the tag");
  await another();

  await page.getByRole("button", { name: "Cookie settings", exact: true }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save preferences", exact: true }).click();
  await page.waitForFunction(() => window.dataLayer?.length > 0);
  const initial = (await queued()).find(([action, destination, payload]) => action === "config" && !payload.update);
  assert.equal(initial[2].campaign_source, "linkedin");
  assert.equal(initial[2].campaign_medium, "social");
  assert.equal(initial[2].campaign_name, "studio_profile");
  assert.equal(initial[2].page_location, origin + "/contact");
  assert.equal((await events()).length, 0, "do not count a lead retroactively");

  await fill();
  stub = { status: 503, body: { ok: false, error: "Fixture failed" } };
  await page.getByRole("button", { name: "Send transmission", exact: true }).click();
  await page.getByText("Fixture failed", { exact: false }).waitFor();
  assert.equal((await events()).length, 0, "failed reply must not create lead");

  stub = { status: 200, body: { ok: true } };
  const before = requests;
  // Two submit events in one turn simulate repeat activation before React rerenders.
  await page.locator("form").filter({ has: page.locator("#email") }).evaluate((form) => {
    form.requestSubmit(); form.requestSubmit();
  });
  await page.getByRole("heading", { name: "Transmission received." }).waitFor();
  assert.equal(requests, before + 1);
  assert.deepEqual((await events()).map((event) => event.slice(1)), [
    ["generate_lead", { send_to: "G-DELZZBKLTV", page_location: origin + "/contact", lead_channel: "business" }],
  ]);

  await another(); await fill();
  await page.locator("#company").evaluate((input) => { input.value = "bot"; });
  await send();
  assert.equal((await events()).length, 1, "the API's honeypot success is not a genuine lead");
  await another(); await fill(); await send();
  assert.equal((await events()).filter((event) => event[1] === "generate_lead").length, 2);

  // Install the final observer after the app's own listener so the browser
  // never opens an external mail client, while a real trusted click is tested.
  await page.evaluate(() => document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a[href^='mailto:']")) event.preventDefault();
  }));
  await page.locator("a[data-analytics-contact=contact_hero]").click();
  const click = (await events()).filter((event) => event[1] === "contact_click");
  assert.deepEqual(click.at(-1), [
    "event", "contact_click",
    { send_to: "G-DELZZBKLTV", page_location: origin + "/contact", contact_method: "email", contact_placement: "contact_hero" },
  ]);
  assert.equal(click.length, 1);
  assert.doesNotMatch(JSON.stringify(await queued()), /private@example\.test|private%40example\.test|Fixture (Name|Subject)|never sends real email|mailto:/i);

  await page.getByRole("button", { name: "Cookie settings", exact: true }).click();
  await page.getByRole("checkbox").uncheck();
  await page.getByRole("button", { name: "Save preferences", exact: true }).click();
  const count = (await events()).length;
  await page.locator("a[data-analytics-contact=contact_hero]").click();
  await another(); await fill(); await send();
  assert.equal((await events()).length, count, "revocation blocks click and accepted form events");
  console.log("PASS: consent, campaign config, successful delivery, failure, duplicate submits, honeypot, second lead, trusted email click, and revocation; all traffic stubbed");
} finally {
  await browser.close();
}
