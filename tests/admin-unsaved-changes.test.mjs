import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasUnconfirmedAdminChanges, installUnsavedChangesWarning } from "../src/lib/admin-unsaved-changes.ts";
import { DEFAULT_SITE_SETTINGS, validShareImage } from "../src/lib/site-settings-model.ts";
import { defaultShareTitle, publicDefaultMetadata } from "../src/lib/seo.ts";

class BrowserEvents {
  listeners = new Map();
  addEventListener(type, callback) { this.listeners.set(type, callback); }
  removeEventListener(type, callback) { if (this.listeners.get(type) === callback) this.listeners.delete(type); }
  unload() {
    const event = { prevented: false, returnValue: undefined, preventDefault() { this.prevented = true; } };
    this.listeners.get("beforeunload")?.(event);
    return event;
  }
}

test("clean forms do not require a warning; dirty forms and unresolved changes do", () => {
  assert.equal(hasUnconfirmedAdminChanges(false), false);
  assert.equal(hasUnconfirmedAdminChanges(true), true);
  assert.equal(hasUnconfirmedAdminChanges(false, true), true);
  assert.equal(hasUnconfirmedAdminChanges(false, false, true), true);
});

test("native guard attaches only while needed and cleans up on successful Save or Discard", () => {
  const browser = new BrowserEvents();
  assert.equal(browser.unload().prevented, false);
  const dispose = installUnsavedChangesWarning(browser);
  assert.equal(browser.unload().prevented, true);
  assert.equal(browser.unload().returnValue, true);
  dispose();
  assert.equal(browser.unload().prevented, false);
  assert.equal(browser.listeners.size, 0);
  const secondDispose = installUnsavedChangesWarning(browser);
  assert.equal(browser.unload().prevented, true);
  secondDispose();
  assert.equal(browser.unload().prevented, false);
});

test("settings and roster use the guard; settings navigation enters and leaves across documents", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  assert.match(read("src/components/admin/SiteSettingsForm.tsx"), /useUnsavedChangesGuard\(changed, pending, uploading\)/);
  assert.match(read("src/components/admin/TeamRosterForm.tsx"), /useUnsavedChangesGuard\(changed, pending, uploading\)/);
  assert.match(read("src/components/admin/TeamRosterForm.tsx"), /onUploadState=\{\(busy\) => setUploadingIds/);
  assert.match(read("src/components/admin/AdminHeader.tsx"), /current === "settings" \|\| tab\.key === "settings" \? AdminDocumentLink : Link/);
  assert.match(read("src/app/(admin)/admin/settings/page.tsx"), /<AdminDocumentLink href="\/admin\/settings\/team"/);
  assert.match(read("src/app/(admin)/admin/settings/team/page.tsx"), /<AdminDocumentLink href="\/admin\/settings"/);
  assert.match(read("src/components/admin/AdminDocumentLink.tsx"), /return <a \{\.\.\.props\}/);
  assert.doesNotMatch(read("src/components/admin/useUnsavedChangesGuard.ts"), /history\.|popstate|router\./);
});

test("share preview validation uses the public settings URL constraints and correct title", () => {
  assert.equal(validShareImage(DEFAULT_SITE_SETTINGS.shareImage), true);
  assert.equal(validShareImage("https://twfoqaulrwruoniuvhmx.supabase.co/storage/v1/object/public/media/uploads/share.webp"), true);
  for (const image of ["", "javascript:alert(1)", "/assets/../test.png", "http://example.com/share.png", "https://example.com/vector.svg"]) {
    assert.equal(validShareImage(image), false);
  }
  assert.equal(defaultShareTitle(DEFAULT_SITE_SETTINGS.seoTitle), "Spectre Rex Studios");
  const changed = { ...DEFAULT_SITE_SETTINGS, seoTitle: "New share title", shareImage: "https://example.com/share.png" };
  const metadata = publicDefaultMetadata(changed);
  assert.equal(defaultShareTitle(changed.seoTitle), metadata.openGraph.title);
  assert.equal(metadata.openGraph.images[0], changed.shareImage);
});
