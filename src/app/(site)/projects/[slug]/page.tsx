import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedBySlug, listPublished, neighbours } from "@/lib/entries";
import { getSiteSettings } from "@/lib/site-settings";
import { entryMetadata } from "@/lib/seo";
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
  const entry = await getPublishedBySlug("project", slug);
  if (!entry) return {};
  return entryMetadata(entry, (await getSiteSettings()).shareImage);
}

export default async function ProjectArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  /* Null means no such slug or still a draft — both 404. */
  const entry = await getPublishedBySlug("project", slug);
  if (!entry) notFound();

  const all = await listPublished("project");
  const { previous, next } = neighbours(all, slug);

  return (
    <>
      <EntryStructuredData entry={entry} />
      <EntryArticle entry={entry} previous={previous} next={next} />
    </>
  );
}
