import assert from "node:assert/strict";
import { test } from "node:test";
import { createAnalyticsTracker, parseConsent, safeAnalyticsReferrer } from "../src/lib/analytics/tracking.ts";

function harness(origin = "https://spectrerex.com", referrer = "https://other.example/a?private=1") {
  const log = [];
  const tracker = createAnalyticsTracker("G-DELZZBKLTV", {
    origin, referrer, title: () => "Spectre Rex",
    prepareQueue: () => log.push(["prepare"]),
    command: (...args) => log.push(args),
    setDisabled: (disabled) => log.push(["disabled", disabled]),
    loadTag: (id) => log.push(["load", id]),
    clearCookies: () => log.push(["clearCookies"]),
  });
  const pageviews = () => log.filter(([verb, name]) => verb === "event" && name === "page_view");
  const loads = () => log.filter(([verb]) => verb === "load");
  return { tracker, log, pageviews, loads };
}

test("default/necessary-only consent never fetches GA or sends events", () => {
  const { tracker, pageviews, loads } = harness();
  tracker.setPath("/"); tracker.setConsent(false); tracker.setPath("/studio");
  assert.equal(loads().length, 0); assert.equal(pageviews().length, 0);
});

test("first opt-in queues denied default then grant and config before first pageview", () => {
  const { tracker, log, pageviews, loads } = harness();
  tracker.setPath("/"); tracker.setConsent(true);
  const commands = log.filter(([verb]) => ["consent", "js", "config", "event"].includes(verb));
  assert.equal(commands[0][1], "default");
  assert.equal(commands[0][2].analytics_storage, "denied");
  assert.equal(commands[1][1], "update");
  assert.equal(commands[1][2].analytics_storage, "granted");
  assert.equal(commands[1][2].ad_storage, "denied");
  assert.equal(commands[2][0], "js");
  assert.equal(commands[3][0], "config");
  assert.equal(commands[3][2].send_page_view, false);
  assert.equal(loads().length, 1); assert.equal(pageviews().length, 1);
  assert.equal(pageviews()[0][2].page_referrer, "https://other.example/");
});

test("stored opt-in, duplicate route notifications and public SPA navigation", () => {
  const { tracker, pageviews, loads } = harness();
  tracker.setConsent(true); tracker.setPath("/"); tracker.setPath("/");
  tracker.setConsent(true); tracker.setPath("/projects"); tracker.setPath("/projects");
  tracker.setPath("/projects/example"); tracker.setPath("/projects");
  assert.equal(loads().length, 1);
  assert.deepEqual(pageviews().map((entry) => entry[2].page_location), [
    "https://spectrerex.com/", "https://spectrerex.com/projects",
    "https://spectrerex.com/projects/example", "https://spectrerex.com/projects",
  ]);
  assert.equal(pageviews()[2][2].page_referrer, "https://spectrerex.com/projects");
});

test("revoke disables, clears analytics cookies, and blocks further events until opt-in", () => {
  const { tracker, log, pageviews, loads } = harness();
  tracker.setPath("/"); tracker.setConsent(true);
  tracker.setConsent(false); tracker.setPath("/studio");
  assert.equal(pageviews().length, 1);
  assert.ok(log.some(([verb]) => verb === "clearCookies"));
  assert.ok(log.some(([verb, name, state]) => verb === "consent" && name === "update" && state.analytics_storage === "denied"));
  tracker.setConsent(true);
  assert.equal(pageviews().length, 2); assert.equal(loads().length, 1);
});

test("private routes and unknown paths never receive pageviews, including admin first-load", () => {
  const { tracker, pageviews, loads, log } = harness();
  tracker.setPath("/admin/login"); tracker.setConsent(true);
  tracker.setPath("/auth/callback"); tracker.setPath("/api/health");
  assert.equal(loads().length, 0); assert.equal(pageviews().length, 0);
  tracker.setPath("/"); tracker.setPath("/admin"); tracker.setPath(null);
  assert.equal(pageviews().length, 1);
  assert.deepEqual(log.at(-1), ["disabled", true]);
});

test("localhost and preview sites never fetch or send GA", () => {
  for (const origin of ["http://localhost:3000", "https://spectre-rex-preview.vercel.app"]) {
    const { tracker, loads, pageviews } = harness(origin);
    tracker.setConsent(true); tracker.setPath("/");
    assert.equal(loads().length, 0); assert.equal(pageviews().length, 0);
  }
});

test("invalid or outdated consent must not grant analytics", () => {
  for (const raw of [null, "bad-json", '{"version":0,"analytics":true}', '{"version":1,"necessary":true,"analytics":"true"}', '{"version":1,"analytics":true}', '{"version":1,"necessary":false,"analytics":true}']) {
    assert.equal(parseConsent(raw), null);
  }
  assert.equal(parseConsent('{"version":1,"necessary":true,"analytics":false}').analytics, false);
  assert.equal(parseConsent('{"version":1,"necessary":true,"analytics":true}').analytics, true);
  assert.equal(safeAnalyticsReferrer("https://spectrerex.com/admin/login?secret=foo", "https://spectrerex.com"), "");
});
