import { listPublished } from "@/lib/entries";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

export async function GET() {
  // Fixed routes have no stored modification date. The time this response
  // happens to be generated is not evidence that a page changed.
  const staticRoutes = ["/", "/studio", "/projects", "/signals", "/contact", "/press", "/cookies"]
    .map((path) => ({ loc: absoluteUrl(path), lastmod: undefined }));

  try {
    // Local builds can run without a configured database. If the real
    // database is configured but temporarily unavailable, do not replace
    // the valid site map with a misleading, cacheable partial list.
    const options = { throwOnError: Boolean(process.env.DATABASE_URL) };
    const [projects, signals] = await Promise.all([
      listPublished("project", options),
      listPublished("signal", options),
    ]);

    const dynamicRoutes = [...projects, ...signals]
      .filter((entry) => entry.slug)
      .map((entry) => ({
        loc: absoluteUrl(`/${entry.kind}s/${entry.slug}`),
        lastmod: entry.updatedAt?.toISOString(),
      }));

    const all = Array.from(new Map(
      [...staticRoutes, ...dynamicRoutes].map((item) => [item.loc, item]),
    ).values());

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all.map((item) => `  <url>
    <loc>${escapeXml(item.loc)}</loc>${item.lastmod ? `\n    <lastmod>${item.lastmod}</lastmod>` : ""}
  </url>`).join("\n")}
</urlset>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch {
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "300" },
    });
  }
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
