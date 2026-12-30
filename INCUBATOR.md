# Projects Incubator

The existing pixel egg becomes a staged campaign only when its administrator enables one. The new Supabase migration is additive and seeds a disabled, empty campaign; the current public Projects page and egg remain unchanged until you intentionally save an enabled campaign.

## Rollout

1. Review the PR, then run `supabase/incubator-settings.sql` in the Spectre Rex Supabase SQL Editor. This migration does not modify existing Projects, Signals, settings, team or campaign emails. Re-running it preserves the existing Incubator row.
2. After merging and deployment, open `/admin/incubator`, create a campaign and configure the heading, accent, fragments and final hatch. Each fragment can contain text, artwork, alt text, tap count or scroll trigger, and an optional destination button/link. Save is explicit; the admin preview uses the unsaved draft and no visitor storage. Disable the campaign to restore the original egg. Start a new campaign draft for a new announcement (saving replaces the current campaign, so retain the previous copy separately if wanted).
3. Set the number of unlocked stages. Only those stages may reach visitors; the final hatch remains sealed until the last stage is unlocked. Edits are checked server-side and concurrent saves require a matching revision. No project entry is automatically published and no Resend campaign is sent.
4. The final stage splits the original egg and runs an original pixel-aligned dragon entrance/fire wipe followed by an idle fire puff. Visitors may replay the hatch. Reduced-motion users receive a still dragon and immediate final reveal. Interaction progress is tab-session-local and stores stage IDs only; no new analytics tag or visitor identifier is introduced.

## Data boundary

- Admin access uses the existing allowlisted magic-link and desktop-only guard. Database RLS denies browser client reads/writes; the server projects the validated config to unlocked fragments only. Future titles, artwork URLs, body and destination links are omitted from the public client. Locked stage placeholders carry only a position and the public total count.
- Artwork uses the existing Supabase public media uploader (or a bundled raster path). Because media objects are public at their URLs, never upload embargoed/confidential images to this bucket until they may be shared; use a text placeholder until release. Admin-only access does not make public storage private.
- Tap/scroll interactions are presentation, not a private-data access control; already-released fragments are intentionally public, and visitors can inspect them. No tracking or private URL is added.

## Verification

`npm run typecheck`, `node --experimental-strip-types --test tests/*.test.mjs`, and the production build. The new model tests cover safe default, release projection, validation, links, studio raster URLs, migration and pixel animation frames. The local browser fixture exercised actual React tap and scroll stages, final animation, replay, native styling, the admin draft controls, failed unauthorised save, and original Projects fallback. Fixture routes are not part of the PR. Live Supabase save/upload verification requires the owner-run migration and deployment; no production rows were edited or uploaded during development.
