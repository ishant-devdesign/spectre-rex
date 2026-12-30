"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { incubatorSettings } from "@/db/schema";
import { assertAdmin } from "@/lib/admin-auth";
import { validateIncubator } from "@/lib/incubator-model";
export type SaveIncubatorResult =
  | { ok: true; revision: number }
  | { ok: false; message: string; errors?: string[] };
export async function saveIncubator(
  input: unknown,
  revision: unknown,
): Promise<SaveIncubatorResult> {
  try {
    await assertAdmin();
  } catch {
    return {
      ok: false,
      message: "Not authorised. Sign in again as an approved admin.",
    };
  }
  const parsed = validateIncubator(input);
  if (!parsed.ok)
    return {
      ok: false,
      message: "Please check the configuration.",
      errors: parsed.errors,
    };
  if (
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  )
    return { ok: false, message: "Invalid revision. Reload before saving." };
  try {
    const [row] = await getDb()
      .update(incubatorSettings)
      .set({
        config: parsed.config,
        revision: revision + 1,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(incubatorSettings.id, 1),
          eq(incubatorSettings.revision, revision),
        ),
      )
      .returning({ revision: incubatorSettings.revision });
    if (!row)
      return {
        ok: false,
        message:
          "Another admin changed the campaign, or the migration is missing. Reload and review before saving.",
      };
    revalidatePath("/projects");
    return { ok: true, revision: row.revision };
  } catch {
    return {
      ok: false,
      message:
        "Could not save the Incubator. Check the database migration and connection.",
    };
  }
}
