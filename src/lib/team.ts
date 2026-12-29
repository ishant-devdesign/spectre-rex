import { createHash } from "node:crypto";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { teamMembers, type TeamMemberRow } from "@/db/schema";
import { defaultTeamRoster, publicTeamRoster, validateTeamRoster, type TeamRosterEntry } from "./team-model";

export const TEAM_TAG = "team-roster";
export type TeamRead =
  | { state: "ready"; members: TeamRosterEntry[]; revision: string }
  | { state: "migration-required" | "image-migration-required" | "unavailable"; members: TeamRosterEntry[]; revision: null };

type CompatibleTeamRow = Omit<TeamMemberRow, "imageUrl" | "imageAlt"> & Partial<Pick<TeamMemberRow, "imageUrl" | "imageAlt">>;

export function fromTeamRow(row: CompatibleTeamRow): TeamRosterEntry {
  return {
    id: row.id, initials: row.initials, name: row.name, role: row.role,
    description: row.description, stats: { DESIGN: row.design, CODE: row.code, DRAGON: row.dragon },
    flavor: row.flavor, seed: row.seed, active: row.active,
    imageUrl: row.imageUrl ?? null, imageAlt: row.imageAlt ?? null,
  };
}

export function rosterRevision(rows: CompatibleTeamRow[]): string {
  return createHash("sha256").update(JSON.stringify(rows.map((row) => ({
    ...fromTeamRow(row), order: row.sortOrder, updatedAt: row.updatedAt,
  })))).digest("hex");
}

function postgresCode(error: unknown): string | undefined {
  let cause = error;
  for (let i = 0; cause && typeof cause === "object" && i < 4; i++) {
    const value = cause as { code?: string; cause?: unknown };
    if (value.code === "42P01" || value.code === "42703") return value.code;
    cause = value.cause;
  }
  return undefined;
}

async function readRows() {
  return getDb().select().from(teamMembers).orderBy(asc(teamMembers.sortOrder), asc(teamMembers.id));
}

// The optional image migration can deploy before the owner runs SQL. Keep
// honoring the actual existing roster (including hidden/reordered cards)
// rather than reviving defaults merely because one optional column is missing.
async function readOriginalRows() {
  return getDb().select({
    id: teamMembers.id, initials: teamMembers.initials, name: teamMembers.name,
    role: teamMembers.role, description: teamMembers.description, design: teamMembers.design,
    code: teamMembers.code, dragon: teamMembers.dragon, flavor: teamMembers.flavor,
    seed: teamMembers.seed, active: teamMembers.active, sortOrder: teamMembers.sortOrder,
    updatedAt: teamMembers.updatedAt,
  }).from(teamMembers).orderBy(asc(teamMembers.sortOrder), asc(teamMembers.id));
}

export async function readTeamForAdmin(): Promise<TeamRead> {
  try {
    const rows = await readRows();
    const members = rows.map(fromTeamRow);
    const parsed = validateTeamRoster(members);
    if (!parsed.ok) {
      // An invalid optional image can be cleared/replaced in admin. Preserve
      // strict validation of all other stored fields and block unsafe previews.
      if (!validateTeamRoster(members.map((member) => ({ ...member, imageUrl: null, imageAlt: null }))).ok) {
        return { state: "unavailable", members: [], revision: null };
      }
      return { state: "ready", members, revision: rosterRevision(rows) };
    }
    return { state: "ready", members: parsed.members, revision: rosterRevision(rows) };
  } catch (error) {
    if (postgresCode(error) === "42703") {
      try {
        const parsed = validateTeamRoster((await readOriginalRows()).map(fromTeamRow));
        if (parsed.ok) return { state: "image-migration-required", members: parsed.members, revision: null };
      } catch {}
    }
    return postgresCode(error) === "42P01"
      ? { state: "migration-required", members: defaultTeamRoster(), revision: null }
      : { state: "unavailable", members: [], revision: null };
  }
}

const readCached = unstable_cache(readRows, ["team-members-v2"], { tags: [TEAM_TAG], revalidate: 300 });
const readOriginalCached = unstable_cache(readOriginalRows, ["team-members-original-v1"], { tags: [TEAM_TAG], revalidate: 300 });
export const getPublicTeam = cache(async () => {
  try {
    return publicTeamRoster((await readCached()).map(fromTeamRow));
  } catch (error) {
    if (postgresCode(error) === "42703") {
      try { return publicTeamRoster((await readOriginalCached()).map(fromTeamRow)); } catch { return []; }
    }
    // Only fall back to the original three before the roster table itself
    // exists (or local development without DB); don't revive hidden members
    // when a real database connection has failed.
    return postgresCode(error) === "42P01" || !process.env.DATABASE_URL
      ? publicTeamRoster(defaultTeamRoster()) : [];
  }
});
