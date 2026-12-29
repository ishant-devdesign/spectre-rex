import assert from "node:assert/strict";
import { test } from "node:test";
import {
  studioPublicationDate, validPublicationDate, signalDateLabel, displayedSignalDate,
  firstSignalPublication, verifiedDateIssue, publicPathsForMutation,
} from "../src/lib/entry-publication.ts";

const beforeMidnight = new Date("2026-12-29T18:29:59.999Z");
const atMidnight = new Date("2026-12-29T18:30:00.000Z");

test("first publication uses IST day at its UTC date boundary and a DD.MM.YY label", () => {
  assert.equal(studioPublicationDate(beforeMidnight), "2026-12-29");
  assert.equal(studioPublicationDate(atMidnight), "2026-12-30");
  const draft = { status: "draft", publishedOn: null, dateLabel: null, broadcastId: null };
  assert.deepEqual(firstSignalPublication(draft, "published", atMidnight), {
    publishedOn: "2026-12-30", dateLabel: "30.12.26",
  });
  assert.equal(firstSignalPublication(draft, "draft", atMidnight), null);
});

test("editing, unpublishing, republishing, or existing legacy metadata never invents a new first date", () => {
  const recorded = { status: "published", publishedOn: "2026-07-29", dateLabel: "29.07.26" };
  assert.equal(firstSignalPublication(recorded, "published", atMidnight), null);
  assert.equal(firstSignalPublication(recorded, "draft", atMidnight), null);
  assert.equal(firstSignalPublication({ ...recorded, status: "draft" }, "published", atMidnight), null);
  assert.equal(firstSignalPublication({ status: "published", publishedOn: null }, "published", atMidnight), null);
  assert.equal(firstSignalPublication({ status: "draft", dateLabel: "29.07.26" }, "published", atMidnight), null);
  assert.equal(firstSignalPublication({ status: "draft", broadcastId: "legacy" }, "published", atMidnight), null);
});

test("verified original day rejects future or impossible dates; labels retain actual dates", () => {
  assert.equal(validPublicationDate("2026-02-29"), false);
  assert.equal(validPublicationDate("2024-02-29"), true);
  assert.equal(validPublicationDate("2026-2-03"), false);
  assert.ok(verifiedDateIssue("2026-12-31", atMidnight));
  assert.ok(verifiedDateIssue("2026-12-30", beforeMidnight));
  assert.equal(verifiedDateIssue("2026-12-30", atMidnight), null);
  assert.equal(verifiedDateIssue("2026-07-29", atMidnight), null);
  assert.equal(signalDateLabel("2026-12-30"), "30.12.26");
  assert.equal(displayedSignalDate("2026-12-30", null), "30.12.26");
  assert.equal(displayedSignalDate(null, "06.08.26"), "06.08.26");
  assert.equal(displayedSignalDate(null, null), "");
});

test("published creates, edits, renames, unpublishes and deletes invalidate the sitemap and dependent pages", () => {
  const draft = { slug: "draft-slug", status: "draft" };
  const published = { slug: "first-title", status: "published" };
  assert.deepEqual(publicPathsForMutation("signal", null, draft), []);
  assert.deepEqual(publicPathsForMutation("signal", draft, { ...draft, slug: "new-title" }), []);
  assert.deepEqual(publicPathsForMutation("signal", draft, null), []);
  const base = ["/", "/signals", "/sitemap.xml", "/signals/first-title"];
  assert.deepEqual(publicPathsForMutation("signal", draft, published), base);
  assert.deepEqual(publicPathsForMutation("signal", published, published), base);
  assert.deepEqual(publicPathsForMutation("signal", published, draft), base);
  assert.deepEqual(publicPathsForMutation("signal", published, null), base);
  assert.deepEqual(publicPathsForMutation("signal", published, { ...published, slug: "new-title" }), [
    ...base, "/signals/new-title",
  ]);
  assert.deepEqual(publicPathsForMutation("project", { slug: "alpha", status: "published" }, null), [
    "/", "/projects", "/sitemap.xml", "/projects/alpha",
  ]);
});
