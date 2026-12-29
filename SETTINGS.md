# Site Settings

The **Settings** tab in the existing authenticated admin panel (`/admin/settings`) manages non-secret public presentation.

## Required one-time migration

Apply [`supabase/site-settings.sql`](supabase/site-settings.sql) in the **same project's Supabase SQL editor** or via the trusted direct Postgres connection. Review the SQL first; deploy the code separately. It only creates the `public.site_settings` singleton, enables RLS, revokes direct client access and inserts the built-in defaults if row 1 does not exist. Re-running the migration does not reset an edited row. Do not run the entire historical schema file just for this feature.

The application's trusted existing `DATABASE_URL` must read and update the new table as the table owner or an equivalently provisioned server-only role. Public and authenticated browser roles have no direct access. The Settings route and its mutation both verify the signed-in Supabase user against the existing server-side admin allowlist. No credentials, API keys, analytics IDs or mail delivery settings are stored.

Without the migration or a working database, the public website retains built-in defaults. The admin settings page reports the database state and disables writes rather than falsely confirming a save.

## Controls

- **Show publication dates** defaults off. It changes only public Signal cards and article labels (including the home Signals preview). Actual verified original dates, admin dates, the sitemap, chronological ordering, and Open Graph/BlogPosting metadata are unaffected.
- Search defaults control the home title, site fallback description, and default sharing image; pages with custom titles/descriptions and articles with their own cover artwork keep them. Canonical domain, crawler directives, analytics and consent remain in code.
- Public share artwork may be an existing `/assets/` raster image or an HTTPS image URL. Use an image already publicly accessible, not a file that requires authentication.
- Footer tagline is plain text.
- Public email aliases are format-checked studio-owned `@spectrerex.com` addresses. The admin must ensure the alias has already been configured and is monitored before saving. These are only contact display and mailto destinations. Resend senders, recipients, reply-to routing, form delivery, and campaign infrastructure are unchanged.
- Optional Instagram, YouTube, X and LinkedIn profile URLs are HTTPS and platform-specific. Enter only genuine studio profiles; unfilled ones keep their existing coming-soon treatment.

Validated settings are persisted together; successful saves invalidate the public layout and settings cache. Defaults are request-safe during outages. Public pages may cache for up to five minutes between changes; admin saves invalidate immediately for subsequent visits.

## Verification

`node --experimental-strip-types --test tests/site-settings.test.mjs` validates defaults, form normalization, field restrictions, safe fallback, metadata and singleton policy. `npm run typecheck` and `npm run build` verify the integrated application. A live database save can only be verified after the migration is authorized and applied.

## Desktop-only administration

Mobile browser user agents (including usual tablet UAs) are redirected to a branded desktop-required notice before reaching admin content. A client viewport gate also prevents mounting admin pages or login forms below 1024 CSS pixels; desktop-mode iPads that report the usual MacIntel/touch combination are restricted as well. The public site and authentication callbacks are unaffected. Device detection is only a UX restriction, not an authorization boundary; the original middleware, trusted server actions and Supabase checks remain necessary.

## Editing safely

Site Settings and Team cards use explicit save buttons. Neither form autosaves. When edits are pending (or an explicit save or share-image upload is in flight), the browser uses its standard unsaved-changes prompt for closing, refreshing, signing out and normal same-tab navigation. Settings links intentionally perform full document navigation so Back and the admin navigation links can use this native protection. Browser prompt wording varies. Opening a link in a new tab does not leave the original form. A successful save or Discard edits clears the guard. A brief desktop-window resize does not discard the draft.

The Search preview and Social share preview are illustrative; both reflect the unsaved form values, and the social preview renders the configured raster image at a representative 1.91:1 crop. Missing or invalid/unavailable artwork is identified and falls back to the built-in image. Upload is optional and uses existing public Supabase media storage; it only prepares an image URL and does not automatically save the settings.
