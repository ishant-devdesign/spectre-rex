import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_MIN_WIDTH, ADMIN_DESKTOP_REQUIRED_PATH, isMobileAdminUserAgent, isDesktopAdminViewport, mobileAdminDestination } from "../src/lib/admin-device.ts";

const desktop = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36";
const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36";
const tablet = "Mozilla/5.0 (Linux; Android 14; Samsung Tablet) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36";
const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";

test("desktop UI opens only above the deliberate minimum width", () => {
  assert.equal(isDesktopAdminViewport(ADMIN_MIN_WIDTH - 1, desktop), false);
  assert.equal(isDesktopAdminViewport(ADMIN_MIN_WIDTH, desktop), true);
  assert.equal(isDesktopAdminViewport(1440, desktop), true);
});

test("mobile UAs including tablet are blocked even with large custom width", () => {
  for (const ua of [iphone, android, tablet]) {
    assert.equal(isMobileAdminUserAgent(ua), true);
    assert.equal(isDesktopAdminViewport(1440, ua), false);
  }
  assert.equal(isDesktopAdminViewport(1300, ipad, "MacIntel", 5), false);
  assert.equal(isDesktopAdminViewport(1300, ipad, "MacIntel", 0), true);
});

test("mobile admin redirects prevent viewing login, settings or nested editor, not public or callback", () => {
  for (const path of ["/admin", "/admin/login", "/admin/settings", "/admin/entries/signal/id"]) {
    assert.equal(mobileAdminDestination(path, iphone), ADMIN_DESKTOP_REQUIRED_PATH);
    assert.equal(mobileAdminDestination(path, desktop), null);
  }
  for (const path of ["/", "/signals", "/auth/callback", "/auth/signout", ADMIN_DESKTOP_REQUIRED_PATH]) {
    assert.equal(mobileAdminDestination(path, iphone), null);
  }
});
