# GA4 deployment and verification

The production property uses measurement ID `G-DELZZBKLTV`. A valid `NEXT_PUBLIC_GA_ID` may override the default at build time. Analytics only runs on `https://spectrerex.com`, not localhost, preview deployments or administrative pages. The script is fetched only after an explicit analytics opt-in. Existing version-1 decisions are respected; Necessary only and revocation do not enable tracking. Analytics cookies are deleted when consent is revoked.

## Google Analytics stream configuration (required)

This site sends explicit `page_view` events for the public route and disables the tag's default automatic page views. In GA4 Admin → Data collection and modification → Data streams → the Spectre Rex web stream → Enhanced Measurement settings:

- **Required: Page views → Show advanced settings → Page changes based on browser history events must be off** to prevent duplicate SPA page views. `send_page_view: false` only suppresses the initial config page view. Turn this off at the same time as deployment, before validating the new code.
- Turn off automatic form interactions and site search, so searches or submission fields cannot be collected inadvertently.
- Keep **automatic outbound clicks disabled**: they can include raw destination URLs (including mailto addresses), which this scoped contact measurement deliberately does not send. Other enhanced features such as scrolling and file downloads may remain enabled for opted-in public users **only after verifying that navigation into admin/auth routes never emits them**. If that cannot be verified, turn those features off too.

Verified Dec 31, 2026 in the Spectre Rex web stream: page-history events, site search, automatic form interactions, and outbound clicks are off; email redaction is on. Scrolling, video, and file download settings were not changed. Re-check after any stream settings change. These are property settings and are not part of source deployment. See Google's [manual page views guidance](https://developers.google.com/analytics/devguides/collection/ga4/views). Keep advertising consent denied. Manual page views and contact events deliberately omit all URL parameters and fragments because these could contain identifiers. Only the finite public campaign labels listed below are recognised on a consented first public landing, through Google’s [campaign configuration](https://developers.google.com/analytics/devguides/collection/ga4/reference/config); no raw query strings, `utm_term` or free-form identifiers are forwarded.

## Meaningful studio inquiries

- `generate_lead`: one event after a non-honeypot contact form POST has an HTTP success and an explicit `{ok:true}` response (the relay succeeded). Failed validation, network errors, unsuccessful sends, hidden-field bot submissions, a mere attempt, and opening the contact page are not leads. Parameter `lead_channel` is strictly one of `general`, `press`, `business`. The Spectre Rex property already has the code-based **generate_lead key event configured on Dec 31, 2026**, counting once per event, no default monetary value. It will report only once this change is deployed and a real, consented, accepted form submission occurs.
- `contact_click`: a separate intent event on explicitly marked studio email links, not a successful email or lead. Parameters: `contact_method=email` and `contact_placement` (one of `contact_hero`, `contact_channel`, `contact_fallback`, `footer`, `navigation`, `press`). Do not mark this as a lead key event. To use these categories in reports, create matching event-scoped custom dimensions if desired.
- The same public-only, production-apex, explicitly opted-in tracker handles both events. The form does not load the tracker on submit, and tracking cannot change delivery or user-facing success. No form content, submitter identity, email target, link text, arbitrary event labels or raw query string are sent. No retroactive lead events on opt-in or after revocation.
- Genuine external traffic and inquiries only; ordinary browsing tests should never send live test leads. Use a separate test fixture or an explicitly authorised test destination before any production end-to-end confirmation.

## Tagged links for outside sharing

Use these exact, non-identifying campaign values (no paid ads implied). Share them on the corresponding external channel whenever you actually publish a post or update:

| Where / purpose | Example URL |
|---|---|
| LinkedIn studio overview | [Studio](https://spectrerex.com/studio?utm_source=linkedin&utm_medium=social&utm_campaign=studio_profile) |
| GitHub project listing | [Projects](https://spectrerex.com/projects?utm_source=github&utm_medium=referral&utm_campaign=project_updates) |
| Instagram studio profile | [Home](https://spectrerex.com/?utm_source=instagram&utm_medium=social&utm_campaign=studio_profile) |
| Threads editorial posts | [Signals](https://spectrerex.com/signals?utm_source=threads&utm_medium=social&utm_campaign=signals_editorial) |
| X project updates | [Projects](https://spectrerex.com/projects?utm_source=x&utm_medium=social&utm_campaign=project_updates) |
| Opted-in newsletter editorial | [Signals](https://spectrerex.com/signals?utm_source=newsletter&utm_medium=email&utm_campaign=signals_editorial) |

Approved sources and mediums are exactly the pairs above, with any one of three campaign names: `studio_profile`, `project_updates`, `signals_editorial`. The first consented public landing may apply these categories to GA configuration; malformed, unknown or duplicate fields are ignored. If a visitor navigates away before opting in, the original campaign may not be available. GA's attribution can also depend on ad blockers, session state and reporting delay. Confirm the campaign fields in GA reports after real, consented visitors arrive. Do not use UTMs on internal site navigation or include names, email addresses, subscriber IDs, customer-specific or sensitive terms in tags. Do not put tags on canonical URLs or in the sitemap.

## Local browser regression

With `playwright-core` and Chromium available, start the local production build on port 3000 and run:

```sh
PLAYWRIGHT_MODULE=playwright-core CHROMIUM_PATH=/path/to/chromium APP_ORIGIN=http://127.0.0.1:3000 node tests/contact-measurement.browser.mjs
```

The browser intercepts the production-shaped hostname and forwards requests to localhost; GA and contact POSTs are stubbed. This tests the real public page and form without creating live leads or measurement traffic.

## Verify after deployment

1. In a fresh browser profile, open the production home page with DevTools Network and a GA4 Realtime report open. Before choosing, verify there is no `gtag/js` request or `g/collect` request for this property.
2. Select Necessary only: same expected result, including public navigation and refresh.
3. Open Cookie settings in the footer, opt in, and verify one `page_view` for the current page. Navigate to Studio, Projects, a project detail, and Back; each path should produce one page view with no query string or fragment. Reload to check that stored opt-in is honoured.
4. Revoke via Cookie settings, confirm the analytics cookies are cleared and there are no new analytics requests for the property. Load `/admin/login` directly in a clean or consented profile; neither should load analytics code.
5. In a controlled browser test with the contact response stubbed and GA requests captured but not sent, verify success creates one `generate_lead`, failures and the honeypot create none, and a deliberate separate second message creates one more. Click a marked email link: exactly one `contact_click` with categorical params, without the email destination. Repeat after Necessary only, revocation and an admin route; none should emit.
6. Inspect a tagged external landing after analytics opt-in: the config receives only the three approved campaign fields and the page URL remains query-free. Unknown, repeated or private UTM values cannot become measurement labels.
7. Compare the event names and paths observed in Network with Realtime/DebugView. Standard reports can take longer; zero past reports do not by themselves establish a broken tag. An ad blocker, reporting filter or lack of opted-in visitors can also explain a low count.

Do not use artificial or consent-free production hits to inflate analytics.
