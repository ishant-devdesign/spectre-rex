import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedBySlug, listPublished, neighbours } from "@/lib/entries";
import { getSiteSettings } from "@/lib/site-settings";
import { entryMetadata } from "@/lib/seo";
import { numberedSignalArchive } from "@/lib/signal-archive";
import { EntryStructuredData } from "@/components/seo/StructuredData";
import { EntryArticle } from "@/components/content/EntryArticle";

/* Rendered per request: entries change from the admin panel, and a stale
   cached page would show a draft that was just unpublished. */
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getPublishedBySlug("signal", slug);
  if (!entry) return {};
  return entryMetadata(entry, (await getSiteSettings()).shareImage);
}

export default async function SignalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  /* Null means no such slug or still a draft — both 404. */
  const entry = await getPublishedBySlug("signal", slug);
  if (!entry) notFound();

  const [all, settings] = await Promise.all([listPublished("signal"), getSiteSettings()]);
  const numbered = numberedSignalArchive(all);
  const signalNumber = numbered.find((item) => item.entry.id === entry.id)?.number;
  const { previous, next } = neighbours(numbered.map((item) => item.entry), slug);

  return (
    <>
      <EntryStructuredData entry={entry} />
      <EntryArticle entry={entry} previous={previous} next={next} signalNumber={signalNumber} showSignalDates={settings.showSignalDates} />
    </>
  );
}
