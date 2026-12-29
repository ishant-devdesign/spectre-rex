/** Publication metadata and the public paths affected by editorial changes. */

export type PublishedEntryKind = "signal" | "project";
export type EntryVisibility = { status: string; slug: string | null };

/** The actual calendar date in the studio's local time, not the server's UTC date. */
export function studioPublicationDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: "year" | "month" | "day") => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function validPublicationDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(time.getTime()) && time.toISOString().slice(0, 10) === value;
}

/** Matches the established DD.MM.YY public Signal date style. */
export function signalDateLabel(date?: string | null): string {
  if (!date || !validPublicationDate(date)) return "";
  return `${date.slice(8, 10)}.${date.slice(5, 7)}.${date.slice(2, 4)}`;
}

export function displayedSignalDate(publishedOn?: string | null, existingLabel?: string | null): string {
  return existingLabel?.trim() || signalDateLabel(publishedOn);
}

type PublicationState = {
  status: string;
  publishedOn?: string | null;
  dateLabel?: string | null;
  broadcastId?: string | null;
};

/**
 * No guesses on edits to already-live, undated legacy articles. A carried
 * publication date or legacy label is never replaced. A legacy draft linked
 * to a broadcast may have been previously live; leave it to verified backfill
 * rather than infer its first-publication date from today.
 */
export function firstSignalPublication(
  before: PublicationState,
  nextStatus: string,
  now = new Date(),
): { publishedOn: string; dateLabel: string } | null {
  if (
    before.status !== "draft" || nextStatus !== "published" ||
    before.publishedOn || before.dateLabel?.trim() || before.broadcastId
  ) return null;
  const publishedOn = studioPublicationDate(now);
  return { publishedOn, dateLabel: signalDateLabel(publishedOn) };
}

/** Only a separately verified, non-future day is accepted for missing legacy dates. */
export function verifiedDateIssue(value: string, now = new Date()): string | null {
  if (!validPublicationDate(value)) return "Enter a valid original publication date.";
  if (value > studioPublicationDate(now)) return "Publication date cannot be in the future.";
  return null;
}

/** A draft-only mutation does not change the public site or sitemap. */
export function publicPathsForMutation(
  kind: PublishedEntryKind,
  before: EntryVisibility | null,
  after: EntryVisibility | null,
): string[] {
  const oldPublic = before?.status === "published";
  const newPublic = after?.status === "published";
  if (!oldPublic && !newPublic) return [];

  const paths = new Set(["/", `/${kind}s`, "/sitemap.xml"]);
  if (oldPublic && before.slug) paths.add(`/${kind}s/${encodeURIComponent(before.slug)}`);
  if (newPublic && after.slug) paths.add(`/${kind}s/${encodeURIComponent(after.slug)}`);
  return [...paths];
}
