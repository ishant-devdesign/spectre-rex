# GA4 deployment and verification

The production property uses measurement ID `G-DELZZBKLTV`. A valid `NEXT_PUBLIC_GA_ID` may override the default at build time. Analytics only runs on `https://spectrerex.com`, not localhost, preview deployments or administrative pages. The script is fetched only after an explicit analytics opt-in. Existing version-1 decisions are respected; Necessary only and revocation do not enable tracking. Analytics cookies are deleted when consent is revoked.

## Google Analytics stream configuration (required)

This site sends explicit `page_view` events for the public route and disables the tag's default automatic page views. In GA4 Admin → Data collection and modification → Data streams → the Spectre Rex web stream → Enhanced Measurement settings:

- **Required: Page views → Show advanced settings → Page changes based on browser history events must be off** to prevent duplicate SPA page views. `send_page_view: false` only suppresses the initial config page view. Turn this off at the same time as deployment, before validating the new code.
- Turn off automatic form interactions and site search, so searches or submission fields cannot be collected inadvertently.
- Other enhanced features such as scrolling, outbound link clicks and file downloads may remain enabled for opted-in public users **only after verifying that navigation into admin/auth routes never emits them**. If that cannot be verified, turn those features off too.

These are property settings and are not part of source deployment. See Google's [manual page views guidance](https://developers.google.com/analytics/devguides/collection/ga4/views). Keep advertising consent denied. Manual page views deliberately omit all URL parameters and fragments, including UTMs, because these could contain identifiers; campaign attribution from these parameters is consequently not guaranteed.

## Verify after deployment

1. In a fresh browser profile, open the production home page with DevTools Network and a GA4 Realtime report open. Before choosing, verify there is no `gtag/js` request or `g/collect` request for this property.
2. Select Necessary only: same expected result, including public navigation and refresh.
3. Open Cookie settings in the footer, opt in, and verify one `page_view` for the current page. Navigate to Studio, Projects, a project detail, and Back; each path should produce one page view with no query string or fragment. Reload to check that stored opt-in is honoured.
4. Revoke via Cookie settings, confirm the analytics cookies are cleared and there are no new analytics requests for the property. Load `/admin/login` directly in a clean or consented profile; neither should load analytics code.
5. Compare the event names and paths observed in Network with Realtime/DebugView. Standard reports can take longer; zero past reports do not by themselves establish a broken tag. An ad blocker, reporting filter or lack of opted-in visitors can also explain a low count.

Do not use artificial or consent-free production hits to inflate analytics.
