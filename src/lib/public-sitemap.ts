/** Sitemap builder: only live route records, no article body or draft data.
 * The caller's loader is responsible for the published predicate. */
export type SitemapEntry = { kind: "project" | "signal"; slug: string | null; updatedAt: Date };
export const STATIC_PUBLIC_PATHS = ["/", "/studio", "/projects", "/signals", "/contact", "/press", "/cookies"] as const;

export async function buildSitemapResponse(origin: string, loadPublished: () => Promise<SitemapEntry[]>): Promise<Response> {
  try {
    const entries = await loadPublished();
    const routes = [
      ...STATIC_PUBLIC_PATHS.map((path) => ({ path, lastmod: undefined as string | undefined })),
      ...entries.filter((entry) => entry.slug).map((entry) => ({
        path: `/${entry.kind}s/${encodeURIComponent(entry.slug!)}`,
        lastmod: entry.updatedAt.toISOString(),
      })),
    ];
    const all = new Map(routes.map((route) => [route.path, route]));
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      [...all.values()].map((route) => `  <url>\n    <loc>${escapeXml(origin + route.path)}</loc>${route.lastmod ? `\n    <lastmod>${route.lastmod}</lastmod>` : ""}\n  </url>`).join("\n") +
      "\n</urlset>";
    return new Response(xml, { headers: {
      "Content-Type": "text/xml; charset=utf-8",
      // Keep the sitemap in step with dynamic archive/detail routes even
      // when editors change publication state outside the Next admin.
      "Cache-Control": "no-store",
    } });
  } catch {
    // Do not advertise an empty/partial inventory as a successful index.
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: {
      "Cache-Control": "no-store", "Retry-After": "300",
    } });
  }
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
