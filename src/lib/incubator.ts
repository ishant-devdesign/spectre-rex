import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { incubatorSettings } from "@/db/schema";
import {
  defaultIncubator,
  publicIncubator,
  validateIncubator,
  type IncubatorConfig,
} from "./incubator-model";

export type IncubatorRead =
  | { state: "ready"; config: IncubatorConfig; revision: number }
  | {
      state: "migration-required" | "unavailable";
      config: IncubatorConfig;
      revision: null;
    };
async function readRow() {
  const [row] = await getDb()
    .select()
    .from(incubatorSettings)
    .where(eq(incubatorSettings.id, 1))
    .limit(1);
  return row;
}
export async function readIncubatorForAdmin(): Promise<IncubatorRead> {
  try {
    const row = await readRow();
    if (!row)
      return {
        state: "migration-required",
        config: defaultIncubator(),
        revision: null,
      };
    const parsed = validateIncubator(row.config);
    return parsed.ok
      ? { state: "ready", config: parsed.config, revision: row.revision }
      : { state: "unavailable", config: defaultIncubator(), revision: null };
  } catch (error) {
    let cause = error;
    for (let i = 0; i < 4 && cause && typeof cause === "object"; i++) {
      const e = cause as { code?: string; cause?: unknown };
      if (e.code === "42P01" || e.code === "42703")
        return {
          state: "migration-required",
          config: defaultIncubator(),
          revision: null,
        };
      cause = e.cause;
    }
    return { state: "unavailable", config: defaultIncubator(), revision: null };
  }
}
export async function getPublicIncubator() {
  try {
    const row = await readRow();
    return row ? publicIncubator(row.config) : null;
  } catch {
    return null;
  }
}
