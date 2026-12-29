export interface TeamMember {
  initials: string;
  name: string;
  role: string;
  description: string;
  stats: { DESIGN: number; CODE: number; DRAGON: number };
  flavor: string;
  seed: number;
}

export const TEAM: TeamMember[] = [
  {
    initials: "IK",
    name: "Ishant Kumar",
    role: "Lead Creative / Frontend",
    description: "Leads visual identity, creative direction and frontend.",
    stats: { DESIGN: 5, CODE: 4, DRAGON: 5 },
    flavor: "Speaks fluent pixel.",
    seed: 777,
  },
  {
    initials: "AM",
    name: "Amul",
    role: "Game Developer",
    description: "Builds gameplay systems and the logic that makes worlds move.",
    stats: { DESIGN: 3, CODE: 5, DRAGON: 3 },
    flavor: "Makes the pixels move.",
    seed: 901,
  },
  {
    initials: "SU",
    name: "Sushant",
    role: "Game Developer",
    description: "Writes code, tames bugs, and keeps the builds green.",
    stats: { DESIGN: 3, CODE: 5, DRAGON: 4 },
    flavor: "Ships it when it's ready.",
    seed: 902,
  },
];

export const MAX_TEAM_MEMBERS = 50;
export const STAT_KEYS = ["DESIGN", "CODE", "DRAGON"] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type TeamRosterEntry = TeamMember & { id: string; active: boolean };

// Stable IDs match the SQL seed and don't depend on mutable public names.
const seedIds = [
  "7d32386f-6ffa-4194-a936-3ab4174de101",
  "7d32386f-6ffa-4194-a936-3ab4174de102",
  "7d32386f-6ffa-4194-a936-3ab4174de103",
] as const;

export function defaultTeamRoster(): TeamRosterEntry[] {
  return TEAM.map((member, i) => ({ ...member, stats: { ...member.stats }, id: seedIds[i], active: true }));
}

export const TEAM_TEXT_LIMITS = { initials: 4, name: 80, role: 100, description: 300, flavor: 150 } as const;
export type TeamTextKey = keyof typeof TEAM_TEXT_LIMITS;
type TeamField = TeamTextKey | "id" | "active" | "seed" | StatKey;
export type TeamFieldErrors = Partial<Record<TeamField, string>>;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const keys = ["id", "active", "seed", "stats", ...Object.keys(TEAM_TEXT_LIMITS)];
function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function validateTeamMember(input: unknown): { member: TeamRosterEntry; errors: TeamFieldErrors; ok: boolean } {
  const raw = record(input);
  const stats = record(raw.stats);
  const errors: TeamFieldErrors = {};
  const member: TeamRosterEntry = {
    id: typeof raw.id === "string" ? raw.id.toLowerCase() : "",
    active: raw.active === true,
    initials: "", name: "", role: "", description: "", flavor: "",
    seed: typeof raw.seed === "number" ? raw.seed : -1,
    stats: { DESIGN: 0, CODE: 0, DRAGON: 0 },
  };
  if (!uuidPattern.test(member.id)) errors.id = "Invalid card ID.";
  if (typeof raw.active !== "boolean") errors.active = "Choose whether this member is visible.";
  if (!Number.isInteger(member.seed) || member.seed < 0 || member.seed > 2147483647) errors.seed = "Enter an integer from 0 to 2147483647.";
  for (const key of Object.keys(TEAM_TEXT_LIMITS) as TeamTextKey[]) {
    const value = typeof raw[key] === "string" ? raw[key].trim() : "";
    member[key] = key === "initials" ? value.toUpperCase() : value;
    if (!value || value.length > TEAM_TEXT_LIMITS[key] || /[\u0000-\u001f\u007f<>]/.test(value)) {
      errors[key] = `Use 1–${TEAM_TEXT_LIMITS[key]} characters of plain text.`;
    }
  }
  if (!/^[A-Z0-9]{1,4}$/.test(member.initials)) errors.initials = "Use one to four letters A–Z or digits.";
  for (const key of STAT_KEYS) {
    const value = stats[key];
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 5) errors[key] = "Enter a whole number from 0 to 5.";
    else member.stats[key] = value;
  }
  const unknownKeys = Object.keys(raw).some((key) => !keys.includes(key))
    || Object.keys(stats).some((key) => !STAT_KEYS.includes(key as StatKey));
  return { member, errors, ok: !unknownKeys && Object.keys(errors).length === 0 };
}

export function validateTeamRoster(input: unknown): {
  members: TeamRosterEntry[]; errors: Record<string, TeamFieldErrors>; message?: string; ok: boolean;
} {
  if (!Array.isArray(input) || input.length > MAX_TEAM_MEMBERS) {
    return { members: [], errors: {}, message: `A roster can contain at most ${MAX_TEAM_MEMBERS} cards.`, ok: false };
  }
  const members: TeamRosterEntry[] = [];
  const errors: Record<string, TeamFieldErrors> = {};
  const ids = new Set<string>();
  let valid = true;
  for (const item of input) {
    const result = validateTeamMember(item);
    if (!result.ok) {
      if (result.errors.id) return { members, errors, message: "Invalid team card ID.", ok: false };
      valid = false;
      errors[result.member.id] = result.errors;
    }
    if (ids.has(result.member.id)) {
      return { members, errors, message: "Duplicate team card IDs are not allowed.", ok: false };
    }
    ids.add(result.member.id);
    members.push(result.member);
  }
  return { members, errors, ok: valid };
}

/** Public output is derived once from valid visible members, in stored order.
 * Invalid database rows never silently expose private/hidden data or resurrect defaults.
 */
export function publicTeamRoster(input: unknown): TeamMember[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  return input.flatMap((item) => {
    const result = validateTeamMember(item);
    if (!result.ok || !result.member.active || seen.has(result.member.id)) return [];
    seen.add(result.member.id);
    const { initials, name, role, description, stats, flavor, seed } = result.member;
    return [{ initials, name, role, description, stats, flavor, seed }];
  });
}

export function teamHeading(count: number): string {
  const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  return `${words[count] ?? count} ${count === 1 ? "human" : "humans"}.`;
}

export function teamNames(members: readonly TeamMember[]): string {
  return members.map((member) => member.name).join(" · ") || "Not listed";
}

/** Playful editable defaults, not measured performance. Explicitly invoked. */
export function suggestTeamStats(role: string): TeamMember["stats"] {
  const creative = /design|creative|art|animat|ui\b|ux\b|visual|illustrat/i.test(role);
  const technical = /developer|engineer|program|code|frontend|backend|software|technical/i.test(role);
  return {
    DESIGN: creative ? 5 : technical ? 3 : 4,
    CODE: technical ? 5 : creative ? 2 : 3,
    DRAGON: 4,
  };
}
