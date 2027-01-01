import {
  absoluteUrl,
  entryDescription,
  serializeJsonLd,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import type { PublicEntry } from "@/lib/entries";
import { configuredSocialProfiles, type SiteSettings } from "@/lib/site-settings-model";

function JsonLd({ value }: { value: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(value) }}
    />
  );
}

/** Public studio identity, rendered only in the marketing layout. */
export function StructuredData({ settings }: { settings: SiteSettings }) {
  const socialUrls = configuredSocialProfiles(settings).map((profile) => profile.url);
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: "Spectre Rex",
    legalName: "Spectre Rex Studios Private Limited",
    url: SITE_URL,
    logo: `${SITE_URL}/assets/Logo.svg`,
    description: settings.seoDescription,
    email: settings.generalEmail,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Plot No. 12, Prem Kunj",
      addressLocality: "Gurugram",
      addressRegion: "Haryana",
      addressCountry: "IN",
    },
    telephone: "+91 721 070 7703",
    foundingDate: "2026",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "business inquiries",
      email: settings.businessEmail,
    },
    knowsAbout: ["Game Development", "Game Art", "Art Direction", "UI/UX Design", "Web Development"],
    ...(socialUrls.length ? { sameAs: socialUrls } : {}),
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: "Spectre Rex",
    url: SITE_URL,
    description: settings.seoDescription,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  return (
    <>
      <JsonLd value={organization} />
      <JsonLd value={website} />
    </>
  );
}

/** Signals are editorial articles; a concept project is only a CreativeWork. */
export function EntryStructuredData({ entry }: { entry: PublicEntry }) {
  const isSignal = entry.kind === "signal";
  const section = isSignal ? "Signals" : "Projects";
  const indexUrl = absoluteUrl(`/${entry.kind}s`);
  const url = absoluteUrl(`/${entry.kind}s/${entry.slug}`);
  const title = entry.title.trim() || `${isSignal ? "Signal" : "Project"} ${entry.code}`;
  const organization = { "@id": `${SITE_URL}/#organization` };
  const content = {
    "@context": "https://schema.org",
    "@type": isSignal ? "BlogPosting" : "CreativeWork",
    "@id": `${url}#content`,
    url,
    name: title,
    description: entryDescription(entry),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    dateModified: entry.updatedAt.toISOString(),
    ...(entry.heroImage ? { image: absoluteUrl(entry.heroImage) } : {}),
    ...(isSignal ? {
      headline: title,
      author: organization,
      publisher: organization,
      ...(entry.publishedOn ? { datePublished: entry.publishedOn } : {}),
    } : { creator: organization }),
  };

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: section, item: indexUrl },
      { "@type": "ListItem", position: 3, name: title, item: url },
    ],
  };

  return (
    <>
      <JsonLd value={content} />
      <JsonLd value={breadcrumbs} />
    </>
  );
}
