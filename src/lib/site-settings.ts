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
  xUrl: siteSettings.xUrl,
  linkedinUrl: siteSettings.linkedinUrl,
};

async function readRow() {
  const [row] = await getDb().select(columns).from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (!row) throw new Error("SITE_SETTINGS_ROW_MISSING");
  return safeSiteSettings(row);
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
    return { state: failureState(error), settings: { ...DEFAULT_SITE_SETTINGS } };
  }
}

const readCached = unstable_cache(readRow, ["site-settings-v1"], { tags: [SITE_SETTINGS_TAG], revalidate: 300 });

/** Defaults preserve current public site if the schema or DB is not ready.
 * Request memoization avoids duplicate reads across metadata/layout/page.
 * Failures are caught outside the cache so a failed lookup isn't cached. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    return await readCached();
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
});
