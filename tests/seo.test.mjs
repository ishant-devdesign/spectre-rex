import assert from "node:assert/strict";
import { test } from "node:test";
import { absoluteUrl, entryDescription, entryMetadata, serializeJsonLd } from "../src/lib/seo.ts";

const project = {
  id: "fixture",
  kind: "project",
  code: "01",
  slug: "concept-study",
  title: "Concept Study",
  subtitle: "Playable prototype",
  summary: " A concept  summary.\n",
  heroImage: null,
  blocks: [],
  dateLabel: "",
  featured: false,
  updatedAt: new Date("2026-12-01T00:00:00Z"),
};

test("project metadata points at the canonical apex without presenting a game release", () => {
  const metadata = entryMetadata(project);
  assert.equal(metadata.alternates.canonical, "https://spectrerex.com/projects/concept-study");
  assert.equal(metadata.openGraph.type, "website");
  assert.equal(metadata.openGraph.publishedTime, undefined);
  assert.equal(metadata.openGraph.images[0].url, "https://spectrerex.com/assets/og.png");
  assert.equal(metadata.description, "A concept summary.");
});

test("article dates distinguish real publication from last update", () => {
  const signal = { ...project, kind: "signal", publishedOn: "2026-10-15" };
  const metadata = entryMetadata(signal);
  assert.equal(metadata.openGraph.type, "article");
  assert.equal(metadata.openGraph.publishedTime, "2026-10-15");
  assert.equal(metadata.openGraph.modifiedTime, "2026-12-01T00:00:00.000Z");
  assert.equal(entryMetadata({ ...signal, publishedOn: null }).openGraph.publishedTime, undefined);
});

test("empty summaries use visible subtitles or honest entry-specific fallbacks", () => {
  assert.equal(entryDescription({ ...project, summary: "" }), "Playable prototype");
  assert.equal(
    entryDescription({ ...project, summary: "", subtitle: "" }),
    "Concept Study — a published project by Spectre Rex Studios.",
  );
});

test("details use genuine article artwork when available", () => {
  const artwork = "https://example.supabase.co/storage/v1/object/public/cover.jpg";
  const metadata = entryMetadata({ ...project, heroImage: artwork });
  assert.equal(metadata.openGraph.images[0].url, artwork);
  assert.equal(metadata.twitter.images[0], artwork);
  assert.equal(absoluteUrl("/studio"), "https://spectrerex.com/studio");
});

test("JSON-LD can safely contain editor text without escaping its script element", () => {
  const name = "</script><script>alert(1)</script>";
  const escaped = serializeJsonLd({ name });
  assert.ok(!escaped.includes("<"));
  assert.equal(JSON.parse(escaped).name, name);
});
