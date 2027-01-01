import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DEFAULT_SITE_SETTINGS as defaults, validateSiteSettings, safeSiteSettings, configuredSocialProfiles, SOCIAL_FIELDS,
} from "../src/lib/site-settings-model.ts";
import { entryMetadata, publicDefaultMetadata } from "../src/lib/seo.ts";

test("defaults preserve public brand, contacts, image and opt-out dates", () => {
  assert.equal(defaults.showSignalDates, false);
  assert.equal(defaults.shareImage, "/assets/og.png");
  assert.equal(defaults.generalEmail, "hello@spectrerex.com");
  assert.equal(defaults.pressEmail, "press@spectrerex.com");
  assert.equal(defaults.instagramUrl, "");
  assert.equal(validateSiteSettings(defaults).ok, true);
  const seo = publicDefaultMetadata(defaults);
  assert.equal(seo.openGraph.title, "Spectre Rex Studios");
  assert.equal(seo.description, defaults.seoDescription);
});

test("valid public values normalize whitespace; toggle takes an actual boolean", () => {
  const result = validateSiteSettings({ ...defaults, showSignalDates: true, seoTitle: "  A title  ",
    shareImage: "https://cdn.example.com/share.webp", generalEmail: "studio@spectrerex.com",
    instagramUrl: "https://www.instagram.com/spectrerex", youtubeUrl: "https://www.youtube.com/@spectrerex",
    linkedinUrl: "https://www.linkedin.com/company/fixture-studio", threadsUrl: "https://www.threads.com/@fixture_studio" });
  assert.equal(result.ok, true);
  assert.equal(result.settings.showSignalDates, true);
  assert.equal(result.settings.seoTitle, "A title");
  assert.equal(validateSiteSettings({ ...defaults, showSignalDates: "false" }).ok, false);
});

test("rejects unknown keys, missing settings, oversized text, and newline injection", () => {
  assert.equal(validateSiteSettings({ ...defaults, analyticsKey: "secret" }).ok, false);
  assert.equal(validateSiteSettings({ showSignalDates: true }).ok, false);
  assert.equal(validateSiteSettings({ ...defaults, seoTitle: "a".repeat(121) }).ok, false);
  assert.equal(validateSiteSettings({ ...defaults, footerTagline: "hello\nworld" }).ok, false);
});

test("rejects unsafe share URLs, lookalike social domains and mailto injection", () => {
  for (const shareImage of ["javascript:alert(1)", "//evil.example/cover.png", "http://example.com/cover.png",
    "https://user:password@example.com/cover.png", "/assets/../secret.png", "/assets/icon.svg", "https://example.com/text.html"]) {
    assert.ok(validateSiteSettings({ ...defaults, shareImage }).errors.shareImage);
  }
  for (const instagramUrl of ["https://instagram.com.evil.example/profile", "https://evil.example/@studio",
    "http://instagram.com/studio", "https://instagram.com/", "https://instagram.com/studio?redirect=evil"]) {
    assert.ok(validateSiteSettings({ ...defaults, instagramUrl }).errors.instagramUrl);
  }
  for (const pressEmail of ["another@example.com", "press@spectrerex.com?bcc=other@example.com",
    "press@spectrerex.com\r\nCc: another@example.com", "mailto:press@spectrerex.com"]) {
    assert.ok(validateSiteSettings({ ...defaults, pressEmail }).errors.pressEmail);
  }
});

test("invalid persisted values fall back per field; legal values are retained", () => {
  const result = safeSiteSettings({ ...defaults, generalEmail: "evil@example.com", showSignalDates: "true", footerTagline: "An updated tagline" });
  assert.equal(result.generalEmail, defaults.generalEmail);
  assert.equal(result.showSignalDates, false);
  assert.equal(result.footerTagline, "An updated tagline");
});

test("editable SEO defaults are applied, while entry artwork and actual publication dates still win", () => {
  const settings = { ...defaults, showSignalDates: false, seoTitle: "Updated studio title", seoDescription: "Updated studio description", shareImage: "https://cdn.example.com/social.png" };
  const site = publicDefaultMetadata(settings);
  assert.equal(site.title.default, settings.seoTitle);
  assert.equal(site.openGraph.title, settings.seoTitle);
  assert.deepEqual(site.openGraph.images, [settings.shareImage]);
  const entry = { kind: "signal", slug: "actual-date", title: "An article", code: "15", subtitle: "subtitle", summary: "entry summary", heroImage: null, publishedOn: "2026-12-30", updatedAt: new Date("2027-01-01T01:00:00Z") };
  let metadata = entryMetadata(entry, settings.shareImage);
  assert.equal(metadata.openGraph.publishedTime, "2026-12-30");
  assert.equal(metadata.openGraph.images[0].url, settings.shareImage);
  assert.equal(metadata.description, "entry summary");
  assert.equal(metadata.alternates.canonical, "https://spectrerex.com/signals/actual-date");
  metadata = entryMetadata({ ...entry, heroImage: "/assets/og.png" }, settings.shareImage);
  assert.equal(metadata.openGraph.images[0].url, "https://spectrerex.com/assets/og.png");
});

test("migration creates exactly one id and prevents direct public client access", () => {
  const sql = readFileSync(new URL("../supabase/site-settings.sql", import.meta.url), "utf8");
  assert.match(sql, /primary key default 1 check \(id = 1\)/i);
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all on table public\.site_settings from PUBLIC, anon, authenticated/i);
  assert.match(sql, /on conflict \(id\) do nothing/i);
  assert.doesNotMatch(sql, /analytics|service_role|password|api_key/i);
});

test("social fields are optional, platform-specific, and exclude historical X", () => {
  assert.deepEqual(SOCIAL_FIELDS.map(f=>f.key), ["instagramUrl","threadsUrl","youtubeUrl","linkedinUrl"]);
  assert.equal(defaults.threadsUrl, "");
  assert.deepEqual(configuredSocialProfiles(defaults), []);
  const valid={...defaults,threadsUrl:" https://www.threads.com/@fixture_studio/ ", instagramUrl:"https://instagram.com/fixture_studio"};
  assert.equal(validateSiteSettings(valid).ok,true);
  assert.deepEqual(configuredSocialProfiles(valid).map(p=>p.url),["https://instagram.com/fixture_studio","https://www.threads.com/@fixture_studio/"]);
  assert.equal(validateSiteSettings({...defaults,xUrl:"https://x.com/legacy-fixture"}).ok,false);
  for (const threadsUrl of ["https://threads.com/","http://threads.com/@fixture","https://threads.com.evil.example/@fixture","https://threads.com/@fixture/post/abc","https://threads.com/@fixture?foo=bar","https://threads.com/@fixture#frag","https://user:pass@threads.net/@fixture"]) {
    assert.ok(validateSiteSettings({...defaults,threadsUrl}).errors.threadsUrl, threadsUrl);
  }
  assert.equal(validateSiteSettings({...defaults,threadsUrl:"https://www.threads.net/@legit_fixture"}).ok,true);
});

test("public projection never publishes invalid or legacy X data even from a persisted record", () => {
  const row={...defaults,instagramUrl:"https://www.instagram.com/fixture_studio",threadsUrl:"https://bogus.example/@fixture",youtubeUrl:"https://www.youtube.com/@fixture_studio",linkedinUrl:"",xUrl:"https://x.com/legacy-fixture"};
  const safe=safeSiteSettings(row);
  assert.equal(Object.hasOwn(safe,"xUrl"),false);
  assert.equal(safe.threadsUrl,"");
  assert.deepEqual(configuredSocialProfiles(safe).map(f=>f.name),["Instagram","YouTube"]);
  assert.deepEqual(configuredSocialProfiles(row).map(f=>f.name),["Instagram","YouTube"]);
  assert.equal(validateSiteSettings({...defaults,threadsUrl:""}).ok,true);
});

test("Threads migration is additive and does not repurpose or alter legacy X data", () => {
  const sql=readFileSync(new URL("../supabase/site-settings-threads.sql",import.meta.url),"utf8").replace(/^--.*$/gm,"").trim();
  assert.match(sql,/^begin;\s*alter table public\.site_settings\s+add column if not exists threads_url text not null default ''\s+check \(char_length\(threads_url\) <= 2048\);\s*commit;$/i);
  assert.doesNotMatch(sql,/drop|rename|update|delete|truncate|x_url|revoke|grant/i);
  const schema=readFileSync(new URL("../src/db/schema.ts",import.meta.url),"utf8");
  assert.match(schema,/xUrl: text\("x_url"\)\.notNull\(\)\.default\(""\)/);
  assert.match(schema,/threadsUrl: text\("threads_url"\)\.notNull\(\)\.default\(""\)/);
  const read=readFileSync(new URL("../src/lib/site-settings.ts",import.meta.url),"utf8");
  assert.doesNotMatch(read,/siteSettings\.xUrl/);
  assert.match(read,/readWithoutThreads/);
  assert.match(read,/site-settings-v2-threads/);
  const action=readFileSync(new URL("../src/app/(admin)/admin/settings/actions.ts",import.meta.url),"utf8");
  assert.match(action,/assertAdmin\(\)/);
  assert.match(action,/\.set\(\{ \.\.\.parsed\.settings, updatedAt:/);
  assert.doesNotMatch(action,/xUrl|x_url/);
});

test("footer and Organization identity use the same configured-only helper", () => {
  for(const path of ["../src/components/layout/Footer.tsx","../src/components/seo/StructuredData.tsx"]){
    const source=readFileSync(new URL(path,import.meta.url),"utf8");
    assert.match(source,/configuredSocialProfiles\(settings\)/);
    assert.doesNotMatch(source,/coming soon|https:\/\/(?:www\.)?(?:instagram|threads|youtube|linkedin|x)\./i);
  }
  const footer=readFileSync(new URL("../src/components/layout/Footer.tsx",import.meta.url),"utf8");
  assert.match(footer,/socials\.length > 0/);
  assert.match(footer,/href=\{s\.url\}/);
  assert.match(footer,/rel="noopener noreferrer"/);
  const admin=readFileSync(new URL("../src/components/admin/SiteSettingsForm.tsx",import.meta.url),"utf8");
  assert.match(admin,/SOCIAL_FIELDS\.map/);
  assert.doesNotMatch(admin,/coming soon|xUrl|x_url/i);
});
