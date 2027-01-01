import { listPublishedRoutes } from "@/lib/entries";
import { SITE_URL } from "@/lib/seo";
import { buildSitemapResponse } from "@/lib/public-sitemap";

// Public detail/archive routes query the current publication state. Do not
// leave an ISR sitemap serving an old inventory if the database changed.
export const dynamic = "force-dynamic";

export async function GET() {
  return buildSitemapResponse(SITE_URL, listPublishedRoutes);
}
