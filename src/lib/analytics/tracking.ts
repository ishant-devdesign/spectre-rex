/** Shared consent and tracking logic. All public analytics is explicitly opt-in. */
export const CONSENT_KEY = "srx:cookie-consent";
export const CONSENT_VERSION = 1;
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() || "G-DELZZBKLTV";
export const PRODUCTION_ORIGIN = "https://spectrerex.com";

export type Consent = { necessary: true; analytics: boolean; version: number };
export const DEFAULT_CONSENT: Consent = {
  necessary: true,
  analytics: false,
  version: CONSENT_VERSION,
};

export function validateConsent(value: unknown): Consent | null {
  if (!value || typeof value !== "object") return null;
  const parsed = value as Partial<Consent>;
  if (parsed.version !== CONSENT_VERSION || parsed.necessary !== true || typeof parsed.analytics !== "boolean") return null;
  return { ...DEFAULT_CONSENT, analytics: parsed.analytics };
}

export function parseConsent(raw: string | null): Consent | null {
  try { return validateConsent(raw ? JSON.parse(raw) : null); }
  catch { return null; }
}

export function isProductionAnalyticsOrigin(origin: string): boolean {
  return origin === PRODUCTION_ORIGIN;
}

export function isPublicAnalyticsPath(path: string | null): path is string {
  return path !== null && (
    ["/", "/studio", "/projects", "/signals", "/contact", "/press", "/cookies"].includes(path) ||
    /^\/(projects|signals)\/[^/?#]+\/?$/.test(path)
  );
}

// Never include query strings, fragments or an admin/auth referrer in an event.
export function safeAnalyticsReferrer(referrer: string, origin: string): string {
  try {
    const url = new URL(referrer);
    if (url.origin === origin) {
      return isPublicAnalyticsPath(url.pathname) ? `${url.origin}${url.pathname}` : "";
    }
    return url.protocol === "https:" || url.protocol === "http:" ? `${url.origin}/` : "";
  } catch {
    return "";
  }
}

const consentDefault = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
  functionality_storage: "granted",
  personalization_storage: "denied",
  security_storage: "granted",
} as const;

const consentUpdate = (granted: boolean) => ({
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: granted ? "granted" : "denied",
});

// Static campaign labels only. Never forward arbitrary query values or UTM terms.
const CAMPAIGN_SOURCES = {
  linkedin: "social",
  github: "referral",
  instagram: "social",
  threads: "social",
  x: "social",
  newsletter: "email",
} as const;
const CAMPAIGN_NAMES = ["studio_profile", "project_updates", "signals_editorial"] as const;

export function safeLandingCampaign(search: string) {
  const params = new URLSearchParams(search);
  const sources = params.getAll("utm_source");
  const mediums = params.getAll("utm_medium");
  const names = params.getAll("utm_campaign");
  if (sources.length !== 1 || mediums.length !== 1 || names.length !== 1) return null;
  const source = (Object.keys(CAMPAIGN_SOURCES) as (keyof typeof CAMPAIGN_SOURCES)[])
    .find((candidate) => candidate === sources[0]);
  const name = CAMPAIGN_NAMES.find((candidate) => candidate === names[0]);
  if (!source || !name || mediums[0] !== CAMPAIGN_SOURCES[source]) return null;
  return {
    campaign_source: source,
    campaign_medium: CAMPAIGN_SOURCES[source],
    campaign_name: name,
  };
}

const LEAD_CHANNELS = ["general", "press", "business"] as const;
const CONTACT_PLACEMENTS = [
  "contact_hero",
  "contact_channel",
  "contact_fallback",
  "footer",
  "navigation",
  "press",
] as const;
export type ContactPlacement = (typeof CONTACT_PLACEMENTS)[number];

interface AnalyticsAdapter {
  origin: string;
  referrer: string;
  landingSearch?: () => string;
  title: () => string;
  prepareQueue: () => void;
  command: (...args: unknown[]) => void;
  setDisabled: (disabled: boolean) => void;
  loadTag: (id: string) => void;
  clearCookies: () => void;
}

/**
 * One controller per browser document, regardless of React remounts.
 * Disable the stream's automatic history-based page views (see ANALYTICS.md),
 * which otherwise bypass manual page-view deduplication.
 */
export function createAnalyticsTracker(id: string, adapter: AnalyticsAdapter) {
  let consent = false;
  let path: string | null = null;
  let initialized = false;
  let enabled = false;
  let previousPage: string | null = null;
  const configured = /^G-[A-Z0-9]+$/.test(id) && isProductionAnalyticsOrigin(adapter.origin);

  function sync() {
    if (!configured) return;
    if (!consent || !isPublicAnalyticsPath(path)) {
      adapter.setDisabled(true);
      if (enabled) adapter.command("consent", "update", consentUpdate(false));
      enabled = false;
      previousPage = null;
      return;
    }

    const location = `${adapter.origin}${path}`;
    const referrer = previousPage ?? safeAnalyticsReferrer(adapter.referrer, adapter.origin);
    if (!initialized) {
      adapter.prepareQueue();
      adapter.command("consent", "default", consentDefault);
      adapter.setDisabled(false);
      adapter.command("consent", "update", consentUpdate(true));
      adapter.command("js", new Date());
      // Read only on a consented public landing, never on subsequent SPA routes.
      let sameSiteReferrer = false;
      try { sameSiteReferrer = new URL(adapter.referrer).origin === adapter.origin; } catch {}
      const campaign = sameSiteReferrer ? null : safeLandingCampaign(adapter.landingSearch?.() ?? "");
      adapter.command("config", id, {
        ...campaign,
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: location,
        page_referrer: referrer,
        cookie_expires: 365 * 24 * 60 * 60,
      });
      initialized = true;
      enabled = true;
      adapter.loadTag(id);
    } else if (!enabled) {
      adapter.setDisabled(false);
      adapter.command("consent", "update", consentUpdate(true));
      enabled = true;
    }

    if (location !== previousPage) {
      // Keep the vendor's automatic events, if any, scoped to the public URL.
      // Updating config never sends a page_view; the next command is the only one.
      adapter.command("config", id, {
        update: true,
        send_page_view: false,
        page_location: location,
        page_referrer: referrer,
      });
      adapter.command("event", "page_view", {
        send_to: id,
        page_location: location,
        page_referrer: referrer,
        page_title: adapter.title(),
      });
      previousPage = location;
    }
  }

  function contactEvent(
    name: "generate_lead" | "contact_click",
    category: Record<string, string>,
    browserPath: string,
  ) {
    if (!configured || !consent || !enabled || !isPublicAnalyticsPath(path) || path !== browserPath) return;
    adapter.command("event", name, {
      send_to: id,
      page_location: `${adapter.origin}${path}`,
      ...category,
    });
  }

  return {
    trackContactLead(channel: unknown, browserPath: string) {
      if (browserPath !== "/contact") return;
      const matched = LEAD_CHANNELS.find((candidate) => candidate === channel);
      if (matched) contactEvent("generate_lead", { lead_channel: matched }, browserPath);
    },
    trackContactClick(placement: unknown, browserPath: string) {
      const matched = CONTACT_PLACEMENTS.find((candidate) => candidate === placement);
      if (matched) contactEvent("contact_click", { contact_method: "email", contact_placement: matched }, browserPath);
    },
    setConsent(granted: boolean) {
      const revoked = consent && !granted;
      consent = granted;
      sync();
      if (revoked) adapter.clearCookies();
    },
    setPath(pathname: string | null) {
      path = pathname;
      sync();
    },
  };
}
