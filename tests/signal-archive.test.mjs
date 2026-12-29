import assert from "node:assert/strict";
import { test } from "node:test";
import { numberedSignalArchive, signalArtworkSource, signalMonogram, signalMotifVariant, visibleSignalDate } from "../src/lib/signal-archive.ts";

test("public ordinal numbers use displayed archive order without mutating stored IDs or codes", () => {
  const first = { id: "uuid-17", code: "17", featured: false, slug: "first" };
  const second = { id: "uuid-08", code: "08", featured: true, slug: "featured" };
  const third = { id: "uuid-13", code: "13", featured: false, slug: "third" };
  const entries = [first, second, third];
  const archive = numberedSignalArchive(entries);
  assert.deepEqual(archive.map(({ entry, number }) => [entry.code, number]), [["08", 1], ["17", 2], ["13", 3]]);
  assert.deepEqual(entries, [first, second, third]);
  assert.equal(archive[1].entry.id, "uuid-17");
  assert.equal(archive[1].entry.slug, "first");
  assert.deepEqual(numberedSignalArchive([first, third]).map(({ number }) => number), [1, 2]);
});

test("a featured Signal is numbered first and no other published entry is dropped", () => {
  const entries = [
    { id: "a", featured: false },
    { id: "b", featured: true },
    { id: "c", featured: true },
    { id: "d", featured: false },
  ];
  assert.deepEqual(numberedSignalArchive(entries).map(({ entry, number }) => [entry.id, number]), [["b", 1], ["a", 2], ["c", 3], ["d", 4]]);
  assert.deepEqual(numberedSignalArchive([]), []);
  assert.deepEqual(numberedSignalArchive(Array.from({ length: 10 }, (_, i) => ({ id: String(i), featured: false }))).map(({ number }) => number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("optional and malformed artwork references use the deterministic design fallback", () => {
  for (const input of [null, undefined, "", " ", "javascript:alert(1)", "//example.test/image.png", "http://example.test/img.png", "https://user:secret@example.test/img.png", "\\assets\\a.png", "missing-path"]) {
    assert.equal(signalArtworkSource(input), null);
  }
  assert.equal(signalArtworkSource("/assets/img/studio.jpg"), "/assets/img/studio.jpg");
  assert.equal(signalArtworkSource(" https://example.supabase.co/storage/v1/object/public/media/a.webp "), "https://example.supabase.co/storage/v1/object/public/media/a.webp");
  assert.equal(signalMonogram("The Core Loop"), "TC");
  assert.equal(signalMonogram("AI"), "AI");
  assert.equal(signalMonogram(" "), "SR");
  assert.equal(signalMotifVariant("game-development"), signalMotifVariant("game-development"));
  assert.ok(signalMotifVariant("game-development") >= 0 && signalMotifVariant("game-development") < 4);
});

test("public dates default to hidden and opt in only to recorded publication days", () => {
  const entry = { dateLabel: "30.12.26", publishedOn: "2026-12-30" };
  assert.equal(visibleSignalDate(entry), null);
  assert.equal(visibleSignalDate(entry, false), null);
  assert.deepEqual(visibleSignalDate(entry, true), { iso: "2026-12-30", label: "30.12.26" });
  assert.equal(visibleSignalDate({ dateLabel: "31.12.26", publishedOn: null }, true), null);
});
