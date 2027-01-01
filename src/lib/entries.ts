import { cache } from "react";
import { readPublishedDetail } from "@/lib/published-read";
import type { SitemapEntry } from "@/lib/public-sitemap";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects, signals } from "@/db/schema";
import { parseBlocks, type Block } from "@/lib/blocks";
import { displayedSignalDate } from "@/lib/entry-publication";

/**
 * Public read layer — simplified: draft vs published only.
 * Classified system removed, draft system is sufficient.
 */

export type EntryKind = "signal" | "project";

export interface PublicEntry {
  id: string;
  kind: EntryKind;
  code: string;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  heroImage: string | null;
  blocks: Block[];
  dateLabel: string;
  featured: boolean;
  updatedAt: Date;
  /** The actual publication date when recorded; not the last edit date. */
  publishedOn?: string | null;
}

interface RawEntry extends Omit<PublicEntry, "blocks"> {
  blocks: Block[];
}

type SignalRow = typeof signals.$inferSelect;
type ProjectRow = typeof projects.$inferSelect;

function fromSignal(row: SignalRow): RawEntry {
  return {
    id: row.id,
    kind: "signal",
    code: row.code,
    slug: row.slug,
    title: row.title ?? "",
    subtitle: row.subtitle ?? "",
    summary: row.excerpt ?? "",
    heroImage: row.heroImage ?? null,
    blocks: parseBlocks(row.blocks),
    dateLabel: displayedSignalDate(row.publishedOn, row.dateLabel),
    featured: (row as any).featured ?? false,
    updatedAt: row.updatedAt,
    publishedOn: row.publishedOn,
  };
}

function fromProject(row: ProjectRow): RawEntry {
  return {
    id: row.id,
    kind: "project",
    code: row.code,
    slug: row.slug ?? "",
    title: row.codename ?? "",
    subtitle: row.subtitle ?? "",
    summary: row.summary ?? "",
    heroImage: row.heroImage ?? null,
    blocks: parseBlocks(row.blocks),
    dateLabel: "",
    featured: (row as any).featured ?? false,
    updatedAt: row.updatedAt,
  };
}

export async function listPublished(
  kind: EntryKind,
  options: { throwOnError?: boolean } = {},
): Promise<PublicEntry[]> {
  try {
    const db = getDb();
    if (kind === "signal") {
      const rows = await db
        .select()
        .from(signals)
        .where(eq(signals.status, "published"))
        .orderBy(desc(signals.publishedOn), desc(signals.createdAt), asc(signals.id));
      return rows.map(fromSignal);
    }
    const rows = await db
      .select()
      .from(projects)
      .where(eq(projects.status, "published"))
      .orderBy(asc(projects.sortOrder), asc(projects.code));
    return rows.map(fromProject);
  } catch (error) {
    console.error(`[entries] list ${kind} failed:`, error);
    if (options.throwOnError) throw error;
    return [];
  }
}

/** Cheap URL inventory uses the exact same published predicate as the
 * archive and detail queries, without loading rich content/blocks. */
export async function listPublishedRoutes(): Promise<SitemapEntry[]> {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();
  const [projectRows, signalRows] = await Promise.all([
    db.select({ slug: projects.slug, updatedAt: projects.updatedAt })
      .from(projects).where(eq(projects.status, "published")),
    db.select({ slug: signals.slug, updatedAt: signals.updatedAt })
      .from(signals).where(eq(signals.status, "published")),
  ]);
  return [
    ...projectRows.map((row) => ({ ...row, kind: "project" as const })),
    ...signalRows.map((row) => ({ ...row, kind: "signal" as const })),
  ];
}

/** Metadata and the page share the same per-request lookup. Missing or
 * unpublished rows remain 404s, but an actual DB error is not a false 404. */
export const getPublishedBySlug = cache(async (
  kind: EntryKind,
  slug: string,
): Promise<PublicEntry | null> => readPublishedDetail(Boolean(process.env.DATABASE_URL), async () => {
  const db = getDb();
  if (kind === "signal") {
    const [row] = await db
      .select()
      .from(signals)
      .where(and(eq(signals.slug, slug), eq(signals.status, "published")));
    return row ? fromSignal(row) : null;
  }
  const [row] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.slug, slug), eq(projects.status, "published")));
  return row ? fromProject(row) : null;
}));

export function neighbours(entries: PublicEntry[], slug: string) {
  const index = entries.findIndex((entry) => entry.slug === slug);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: index > 0 ? entries[index - 1] : null,
    next: index < entries.length - 1 ? entries[index + 1] : null,
  };
}
