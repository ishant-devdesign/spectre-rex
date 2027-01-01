/** Public, non-secret settings only. Keep defaults equal to the current site. */
export interface SiteSettings {
  showSignalDates: boolean;
  seoTitle: string;
  seoDescription: string;
  shareImage: string;
  footerTagline: string;
  generalEmail: string;
  supportEmail: string;
  pressEmail: string;
  businessEmail: string;
  instagramUrl: string;
  youtubeUrl: string;
  threadsUrl: string;
  linkedinUrl: string;
}

export const DEFAULT_SITE_SETTINGS: Readonly<SiteSettings> = Object.freeze({
  showSignalDates: false,
  seoTitle: "Spectre Rex Studios | Independent Game Development Studio, India",
  seoDescription: "Independent game development studio in Gurugram, India. Spectre Rex Studios creates games and prototypes, game art, UI/UX and web experiences.",
  shareImage: "/assets/og.png",
  footerTagline: "An independent game studio crafting memorable games and digital experiences — bold ideas, built pixel by pixel.",
  generalEmail: "hello@spectrerex.com",
  supportEmail: "support@spectrerex.com",
  pressEmail: "press@spectrerex.com",
  businessEmail: "work@spectrerex.com",
  instagramUrl: "",
  youtubeUrl: "",
  threadsUrl: "",
  linkedinUrl: "",
});

export type SiteSettingKey = keyof SiteSettings;
const keys = Object.keys(DEFAULT_SITE_SETTINGS) as SiteSettingKey[];
const EMAIL_KEYS = ["generalEmail", "supportEmail", "pressEmail", "businessEmail"] as const;
export const SOCIAL_FIELDS = [
  { key: "instagramUrl", name: "Instagram", label: "IG", hosts: ["instagram.com", "www.instagram.com"] },
  { key: "threadsUrl", name: "Threads", label: "TH", hosts: ["threads.com", "www.threads.com", "threads.net", "www.threads.net"] },
  { key: "youtubeUrl", name: "YouTube", label: "YT", hosts: ["youtube.com", "www.youtube.com"] },
  { key: "linkedinUrl", name: "LinkedIn", label: "in", hosts: ["linkedin.com", "www.linkedin.com"] },
] as const;

export type SettingsErrors = Partial<Record<SiteSettingKey, string>>;

function secureUrl(value: string): URL | null {
  if (!value || value.length > 2048 || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes(".")) return null;
    return url;
  } catch {
    return null;
  }
}

type SocialField = (typeof SOCIAL_FIELDS)[number];

function validSocialUrl(field: SocialField, value: string): boolean {
  const url = secureUrl(value);
  if (!url || !(field.hosts as readonly string[]).includes(url.hostname) ||
    url.pathname === "/" || url.search || url.hash) return false;
  // Threads is new: accept its canonical /@handle profile route (both
  // platform-owned domains). Do not accept posts or a generic platform home.
  if (field.key === "threadsUrl") return /^\/@[a-zA-Z0-9._]+\/?$/.test(url.pathname);
  return true;
}

/** The only public source of social links. No defaults, placeholders or
 * legacy X data; an invalid value never reaches a rendered href or sameAs. */
export function configuredSocialProfiles(settings: SiteSettings) {
  return SOCIAL_FIELDS.flatMap((field) => {
    const raw = settings[field.key];
    const url = typeof raw === "string" ? raw.trim() : "";
    return url && validSocialUrl(field, url)
      ? [{ key: field.key, name: field.name, label: field.label, url }]
      : [];
  });
}

export function validShareImage(value: string): boolean {
  // Accept the existing bundled/other public raster paths or a public HTTPS
  // image URL. No HTML, SVG, executable schemes, or ambiguous relative URLs.
  if (value.startsWith("/assets/")) return /^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:png|jpe?g|webp|avif|gif)$/i.test(value) && !value.includes("..");
  const url = secureUrl(value);
  return Boolean(url && /\.(?:png|jpe?g|webp|avif|gif)$/i.test(url.pathname) && !url.hash);
}

/** Reject transfer destinations outside the studio-owned domain. Format checking
 * deliberately does not pretend to verify that a mailbox/profile exists. */
function validEmail(value: string): boolean {
  return value.length <= 254 && /^[a-z0-9][a-z0-9._+-]{0,63}@spectrerex\.com$/i.test(value) && !value.includes("..");
}

export function validateSiteSettings(input: unknown): { settings: SiteSettings; errors: SettingsErrors; ok: boolean } {
  const settings: SiteSettings = { ...DEFAULT_SITE_SETTINGS };
  const errors: SettingsErrors = {};
  const raw = input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : {};
  const unknownKeys = Object.keys(raw).filter((key) => !keys.includes(key as SiteSettingKey));
  for (const key of keys) {
    const value = raw[key];
    if (key === "showSignalDates") {
      if (typeof value !== "boolean") errors[key] = "Choose on or off.";
      else settings[key] = value;
      continue;
    }
    if (typeof value !== "string") {
      errors[key] = "Enter a valid value.";
      continue;
    }
    const normalized = value.trim();
    settings[key] = normalized;
    if (/[\u0000-\u001f\u007f]/.test(normalized)) errors[key] = "Use plain text on one line.";
  }
  const textLimits = { seoTitle: 120, seoDescription: 320, footerTagline: 220 } as const;
  for (const [key, limit] of Object.entries(textLimits) as [keyof typeof textLimits, number][]) {
    const value = settings[key];
    if (!value || value.length > limit) errors[key] = `Enter 1–${limit} characters.`;
  }
  if (!validShareImage(settings.shareImage)) errors.shareImage = "Enter a public HTTPS raster image URL or /assets/ image path (PNG, JPEG, WebP, AVIF, GIF).";
  for (const key of EMAIL_KEYS) {
    if (!validEmail(settings[key])) errors[key] = "Enter an existing @spectrerex.com alias, with no spaces or parameters.";
  }
  for (const field of SOCIAL_FIELDS) {
    const value = settings[field.key];
    if (!value) continue;
    if (!validSocialUrl(field, value)) {
      errors[field.key] = `Enter a clean HTTPS ${field.name} profile/channel URL, or leave blank.`;
    }
  }
  return { settings, errors, ok: !unknownKeys.length && Object.keys(errors).length === 0 };
}

/** Decode database row defensively; never expose values that fail validation. */
export function safeSiteSettings(input: unknown): SiteSettings {
  const result = validateSiteSettings(input);
  if (result.ok) return result.settings;
  const settings = { ...result.settings };
  for (const key of Object.keys(result.errors) as SiteSettingKey[]) {
    if (key === "showSignalDates") settings.showSignalDates = DEFAULT_SITE_SETTINGS.showSignalDates;
    else settings[key] = DEFAULT_SITE_SETTINGS[key];
  }
  return settings;
}
