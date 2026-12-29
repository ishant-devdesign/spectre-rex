/** Public editorial numbers are positions in the visible archive, not stored IDs. */
export type IndexedSignal<T> = { entry: T; number: number };

export function numberedSignalArchive<T extends { id: string; featured: boolean }>(
  publishedInOrder: readonly T[],
): IndexedSignal<T>[] {
  const featured = publishedInOrder.find((entry) => entry.featured);
  const ordered = featured
    ? [featured, ...publishedInOrder.filter((entry) => entry.id !== featured.id)]
    : [...publishedInOrder];
  return ordered.map((entry, index) => ({ entry, number: index + 1 }));
}

/** Empty, unsupported and malformed artwork references deliberately use the motif. */
export function signalArtworkSource(value?: string | null): string | null {
  const source = value?.trim();
  if (!source || /[\s\\]/.test(source)) return null;
  if (source.startsWith("/") && !source.startsWith("//")) return source;
  try {
    const url = new URL(source);
    return url.protocol === "https:" && !url.username && !url.password ? source : null;
  } catch {
    return null;
  }
}

export function signalMonogram(title: string): string {
  const words = title.trim().match(/[\p{L}\p{N}]+/gu) ?? [];
  const first = words[0];
  if (!first) return "SR";
  const letters = words.length > 1
    ? words.slice(0, 2).map((word) => Array.from(word)[0] ?? "").join("")
    : Array.from(first).slice(0, 2).join("");
  return letters.toLocaleUpperCase("en-US");
}

/** Stable, slug-specific motif variation. Never tied to the database code. */
export function signalMotifVariant(slug: string): number {
  let hash = 0;
  for (const char of slug) hash = (Math.imul(31, hash) + char.charCodeAt(0)) | 0;
  return (hash >>> 0) % 4;
}

/** A public date is opt-in and can only come from a recorded publication day. */
export function visibleSignalDate(entry: { publishedOn?: string | null; dateLabel: string }, enabled = false) {
  if (!enabled || !entry.publishedOn) return null;
  return { iso: entry.publishedOn, label: entry.dateLabel || entry.publishedOn };
}
