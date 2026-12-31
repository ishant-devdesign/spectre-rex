import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createAnalyticsTracker, parseConsent, safeAnalyticsReferrer, safeLandingCampaign } from "../src/lib/analytics/tracking.ts";

function harness(origin = "https://spectrerex.com", referrer = "https://other.example/a?private=1", landingSearch = "") {
  const log = [];
  const tracker = createAnalyticsTracker("G-DELZZBKLTV", {
    origin, referrer, landingSearch: () => landingSearch, title: () => "Spectre Rex",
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


const contactEvents = (log) => log.filter(([verb, name]) =>
  verb === "event" && ["generate_lead", "contact_click"].includes(name));

test("contact measurement requires opt-in, production, and a committed public path", () => {
  for (const origin of ["https://spectrerex.com", "http://localhost:3000", "https://preview.vercel.app"]) {
    const { tracker, log } = harness(origin);
    tracker.setPath("/contact");
    tracker.trackContactLead("business", "/contact");
    tracker.trackContactClick("contact_hero", "/contact");
    assert.equal(contactEvents(log).length, 0);

    tracker.setConsent(true);
    tracker.trackContactLead("business", "/contact");
    tracker.trackContactClick("contact_hero", "/contact");
    assert.equal(contactEvents(log).length, origin === "https://spectrerex.com" ? 2 : 0);

    const baseline = contactEvents(log).length;
    // Browser location changed before committed route state catches up.
    tracker.trackContactLead("general", "/admin/login");
    tracker.trackContactClick("footer", "/studio");
    tracker.setPath("/admin/login");
    tracker.trackContactClick("footer", "/admin/login");
    tracker.setPath("/contact");
    tracker.setConsent(false);
    tracker.trackContactLead("press", "/contact");
    tracker.trackContactClick("contact_hero", "/contact");
    assert.equal(contactEvents(log).length, baseline);
  }
});

test("contact events carry only validated categories, scrubbed page path and stream id", () => {
  const { tracker, log } = harness();
  tracker.setConsent(true); tracker.setPath("/contact");
  tracker.trackContactLead("business", "/contact");
  tracker.trackContactClick("contact_channel", "/contact");
  tracker.trackContactLead("private@example.com", "/contact");
  tracker.trackContactClick("mailto:private@example.com?subject=Secret", "/contact");
  tracker.trackContactLead("general", "/contact?email=private@example.com");
  tracker.setPath("/studio");
  tracker.trackContactLead("general", "/studio");
  tracker.trackContactClick("footer", "/studio");
  assert.deepEqual(contactEvents(log), [
    ["event", "generate_lead", {send_to: "G-DELZZBKLTV", page_location: "https://spectrerex.com/contact", lead_channel: "business"}],
    ["event", "contact_click", {send_to: "G-DELZZBKLTV", page_location: "https://spectrerex.com/contact", contact_method: "email", contact_placement: "contact_channel"}],
    ["event", "contact_click", {send_to: "G-DELZZBKLTV", page_location: "https://spectrerex.com/studio", contact_method: "email", contact_placement: "footer"}],
  ]);
});

test("approved campaign links accept exact known source, medium and name only", () => {
  assert.deepEqual(safeLandingCampaign("?utm_source=linkedin&utm_medium=social&utm_campaign=studio_profile&email=private%40example.com"), {
    campaign_source: "linkedin", campaign_medium: "social", campaign_name: "studio_profile",
  });
  for (const search of [
    "", "?utm_source=linkedin",
    "?utm_source=linkedin&utm_source=github&utm_medium=social&utm_campaign=studio_profile",
    "?utm_source=linkedin&utm_medium=referral&utm_campaign=studio_profile",
    "?utm_source=Private%40example.com&utm_medium=social&utm_campaign=studio_profile",
    "?utm_source=linkedin&utm_medium=social&utm_campaign=Alice",
    "?utm_source=linkedin&utm_medium=social&utm_campaign=studio_profile&utm_campaign=Alice",
  ]) assert.equal(safeLandingCampaign(search), null);
});

test("consented landing uses categorical GA campaign config once, never raw UTM or identifiers", () => {
  const {tracker, log, pageviews} = harness(
    "https://spectrerex.com", "https://other.example/a?private=1",
    "?utm_source=github&utm_medium=referral&utm_campaign=project_updates&utm_term=Private%40example.com",
  );
  tracker.setPath("/projects"); tracker.setConsent(false);
  assert.equal(log.some(([verb]) => verb === "config"), false);
  tracker.setConsent(true); tracker.setPath("/studio"); tracker.setConsent(false); tracker.setConsent(true);
  const initial = log.find(([verb, id, config]) => verb === "config" && !config.update);
  assert.equal(initial[2].campaign_source, "github");
  assert.equal(initial[2].campaign_medium, "referral");
  assert.equal(initial[2].campaign_name, "project_updates");
  assert.equal(log.filter(([verb, id, config]) => verb === "config" && config.campaign_name).length, 1);
  assert.equal(pageviews()[0][2].page_location, "https://spectrerex.com/projects");
  assert.doesNotMatch(JSON.stringify(log), /Private|utm_term|private=1/);
});

test("same-site navigation cannot seed a new marketing campaign", () => {
  for (const referrer of ["https://spectrerex.com/studio", "https://spectrerex.com/admin/login"]) {
    const {tracker, log} = harness(
      "https://spectrerex.com", referrer, "?utm_source=linkedin&utm_medium=social&utm_campaign=studio_profile"
    );
    tracker.setPath("/"); tracker.setConsent(true);
    assert.equal(log.some(([verb, id, payload]) => verb === "config" && payload.campaign_source), false);
  }
});

test("every documented outside campaign URL maps to a valid public campaign", () => {
  const docs = readFileSync(new URL("../ANALYTICS.md", import.meta.url), "utf8");
  const links = [...docs.matchAll(/\]\((https:\/\/spectrerex\.com\/[^)]+utm_source=[^)]+)\)/g)]
    .map((match) => new URL(match[1]));
  assert.equal(links.length, 6);
  for (const link of links) {
    assert.ok(safeLandingCampaign(link.search), link.href);
    const {tracker, log, pageviews} = harness(link.origin, "", link.search);
    tracker.setPath(link.pathname); tracker.setConsent(true);
    assert.ok(log.some(([verb, id, payload]) => verb === "config" && payload.campaign_name));
    assert.equal(pageviews()[0][2].page_location, link.origin + link.pathname);
    assert.doesNotMatch(JSON.stringify(log), /utm_source=/);
  }
});
