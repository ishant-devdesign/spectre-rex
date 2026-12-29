import type { Metadata } from "next";
import type { PublicEntry } from "@/lib/entries";
import type { SiteSettings } from "@/lib/site-settings-model";

/**
 * Canonical site identity, shared by metadata, robots, sitemap and
 * structured data so they can never drift apart.
 *
 * Apex is the canonical host: www 308-redirects to it (via next.config.ts
 * and Vercel domain settings), so every absolute URL the site emits must
 * point at the apex or crawlers will chase the redirect and dilute signals.
 */
export const SITE_URL = "https://spectrerex.com";
export const SITE_NAME = "Spectre Rex Studios";
export const SITE_DESCRIPTION =
  "Independent game development studio in Gurugram, India. Spectre Rex Studios creates games and prototypes, game art, UI/UX and web experiences.";
export const SITE_LOCALE = "en_IN";
export const SITE_EMAIL = "hello@spectrerex.com";

/** Absolute URL for a path (or an already-absolute URL, passed through). */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}


/** One description per public entry, using only content the reader can see. */
export function entryDescription(entry: PublicEntry): string {
  const description = (entry.summary.trim() || entry.subtitle.trim()).replace(/\s+/g, " ");
  if (description) return description;
  const title = entry.title.trim() || `${entry.kind === "project" ? "Project" : "Signal"} ${entry.code}`;
  return entry.kind === "project"
    ? `${title} — a published project by ${SITE_NAME}.`
    : `${title} — a studio update from ${SITE_NAME}.`;
}

/** These are public concept and editorial pages, not packaged game releases. */
export function entryMetadata(entry: PublicEntry, defaultShareImage = "/assets/og.png"): Metadata {
  const title = entry.title.trim() ||
    `${entry.kind === "project" ? "Project" : "Signal"} ${entry.code}`;
  const description = entryDescription(entry);
  const url = absoluteUrl(`/${entry.kind}s/${entry.slug}`);
  const image = absoluteUrl(entry.heroImage || defaultShareImage);
  const imageAlt = entry.heroImage ? title : SITE_NAME;
  const commonOg = {
    url, title, description, siteName: SITE_NAME, locale: SITE_LOCALE,
    images: [{ url: image, alt: imageAlt }],
  };

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: entry.kind === "signal"
      ? {
          ...commonOg, type: "article",
          ...(entry.publishedOn ? { publishedTime: entry.publishedOn } : {}),
          modifiedTime: entry.updatedAt.toISOString(),
        }
      : { ...commonOg, type: "website" },
    twitter: {
      card: "summary_large_image", title, description, images: [image],
    },
  };
}

/** JSON-LD embedded in a script must not interpret content as HTML. */
export function serializeJsonLd(value: object): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/** Only explicitly editable public defaults. Canonical host, site identity,
 * indexing and the existing page-specific metadata stay independent. */
export function defaultShareTitle(seoTitle: string): string {
  return seoTitle === "Spectre Rex Studios | Independent Game Development Studio, India" ? SITE_NAME : seoTitle;
}

export function publicDefaultMetadata(settings: SiteSettings): Metadata {
  const shareTitle = defaultShareTitle(settings.seoTitle);
  return {
    title: { default: settings.seoTitle, template: "%s — Spectre Rex Studios" },
    description: settings.seoDescription,
    openGraph: {
      type: "website", siteName: SITE_NAME, locale: SITE_LOCALE, url: SITE_URL,
      title: shareTitle, description: settings.seoDescription, images: [settings.shareImage],
    },
    twitter: {
      card: "summary_large_image", title: shareTitle,
      description: settings.seoDescription, images: [settings.shareImage],
    },
  };
}
