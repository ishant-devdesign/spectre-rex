import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSitemapResponse, STATIC_PUBLIC_PATHS } from "../src/lib/public-sitemap.ts";
import { readPublishedDetail } from "../src/lib/published-read.ts";
import { signalStudioLink } from "../src/lib/signal-studio-links.ts";

const origin = "https://spectrerex.com";
const modified = new Date("2026-12-29T21:42:21.486Z");
const entry = (slug, kind = "signal") => ({ slug, kind, updatedAt: modified });

test("sitemap always reflects the supplied live publication inventory, with no cached ghost routes", async () => {
  let live = [entry("game-guide"), entry("monolith", "project"), entry("game-guide")];
  const load = async () => live;
  const first = await buildSitemapResponse(origin, load);
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("Cache-Control"), "no-store");
  const xml = await first.text();
  assert.equal((xml.match(/signals\/game-guide/g) || []).length, 1);
  assert.match(xml, /projects\/monolith/);
  assert.match(xml, /<lastmod>2026-12-29T21:42:21.486Z<\/lastmod>/);
  for (const path of STATIC_PUBLIC_PATHS) assert.ok(xml.includes(`<loc>${origin}${path}</loc>`));
  live = [entry("monolith", "project")];
  const second = await buildSitemapResponse(origin, load);
  assert.equal(second.status, 200);
  const after = await second.text();
  assert.ok(!after.includes("game-guide"));
  assert.ok(after.includes("projects/monolith"));
});

test("sitemap failure is a retryable uncached 503, never a plausible incomplete 200 XML", async () => {
  const response = await buildSitemapResponse(origin, async () => { throw new Error("fixture outage"); });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("Retry-After"), "300");
  assert.doesNotMatch(await response.text(), /<urlset/);
});

test("sitemap keeps canonical origin, valid slugs and escaping", async () => {
  const response = await buildSitemapResponse(origin, async () => [entry("a & b"), entry(null)]);
  const xml = await response.text();
  assert.ok(xml.includes("<loc>https://spectrerex.com/signals/a%20%26%20b</loc>"));
  assert.ok(!xml.includes("/signals/null"));
});

test("an absent published row and configured DB outage are not conflated", async () => {
  let touched = 0;
  assert.equal(await readPublishedDetail(false, async () => { touched++; return {}; }), null);
  assert.equal(touched, 0);
  assert.equal(await readPublishedDetail(true, async () => null), null);
  const record = { slug: "live" };
  assert.equal(await readPublishedDetail(true, async () => record), record);
  await assert.rejects(() => readPublishedDetail(true, async () => { throw new Error("fixture outage"); }), /fixture outage/);
});

test("topic links use the existing Studio destination and do not resurrect the absent buyer guide", () => {
  for (const slug of [
    "prototype-your-game-before-you-build-the-world",
    "what-is-a-vertical-slice-in-game-development",
    "game-ui-design-make-the-next-move-obvious",
    "pixel-art-is-art-direction-not-just-low-resolution",
  ]) {
    const link = signalStudioLink("signal", slug);
    assert.equal(link.href, "/studio");
    assert.ok(link.label.length > 8);
  }
  assert.equal(signalStudioLink("signal", "choosing-a-game-development-studio-questions-worth-asking"), null);
  assert.equal(signalStudioLink("signal", "__proto__"), null);
  assert.equal(signalStudioLink("project", "what-is-a-vertical-slice-in-game-development"), null);
});
