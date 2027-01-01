import { cache } from "react";
import { unstable_cache } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { DEFAULT_SITE_SETTINGS, safeSiteSettings, type SiteSettings } from "./site-settings-model";

export const SITE_SETTINGS_TAG = "site-settings";
export type SettingsRead =
  | { state: "ready"; settings: SiteSettings }
  | { state: "migration-required" | "unavailable"; settings: SiteSettings };

const columns = {
  showSignalDates: siteSettings.showSignalDates,
  seoTitle: siteSettings.seoTitle,
  seoDescription: siteSettings.seoDescription,
  shareImage: siteSettings.shareImage,
  footerTagline: siteSettings.footerTagline,
  generalEmail: siteSettings.generalEmail,
  supportEmail: siteSettings.supportEmail,
  pressEmail: siteSettings.pressEmail,
  businessEmail: siteSettings.businessEmail,
  instagramUrl: siteSettings.instagramUrl,
  youtubeUrl: siteSettings.youtubeUrl,
  threadsUrl: siteSettings.threadsUrl,
  linkedinUrl: siteSettings.linkedinUrl,
};

async function readRow() {
  const [row] = await getDb().select(columns).from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (!row) throw new Error("SITE_SETTINGS_ROW_MISSING");
  return safeSiteSettings(row);
}

// Selecting only legacy public fields preserves configured social links before
// the additive Threads migration. Deliberately never select the old X field.
async function readWithoutThreads() {
  const { threadsUrl: _threads, ...legacyColumns } = columns;
  void _threads;
  const [row] = await getDb().select(legacyColumns).from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (!row) throw new Error("SITE_SETTINGS_ROW_MISSING");
  return safeSiteSettings({ ...row, threadsUrl: "" });
}

function isUndefinedColumn(error: unknown): boolean {
  let cause = error;
  for (let i = 0; i < 4; i++) {
    if (!cause || typeof cause !== "object") return false;
    const value = cause as { code?: string; cause?: unknown };
    if (value.code === "42703") return true;
    cause = value.cause;
  }
  return false;
}

function failureState(error: unknown): "migration-required" | "unavailable" {
  let cause = error;
  for (let i = 0; i < 4; i++) {
    if (!cause || typeof cause !== "object") break;
    const value = cause as { code?: string; message?: string; cause?: unknown };
    if (value.code === "42P01" || value.code === "42703" || value.message === "SITE_SETTINGS_ROW_MISSING") return "migration-required";
    cause = value.cause;
  }
  return "unavailable";
}

export async function readSiteSettingsForAdmin(): Promise<SettingsRead> {
  try {
    return { state: "ready", settings: await readRow() };
  } catch (error) {
    if (isUndefinedColumn(error)) {
      try { return { state: "migration-required", settings: await readWithoutThreads() }; } catch { /* other legacy column/table missing */ }
    }
    return { state: failureState(error), settings: { ...DEFAULT_SITE_SETTINGS } };
  }
}

const readCached = unstable_cache(readRow, ["site-settings-v2-threads"], { tags: [SITE_SETTINGS_TAG], revalidate: 300 });

/** Defaults preserve current public site if the schema or DB is not ready.
 * Request memoization avoids duplicate reads across metadata/layout/page.
 * Failures are caught outside the cache so a failed lookup isn't cached. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    return await readCached();
  } catch (error) {
    if (isUndefinedColumn(error)) {
      try { return await readWithoutThreads(); } catch { /* fall back to safe defaults */ }
    }
    return { ...DEFAULT_SITE_SETTINGS };
  }
});
