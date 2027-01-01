# Organic-search implementation and rollout

The studio's public positioning is an independent game development and creative studio in Gurugram, India, offering game development and prototypes, game art/direction, UI/UX and web experiences. The homepage, Studio, Projects, Signals and Contact copy now make this clearer without changing the visual design. The main section pages intentionally retain the shared brand social preview. Dynamic entries use accurate per-entry metadata and schema; a project concept is not represented as a released game.

## Validate on the production deployment

- Check HTTPS, apex canonical URLs and permanent www-to-apex redirects for both the homepage and a deep link.
- Verify `robots.txt` allows the public pages and blocks the private routes; confirm the sitemap lists all published entries (not drafts) and uses real modification dates where available. Production must have the configured database available.
- In Google Search Console, inspect the homepage and the Studio, Projects and Signals landing pages. Run live tests and request indexing for priority URLs after checking their status. A successfully submitted sitemap helps discovery but does not guarantee inclusion or rankings.
- Validate structured data with Google's Rich Results Test, and check mobile Core Web Vitals with PageSpeed Insights; maintain reduced-motion support and avoid hiding essential copy until an animation completes.
- Follow [ANALYTICS.md](ANALYTICS.md) for GA4 consent, stream settings and live verification. Do not change the live stream before the corresponding source deployment. Link the correct Search Console property to GA4 if not already linked, with the property owner's approval.

## Improve non-branded search discovery

- Keep one primary intent per page: home for independent game studio in India; Studio for game development studio/company in Gurugram/Gurgaon and Delhi NCR (the actual studio location); Projects for original concepts and work in development; Contact for qualified local and wider collaboration inquiries. Signals answer individual educational questions and selected prototype, vertical-slice, game UI and art articles link contextually to the existing Studio page. These are target themes, not verified search volume or ranking claims. Use Search Console actual queries to refine them.
- Publish useful, original devlogs, concept breakdowns and real production milestones with meaningful titles, imagery, context, and links to related pages. Expand project entries using genuine material; do not present concepts as shipped titles or invent clients.
- Establish verified studio profiles and relevant inbound links (studio partners, real game development communities, official social profiles, portfolio links). Add actual social profiles to Organization schema only when public and confirmed.
- Track indexed pages and non-branded impressions/clicks alongside opted-in GA4 organic sessions, and review trends over multiple weeks. Avoid promising ranking positions or buying questionable backlinks.

## Local checks

Run `npm ci`, `npm run typecheck`, `npm run build` and `node --experimental-strip-types --test tests/*.test.mjs` using Node 22+ (Node 24 recommended for built-in TypeScript test execution). Core public routes can be tested without a database; real dynamic project/signal detail URLs require the configured database.

## Editorial publication dates and sitemap refresh

Public Signal/project mutations invalidate the homepage, corresponding archive, affected old/new article URL(s) and `/sitemap.xml`. Draft-only changes do not affect public caching. The sitemap is generated from a lightweight query of current published slugs and modification times, with no public caching. This keeps it consistent with dynamic article and archive routes even when publication changes bypass the Next admin invalidation path. It returns a non-cacheable 503 when a configured database is temporarily unavailable. Detail pages distinguish a missing/unpublished row (404) from a configured database failure (server error), and request-memoize the lookup for metadata and body.

New Signals record the studio's **Asia/Kolkata** calendar day at their first publication, as `published_on` and a `DD.MM.YY` display label. Edits, unpublishing and republishing do not overwrite a recorded first date. Existing public articles missing the original date are not automatically dated based on a subsequent edit. Legacy draft records with evidence of a prior publication are also left undated rather than guessed.

### Verified legacy date correction (no campaign or republish)

1. Open the existing published Signal in Admin → Signals.
2. The sidebar shows **Missing original publication date** only when a stored date is absent.
3. Enter the verified day on which this specific article was actually first public, in the studio's local time; tick the verification checkbox and select **Record verified date**. A future date is rejected, and a date already recorded on another save cannot be replaced.
4. Check the public Signal's date label, `BlogPosting.datePublished`, Open Graph publication time, and sitemap refreshed route after deployment.

This operation updates only the missing date/label on the identified already-published Signal, along with its modification timestamp; it neither changes article content/slug/status nor triggers Resend. Do not apply a blanket "today" backfill to older entries. Undated historical rows with no supported original date should remain undated. Verify legacy dates before unpublishing and republishing, because the old schema did not record publication history for those rows.
