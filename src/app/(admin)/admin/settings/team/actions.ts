"use server";

import { revalidatePath, updateTag } from "next/cache";
import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { teamMembers } from "@/db/schema";
import { assertAdmin } from "@/lib/admin-auth";
import { TEAM_TAG, rosterRevision, fromTeamRow } from "@/lib/team";
import { validateTeamRoster, type TeamFieldErrors } from "@/lib/team-model";

export type SaveTeamResult =
  | { ok: true; revision: string }
  | { ok: false; message: string; errors?: Record<string, TeamFieldErrors> };

export async function saveTeamRoster(input: unknown, revision: unknown): Promise<SaveTeamResult> {
  try {
    await assertAdmin();
  } catch {
    return { ok: false, message: "Not authorised. Sign in again with an approved admin account." };
  }
  const parsed = validateTeamRoster(input);
  if (!parsed.ok) return { ok: false, message: parsed.message || "Check the highlighted card fields.", errors: parsed.errors };
  if (typeof revision !== "string" || !/^[0-9a-f]{64}$/.test(revision)) {
    return { ok: false, message: "Roster storage is not ready. Run supabase/team-members.sql and supabase/team-member-images.sql, then reload." };
  }
  try {
    const result = await getDb().transaction(async (tx): Promise<SaveTeamResult> => {
      // Serialize roster saves (including the empty-roster case) and reject stale
      // admin tabs, so a reorder or hide cannot clobber someone else's edits.
      await tx.execute(sql`lock table public.team_members in share row exclusive mode`);
      const existing = await tx.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder), asc(teamMembers.id));
      if (rosterRevision(existing) !== revision) return { ok: false, message: "The roster changed in another session. Reload before editing again." };
      if (!validateTeamRoster(existing.map((row) => ({ ...fromTeamRow(row), imageUrl: null, imageAlt: null }))).ok) return { ok: false, message: "Stored roster has invalid values. Review it in the database before saving." };
      const existingIds = new Set(existing.map((row) => row.id));
      const submittedIds = new Set(parsed.members.map((member) => member.id));
      if (existing.some((row) => !submittedIds.has(row.id))) {
        return { ok: false, message: "Existing cards cannot be deleted here. Hide them instead." };
      }
      const updatedAt = new Date();
      for (const [sortOrder, member] of parsed.members.entries()) {
        const fields = {
          initials: member.initials, name: member.name, role: member.role,
          description: member.description, design: member.stats.DESIGN, code: member.stats.CODE,
          dragon: member.stats.DRAGON, flavor: member.flavor, seed: member.seed, active: member.active, sortOrder, updatedAt,
          imageUrl: member.imageUrl ?? null, imageAlt: member.imageAlt ?? null,
        };
        if (existingIds.has(member.id)) {
          await tx.update(teamMembers).set(fields).where(eq(teamMembers.id, member.id));
        } else {
          await tx.insert(teamMembers).values({ id: member.id, ...fields });
        }
      }
      const rows = await tx.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder), asc(teamMembers.id));
      return { ok: true, revision: rosterRevision(rows) };
    });
    if (result.ok) {
      updateTag(TEAM_TAG);
      revalidatePath("/studio");
      revalidatePath("/press");
      revalidatePath("/api/press-kit");
    }
    return result;
  } catch {
    return { ok: false, message: "Could not save the roster. Check storage and reload. If the migration is not installed, run supabase/team-members.sql followed by supabase/team-member-images.sql." };
  }
}
