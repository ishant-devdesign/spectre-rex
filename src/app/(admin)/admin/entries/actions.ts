"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  projects as projectsTable,
  signals as signalsTable,
} from "@/db/schema";
const projects = projectsTable;
const signals = signalsTable;
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/config";
import { parseBlocks, type Block } from "@/lib/blocks";
import { slugify } from "@/lib/redact";
import { createBroadcastDraft } from "@/lib/resend";
import { listPublished } from "@/lib/entries";
import { renderEntryEmail } from "@/lib/email/entryEmail";
import { getTemplate } from "@/lib/templates";
import { firstSignalPublication, publicPathsForMutation, signalDateLabel, verifiedDateIssue } from "@/lib/entry-publication";
import { copyTemplateContent, getEditorialStarter, materializeEditorialStarter, signalPublishIssue, type TemplateContent } from "@/lib/editorial-templates";

export type EntryKind = "signal" | "project";

export interface Entry {
  id: string;
  kind: EntryKind;
  code: string;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  heroImage: string;
  blocks: Block[];
  status: "draft" | "published";
  featured: boolean;
  broadcastId: string | null;
  updatedAt: Date;
  publishedOn?: string | null;
  dateLabel?: string | null;
}

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminEmail(user?.email)) throw new Error("Not authorised.");
}

export async function listEntries(): Promise<{
  entries: Entry[];
  error: string | null;
}> {
  try {
    const db = getDb();
    const [signalRows, projectRows] = await Promise.all([
      db.select().from(signals).orderBy(desc(signals.updatedAt)).limit(200),
      db.select().from(projects).orderBy(desc(projects.updatedAt)).limit(200),
    ]);

    const entries: Entry[] = [
      ...signalRows.map((row) => ({
        id: row.id,
        kind: "signal" as const,
        code: row.code,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle ?? "",
        summary: row.excerpt ?? "",
        heroImage: row.heroImage ?? "",
        blocks: parseBlocks(row.blocks),
        status: row.status === "published" ? ("published" as const) : ("draft" as const),
        featured: (row as any).featured ?? false,
        broadcastId: row.broadcastId ?? null,
        updatedAt: row.updatedAt,
        publishedOn: row.publishedOn,
        dateLabel: row.dateLabel,
      })),
      ...projectRows.map((row) => ({
        id: row.id,
        kind: "project" as const,
        code: row.code,
        slug: row.slug ?? "",
        title: row.codename ?? "",
        subtitle: row.subtitle ?? "",
        summary: row.summary ?? "",
        heroImage: row.heroImage ?? "",
        blocks: parseBlocks(row.blocks),
        status: row.status === "published" ? ("published" as const) : ("draft" as const),
        featured: (row as any).featured ?? false,
        broadcastId: row.broadcastId ?? null,
        updatedAt: row.updatedAt,
      })),
    ].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    return { entries, error: null };
  } catch (error) {
    return {
      entries: [],
      error: error instanceof Error ? error.message : "Database unavailable",
    };
  }
}

export async function getEntry(
  kind: EntryKind,
  id: string,
): Promise<Entry | null> {
  const db = getDb();
  if (kind === "signal") {
    const [row] = await db.select().from(signals).where(eq(signals.id, id));
    if (!row) return null;
    return {
      id: row.id,
      kind,
      code: row.code,
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle ?? "",
      summary: row.excerpt ?? "",
      heroImage: row.heroImage ?? "",
      blocks: parseBlocks(row.blocks),
      status: row.status === "published" ? "published" : "draft",
      featured: (row as any).featured ?? false,
      broadcastId: row.broadcastId ?? null,
      updatedAt: row.updatedAt,
      publishedOn: row.publishedOn,
      dateLabel: row.dateLabel,
    };
  }
  const [row] = await db.select().from(projects).where(eq(projects.id, id));
  if (!row) return null;
  return {
    id: row.id,
    kind,
    code: row.code,
    slug: row.slug ?? "",
    title: row.codename ?? "",
    subtitle: row.subtitle ?? "",
    summary: row.summary ?? "",
    heroImage: row.heroImage ?? "",
    blocks: parseBlocks(row.blocks),
    status: row.status === "published" ? "published" : "draft",
    featured: (row as any).featured ?? false,
    broadcastId: row.broadcastId ?? null,
    updatedAt: row.updatedAt,
  };
}

async function nextCode(kind: EntryKind): Promise<string> {
  const db = getDb();
  const rows =
    kind === "signal"
      ? await db.select({ code: signals.code }).from(signals)
      : await db.select({ code: projects.code }).from(projects);
  const highest = rows.reduce((max, row) => {
    const value = Number.parseInt(row.code, 10);
    return Number.isFinite(value) && value > max ? value : max;
  }, 0);
  return String(highest + 1).padStart(2, "0");
}

/** A clean blank draft or an independent copy of a selected Signal structure. */
async function insertSignalDraft(content?: TemplateContent) {
  const db = getDb();
  const code = await nextCode("signal");
  const [row] = await db
    .insert(signals)
    .values({
      code,
      slug: `signal-${code}`,
      title: content?.title || "Untitled signal",
      subtitle: content?.subtitle || null,
      excerpt: content?.summary || null,
      heroImage: content?.heroImage || null,
      blocks: content?.blocks ?? [],
      status: "draft",
    })
    .returning({ id: signals.id });
  revalidatePath("/admin/entries");
  revalidatePath("/admin/signals");
  redirect(`/admin/entries/signal/${row.id}`);
}

export async function createSignalFromTemplate(id: string) {
  await assertAdmin();
  const starter = getEditorialStarter(id);
  if (starter) return insertSignalDraft(materializeEditorialStarter(starter));

  const template = await getTemplate(id);
  if (!template || template.kind !== "signal") {
    throw new Error("Choose an existing Signal template.");
  }
  return insertSignalDraft(copyTemplateContent(template));
}

export async function createEntry(kind: EntryKind) {
  await assertAdmin();
  if (kind === "signal") return insertSignalDraft();

  const db = getDb();
  const code = await nextCode(kind);
  const [row] = await db
    .insert(projects)
    .values({
      code,
      slug: `project-${code}`,
      codename: "Untitled project",
      status: "draft",
    })
    .returning({ id: projects.id });
  revalidatePath("/admin/entries");
  redirect(`/admin/entries/project/${row.id}`);
}

export interface SaveInput {
  kind: EntryKind;
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  code: string;
  summary: string;
  heroImage: string;
  status: "draft" | "published";
  blocks: Block[];
}

export type CampaignResult =
  | { ok: true; id: string }
  | { ok: false; error: string }
  | null;

async function draftCampaign(
  kind: EntryKind,
  id: string,
): Promise<CampaignResult> {
  try {
    const entry = await getEntry(kind, id);
    if (!entry) return { ok: false, error: "Entry not found." };

    const [sigs, projs] = await Promise.all([
      listPublished("signal"),
      listPublished("project"),
    ]);
    const email = renderEntryEmail(
      {
        id: entry.id,
        kind: entry.kind,
        code: entry.code,
        slug: entry.slug,
        title: entry.title,
        subtitle: entry.subtitle,
        summary: entry.summary,
        heroImage: entry.heroImage || null,
        blocks: entry.blocks,
        dateLabel: "",
        featured: entry.featured ?? false,
        updatedAt: entry.updatedAt,
      },
      [...projs, ...sigs].filter((m) => m.id !== entry.id),
    );

    const created = await createBroadcastDraft({
      name: `${entry.kind} ${entry.code} - ${entry.title}`.slice(0, 190),
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
    if (!created.ok) {
      console.warn("[campaign] draft not created:", created.error);
      return created;
    }

    const db = getDb();
    if (kind === "signal") {
      await db
        .update(signalsTable)
        .set({ broadcastId: created.id })
        .where(eq(signalsTable.id, id));
    } else {
      await db
        .update(projectsTable)
        .set({ broadcastId: created.id })
        .where(eq(projectsTable.id, id));
    }
    revalidatePath(`/admin/entries/${kind}/${id}`);
    return created;
  } catch (error) {
    console.warn("[campaign] draft failed:", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function createCampaign(
  kind: EntryKind,
  id: string,
): Promise<CampaignResult> {
  await assertAdmin();
  const existing = await getEntry(kind, id);
  if (existing?.broadcastId) {
    return { ok: true, id: existing.broadcastId };
  }
  return draftCampaign(kind, id);
}

export async function saveEntry(input: SaveInput) {
  await assertAdmin();
  const db = getDb();

  const before = await getEntry(input.kind, input.id);
  if (!before) throw new Error("Entry not found.");
  const goingLive =
    input.status === "published" &&
    before?.status !== "published" &&
    !before?.broadcastId;

  if (input.kind === "signal" && input.status === "published" && before?.status !== "published") {
    const issue = signalPublishIssue(input.title, input.blocks);
    if (issue) throw new Error(issue);
  }

  const slug = slugify(input.title) || `entry-${input.code}`;
  const now = new Date();

  if (input.kind === "signal") {
    const firstPublication = firstSignalPublication(before, input.status, now);
    await db
      .update(signals)
      .set({
        title: input.title,
        subtitle: input.subtitle || null,
        slug,
        code: input.code,
        excerpt: input.summary || null,
        heroImage: input.heroImage || null,
        status: input.status,
        blocks: input.blocks,
        updatedAt: now,
        ...(firstPublication ? {
          // Concurrent saves must not replace the date recorded by the first publisher.
          publishedOn: sql`coalesce(${signals.publishedOn}, ${firstPublication.publishedOn}::date)`,
          dateLabel: sql`coalesce(nullif(${signals.dateLabel}, ''), to_char(coalesce(${signals.publishedOn}, ${firstPublication.publishedOn}::date), 'DD.MM.YY'))`,
        } : {}),
      })
      .where(eq(signals.id, input.id));
  } else {
    await db
      .update(projects)
      .set({
        codename: input.title,
        subtitle: input.subtitle || null,
        slug,
        code: input.code,
        summary: input.summary || null,
        heroImage: input.heroImage || null,
        status: input.status,
        blocks: input.blocks,
        updatedAt: now,
      })
      .where(eq(projects.id, input.id));
  }

  revalidatePath("/admin/entries");
  revalidatePath(`/admin/${input.kind}s`);
  revalidatePath(`/admin/entries/${input.kind}/${input.id}`);
  for (const path of publicPathsForMutation(input.kind, before, { status: input.status, slug })) {
    revalidatePath(path);
  }

  const campaign = goingLive ? await draftCampaign(input.kind, input.id) : null;

  return { ok: true as const, slug, campaign };
}

/**
 * Backfill only a genuine, verified missing original date on an already-live
 * Signal. This does not republish it or initiate a campaign. A dated row is
 * never overwritten, including when another admin records its date first.
 */
export async function recordVerifiedSignalPublicationDate(id: string, date: string, verified: boolean) {
  await assertAdmin();
  if (verified !== true) throw new Error("Confirm that you verified the original publication date.");
  const issue = verifiedDateIssue(date);
  if (issue) throw new Error(issue);

  const [row] = await getDb()
    .update(signals)
    .set({ publishedOn: date, dateLabel: signalDateLabel(date), updatedAt: new Date() })
    .where(and(eq(signals.id, id), eq(signals.status, "published"), isNull(signals.publishedOn)))
    .returning({ slug: signals.slug });
  if (!row) throw new Error("This Signal is not published or already has an original publication date.");

  revalidatePath("/admin/entries");
  revalidatePath("/admin/signals");
  revalidatePath(`/admin/entries/signal/${id}`);
  for (const path of publicPathsForMutation("signal", null, { status: "published", slug: row.slug })) {
    revalidatePath(path);
  }
  return { publishedOn: date, dateLabel: signalDateLabel(date) };
}

export async function toggleFeatured(kind: EntryKind, id: string) {
  await assertAdmin();
  const db = getDb();
  const current = await getEntry(kind, id);
  if (!current) throw new Error("Not found");
  const willFeature = !current.featured;

  // Only one featured per kind — clear others if starring. The schema's
  // updated_at trigger also touches the cleared rows; include public ones.
  let cleared: { slug: string | null; status: string }[] = [];
  if (willFeature) {
    if (kind === "signal") {
      cleared = await db.update(signals).set({ featured: false }).where(eq(signals.featured, true))
        .returning({ slug: signals.slug, status: signals.status });
    } else {
      cleared = await db.update(projects).set({ featured: false }).where(eq(projects.featured, true))
        .returning({ slug: projects.slug, status: projects.status });
    }
  }

  if (kind === "signal") {
    await db.update(signals).set({ featured: willFeature, updatedAt: new Date() }).where(eq(signals.id, id));
  } else {
    await db.update(projects).set({ featured: willFeature, updatedAt: new Date() }).where(eq(projects.id, id));
  }

  revalidatePath("/admin/entries");
  revalidatePath(`/admin/${kind}s`);
  const affected = new Set([current, ...cleared].flatMap((entry) => publicPathsForMutation(kind, entry, entry)));
  for (const path of affected) revalidatePath(path);
  return { ok: true, featured: willFeature };
}

export async function deleteEntry(kind: EntryKind, id: string) {
  await assertAdmin();
  const db = getDb();
  const [removed] =
    kind === "signal"
      ? await db.delete(signals).where(eq(signals.id, id)).returning({ slug: signals.slug, status: signals.status })
      : await db.delete(projects).where(eq(projects.id, id)).returning({ slug: projects.slug, status: projects.status });
  revalidatePath("/admin/entries");
  revalidatePath(`/admin/${kind}s`);
  for (const path of publicPathsForMutation(kind, removed ?? null, null)) revalidatePath(path);
  redirect(kind === "project" ? "/admin/projects" : "/admin/signals");
}
