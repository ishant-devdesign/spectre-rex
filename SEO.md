# Organic-search implementation and rollout

The studio's public positioning is an independent game development and creative studio in Gurugram, India, offering game development and prototypes, game art/direction, UI/UX and web experiences. The homepage, Studio, Projects, Signals and Contact copy now make this clearer without changing the visual design. The main section pages intentionally retain the shared brand social preview. Dynamic entries use accurate per-entry metadata and schema; a project concept is not represented as a released game.

## Validate on the production deployment

- Check HTTPS, apex canonical URLs and permanent www-to-apex redirects for both the homepage and a deep link.
- Verify `robots.txt` allows the public pages and blocks the private routes; confirm the sitemap lists all published entries (not drafts) and uses real modification dates where available. Production must have the configured database available.
- In Google Search Console, inspect the homepage and the Studio, Projects and Signals landing pages. Run live tests and request indexing for priority URLs after checking their status. A successfully submitted sitemap helps discovery but does not guarantee inclusion or rankings.
- Validate structured data with Google's Rich Results Test, and check mobile Core Web Vitals with PageSpeed Insights; maintain reduced-motion support and avoid hiding essential copy until an animation completes.
- Follow [ANALYTICS.md](ANALYTICS.md) for GA4 consent, stream settings and live verification. Do not change the live stream before the corresponding source deployment. Link the correct Search Console property to GA4 if not already linked, with the property owner's approval.

## Improve non-branded search discovery

- Prioritize precise search intent: independent game development studio in India, game development studio in Gurugram/Gurgaon, game art and creative direction, and game UI/UX or web experience development. These are target themes, not verified high-volume keywords. Use Search Console actual queries to refine them.
- Publish useful, original devlogs, concept breakdowns and real production milestones with meaningful titles, imagery, context, and links to related pages. Expand project entries using genuine material; do not present concepts as shipped titles or invent clients.
- Establish verified studio profiles and relevant inbound links (studio partners, real game development communities, official social profiles, portfolio links). Add actual social profiles to Organization schema only when public and confirmed.
- Track indexed pages and non-branded impressions/clicks alongside opted-in GA4 organic sessions, and review trends over multiple weeks. Avoid promising ranking positions or buying questionable backlinks.

## Local checks

Run `npm ci`, `npm run typecheck`, `npm run build` and `node --experimental-strip-types --test tests/*.test.mjs` using Node 22+ (Node 24 recommended for built-in TypeScript test execution). Core public routes can be tested without a database; real dynamic project/signal detail URLs require the configured database.
