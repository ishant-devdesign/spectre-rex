"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  CONSENT_KEY,
  GA_ID,
  createAnalyticsTracker,
  parseConsent,
  isPublicAnalyticsPath,
  validateConsent,
} from "@/lib/analytics/tracking";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [key: `ga-disable-${string}`]: boolean | undefined;
};

let tracker: ReturnType<typeof createAnalyticsTracker> | undefined;

function browserTracker() {
  if (tracker) return tracker;
  const w = window as unknown as AnalyticsWindow;
  tracker = createAnalyticsTracker(GA_ID, {
    origin: w.location.origin,
    referrer: document.referrer,
    landingSearch: () => w.location.search,
    title: () => document.title,
    prepareQueue() {
      w.dataLayer ??= [];
      // The vendor queue expects the arguments object used in the official snippet.
      w.gtag ??= function () { w.dataLayer!.push(arguments); };
    },
    command(...args) { w.gtag?.(...args); },
    setDisabled(disabled) { w[`ga-disable-${GA_ID}`] = disabled; },
    loadTag(id) {
      const tag = document.createElement("script");
      tag.id = "srx-ga4";
      tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      tag.async = true;
      document.head.appendChild(tag);
    },
    clearCookies() {
      // Remove the analytics cookies on revocation; never remove login or consent cookies.
      for (const name of document.cookie.split(";").map((cookie) => cookie.trim().split("=")[0])) {
        if (name === "_ga" || name.startsWith("_ga_")) {
          document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax; Secure`;
          document.cookie = `${name}=; Max-Age=0; path=/; domain=spectrerex.com; SameSite=Lax; Secure`;
        }
      }
    },
  });
  return tracker;
}

function readConsent(): boolean {
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY))?.analytics === true;
  } catch {
    return false;
  }
}

/** Called only by the contact form after a successful non-honeypot response. */
export function trackAcceptedContact(channel: unknown) {
  // If analytics is not ready, skip measurement; never load it from a submission.
  // A tracking failure must not turn a delivered message into a visible form error.
  try {
    if (readConsent()) tracker?.trackContactLead(channel, window.location.pathname);
  } catch {}
}

/** Basic Consent Mode v2, mounted only by the public-site layout. */
export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    const current = browserTracker();
    current.setConsent(readConsent());
    current.setPath(window.location.pathname);
    const consentChanged = (event: Event) => {
      const consent = (event as CustomEvent<unknown>).detail;
      // Validate the same record format as persisted consent, never truthy strings.
      current.setConsent(validateConsent(consent)?.analytics === true);
    };
    const storageChanged = (event: StorageEvent) => {
      if (event.key === CONSENT_KEY || event.key === null) current.setConsent(readConsent());
    };
    // Before browser history restores a private screen, disable the measurement ID.
    const historyChanged = () => {
      // Stop on a private history entry immediately. Public views are measured
      // after the React route commits instead of using a possibly stale title.
      if (!isPublicAnalyticsPath(window.location.pathname)) current.setPath(null);
    };
    const pageHidden = () => current.setPath(null);
    const pageRestored = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      current.setConsent(readConsent());
      current.setPath(window.location.pathname);
    };
    // The Navigation API sees same-document navigations before the route changes;
    // use it where supported to stop collection before entering a private area.
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    const aboutToNavigate = (event: Event) => {
      const destination = (event as Event & { destination?: { url: string } }).destination;
      if (!destination) return;
      const url = new URL(destination.url);
      if (url.origin !== window.location.origin || !isPublicAnalyticsPath(url.pathname)) {
        current.setPath(null);
      }
    };
    navigation?.addEventListener("navigate", aboutToNavigate);
    window.addEventListener("pagehide", pageHidden);
    window.addEventListener("pageshow", pageRestored);
    window.addEventListener("srx:consent", consentChanged);
    window.addEventListener("storage", storageChanged);
    // Delegation catches keyboard and pointer activation once, including nested
    // icons within links. Only explicitly marked mail links count as contact intent.
    const contactClicked = (event: MouseEvent) => {
      if (!event.isTrusted || event.defaultPrevented || event.button !== 0 || !readConsent()) return;
      const anchor = event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[data-analytics-contact]")
        : null;
      if (!anchor?.getAttribute("href")?.startsWith("mailto:")) return;
      try {
        current.trackContactClick(anchor.dataset.analyticsContact, window.location.pathname);
      } catch {}
    };
    document.addEventListener("click", contactClicked);
    window.addEventListener("popstate", historyChanged);
    return () => {
      document.removeEventListener("click", contactClicked);
      window.removeEventListener("srx:consent", consentChanged);
      window.removeEventListener("storage", storageChanged);
      window.removeEventListener("popstate", historyChanged);
      window.removeEventListener("pagehide", pageHidden);
      window.removeEventListener("pageshow", pageRestored);
      navigation?.removeEventListener("navigate", aboutToNavigate);
      current.setPath(null);
    };
  }, []);

  useEffect(() => {
    if (!isPublicAnalyticsPath(pathname)) {
      browserTracker().setPath(null);
      return;
    }
    // Measure the committed page, not Next's intermediate history changes.
    const frame = window.requestAnimationFrame(() => browserTracker().setPath(pathname));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
}
