"use server";

import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { assertAdmin } from "@/lib/admin-auth";
import { SITE_SETTINGS_TAG, readSiteSettingsForAdmin } from "@/lib/site-settings";
import { validateSiteSettings, type SettingsErrors } from "@/lib/site-settings-model";

export type SaveSettingsResult = { ok: true } | { ok: false; message: string; errors?: SettingsErrors };

export async function saveSiteSettings(input: unknown): Promise<SaveSettingsResult> {
  // Enforce this before validation or querying any settings information.
  try {
    await assertAdmin();
  } catch {
    return { ok: false, message: "Not authorised. Sign in again with an approved admin account." };
  }

  const parsed = validateSiteSettings(input);
  if (!parsed.ok) return { ok: false, message: "Check the highlighted fields.", errors: parsed.errors };

  const current = await readSiteSettingsForAdmin();
  if (current.state !== "ready") {
    return { ok: false, message: current.state === "migration-required"
      ? "Site settings migration required. Apply supabase/site-settings.sql if needed, then supabase/site-settings-threads.sql, and reload."
      : "Settings storage is unavailable. No changes were saved." };
  }

  try {
    const [row] = await getDb().update(siteSettings)
      .set({ ...parsed.settings, updatedAt: new Date() })
      .where(eq(siteSettings.id, 1)).returning({ id: siteSettings.id });
    if (!row) return { ok: false, message: "Settings row is missing. Run the migration and reload." };
  } catch {
    return { ok: false, message: "Could not save settings. Check the database and reload; no success was recorded." };
  }

  updateTag(SITE_SETTINGS_TAG);
  revalidatePath("/", "layout");
  return { ok: true };
}
