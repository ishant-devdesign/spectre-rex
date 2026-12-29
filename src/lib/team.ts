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
  | { state: "migration-required" | "unavailable"; members: TeamRosterEntry[]; revision: null };

export function fromTeamRow(row: TeamMemberRow): TeamRosterEntry {
  return {
    id: row.id, initials: row.initials, name: row.name, role: row.role,
    description: row.description, stats: { DESIGN: row.design, CODE: row.code, DRAGON: row.dragon },
    flavor: row.flavor, seed: row.seed, active: row.active,
  };
}

export function rosterRevision(rows: TeamMemberRow[]): string {
  return createHash("sha256").update(JSON.stringify(rows.map((row) => ({
    ...fromTeamRow(row), order: row.sortOrder, updatedAt: row.updatedAt,
  })))).digest("hex");
}

function migrationRequired(error: unknown): boolean {
  let cause = error;
  for (let i = 0; cause && typeof cause === "object" && i < 4; i++) {
    const value = cause as { code?: string; cause?: unknown };
    if (value.code === "42P01" || value.code === "42703") return true;
    cause = value.cause;
  }
  return false;
}

async function readRows() {
  return getDb().select().from(teamMembers).orderBy(asc(teamMembers.sortOrder), asc(teamMembers.id));
}

export async function readTeamForAdmin(): Promise<TeamRead> {
  try {
    const rows = await readRows();
    const parsed = validateTeamRoster(rows.map(fromTeamRow));
    if (!parsed.ok) return { state: "unavailable", members: [], revision: null };
    return { state: "ready", members: parsed.members, revision: rosterRevision(rows) };
  } catch (error) {
    return migrationRequired(error)
      ? { state: "migration-required", members: defaultTeamRoster(), revision: null }
      : { state: "unavailable", members: [], revision: null };
  }
}

const readCached = unstable_cache(readRows, ["team-members-v1"], { tags: [TEAM_TAG], revalidate: 300 });
export const getPublicTeam = cache(async () => {
  // Preserve the existing glyphs and roster before migration (or local demo
  // without a database); on a real transient DB failure, don't resurrect hidden
  // members from the old defaults.
  try {
    return publicTeamRoster((await readCached()).map(fromTeamRow));
  } catch (error) {
    return migrationRequired(error) || !process.env.DATABASE_URL
      ? publicTeamRoster(defaultTeamRoster()) : [];
  }
});
