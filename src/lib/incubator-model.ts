import type { DragonPalette } from "./incubator-dragon";

export const INCUBATOR_TYPES = [
  "Teaser",
  "World clue",
  "Gameplay clue",
  "Character reveal",
  "Title & artwork",
  "Screenshot",
  "Trailer teaser",
  "Release date / wishlist",
  "Final reveal",
] as const;
export type IncubatorType = (typeof INCUBATOR_TYPES)[number];
export type IncubatorTrigger = "tap";
export interface IncubatorStage {
  id: string;
  type: IncubatorType;
  title: string;
  body: string;
  trigger: IncubatorTrigger;
  taps: number;
  image: string;
  imageAlt: string;
  link: string;
  linkLabel: string;
}
export interface IncubatorConfig {
  enabled: boolean;
  heading: string;
  intro: string;
  palette: DragonPalette;
  unlockedCount: number;
  stages: IncubatorStage[];
}
export interface PublicIncubator {
  heading: string;
  intro: string;
  palette: DragonPalette;
  total: number;
  stages: IncubatorStage[];
}
export const defaultIncubator = (): IncubatorConfig => ({
  enabled: false,
  heading: "Something is hatching.",
  intro: "Something is taking shape behind the shell.",
  palette: "ice",
  unlockedCount: 0,
  stages: [],
});
export function blankIncubatorStage(id: string, final = false): IncubatorStage {
  return {
    id,
    type: final ? "Final reveal" : "Teaser",
    title: "",
    body: "",
    trigger: "tap",
    taps: final ? 5 : 3,
    image: "",
    imageAlt: "",
    link: "",
    linkLabel: "",
  };
}
/** Use existing public studio media, or a bundled raster image. Never accept
 * tokenized URLs, private objects, SVG/HTML or unrelated third-party trackers. */
export function validIncubatorImage(
  value: string,
  configured = process.env.NEXT_PUBLIC_SUPABASE_URL,
): boolean {
  if (value.length > 2048 || /[\s\\\u0000-\u001f\u007f]/.test(value))
    return false;
  if (value.startsWith("/assets/"))
    return (
      /^\/assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|avif|gif)$/i.test(
        value,
      ) && !value.includes("..")
    );
  let host = "twfoqaulrwruoniuvhmx.supabase.co";
  try {
    if (configured) host = new URL(configured).hostname;
  } catch {}
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === host &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash &&
      value === url.href &&
      /^\/storage\/v1\/object\/public\/media\/uploads\/\d{4}-\d{2}\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|avif|gif)$/i.test(
        url.pathname,
      )
    );
  } catch {
    return false;
  }
}
export function validIncubatorLink(value: string): boolean {
  if (!value) return true;
  if (value.length > 2048 || /[\s\\\u0000-\u001f\u007f]/.test(value))
    return false;
  if (/^\/(?:projects|signals)\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/i.test(value))
    return true;
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      !!u.hostname.includes(".") &&
      !u.username &&
      !u.password &&
      !u.port
    );
  } catch {
    return false;
  }
}
const storeObject = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
export function validateIncubator(
  input: unknown,
): { ok: true; config: IncubatorConfig } | { ok: false; errors: string[] } {
  const raw = storeObject(input),
    errs: string[] = [],
    config = defaultIncubator();
  const text = (
    x: unknown,
    label: string,
    max: number,
    required = false,
    multiline = false,
  ) => {
    if (typeof x !== "string") {
      errs.push(`${label}: enter text.`);
      return "";
    }
    const v = x.trim();
    if (
      v.length > max ||
      (required && !v) ||
      (multiline
        ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
        : /[\u0000-\u001f\u007f]/
      ).test(v)
    )
      errs.push(
        `${label}: ${required ? "enter 1–" : "maximum "}${max} characters.`,
      );
    return v;
  };
  if (typeof raw.enabled !== "boolean")
    errs.push("Choose whether the Incubator is enabled.");
  else config.enabled = raw.enabled;
  config.heading = text(raw.heading, "Heading", 100, true);
  config.intro = text(raw.intro, "Introduction", 500, true, true);
  if (!["ice", "ember", "violet"].includes(String(raw.palette)))
    errs.push("Choose an existing palette.");
  else config.palette = raw.palette as DragonPalette;
  if (!Array.isArray(raw.stages) || raw.stages.length > 10)
    errs.push("Up to 10 reveal stages are allowed.");
  else {
    if (config.enabled && raw.stages.length < 2)
      errs.push("Add at least one teaser and a final reveal before enabling.");
    if (
      typeof raw.unlockedCount !== "number" ||
      !Number.isInteger(raw.unlockedCount) ||
      raw.unlockedCount < 0 ||
      raw.unlockedCount > raw.stages.length
    )
      errs.push("Invalid number of unlocked stages.");
    else config.unlockedCount = raw.unlockedCount;
    const ids = new Set<string>(),
      stageCount = raw.stages.length;
    config.stages = raw.stages.map((stage, i) => {
      const r = storeObject(stage),
        pre = `Stage ${i + 1}`,
        id = typeof r.id === "string" ? r.id : "",
        required = i < config.unlockedCount;
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id) || ids.has(id))
        errs.push(`${pre}: invalid or duplicate ID.`);
      ids.add(id);
      const type = r.type as IncubatorType;
      if (!INCUBATOR_TYPES.includes(type))
        errs.push(`${pre}: select a content type.`);
      if ((i === stageCount - 1) !== (type === "Final reveal"))
        errs.push(`${pre}: the sole final reveal must be last.`);
      // Read legacy scroll stages as taps, preserving their saved count and ID.
      const trigger: IncubatorTrigger = "tap";
      if (r.trigger !== "tap" && r.trigger !== "scroll")
        errs.push(`${pre}: invalid interaction.`);
      const taps = typeof r.taps === "number" ? r.taps : 0;
      if (!Number.isInteger(taps) || taps < 1 || taps > 20)
        errs.push(`${pre}: enter 1–20 taps.`);
      const title = text(r.title, `${pre} title`, 100, required),
        body = text(r.body, `${pre} copy`, 1500, required, true),
        image = text(r.image, `${pre} image`, 2048),
        imageAlt = text(r.imageAlt, `${pre} image alt text`, 250),
        link = text(r.link, `${pre} link`, 2048),
        linkLabel = text(r.linkLabel, `${pre} link label`, 60, Boolean(r.link));
      if (image && !validIncubatorImage(image))
        errs.push(
          `${pre}: use the studio’s public raster media or an /assets/ path.`,
        );
      if (image && !imageAlt)
        errs.push(`${pre}: describe the image for accessibility.`);
      if (!validIncubatorLink(link))
        errs.push(`${pre}: use a project/Signal path or a safe HTTPS URL.`);
      return {
        id,
        type,
        title,
        body,
        trigger,
        taps,
        image,
        imageAlt,
        link,
        linkLabel,
      };
    });
  }
  return errs.length ? { ok: false, errors: errs } : { ok: true, config };
}
/** Crucial boundary: unlocked stages only. Never pass full DB config to the public client. */
export function publicIncubator(input: unknown): PublicIncubator | null {
  const result = validateIncubator(input);
  if (!result.ok || !result.config.enabled) return null;
  const { heading, intro, palette, stages, unlockedCount } = result.config;
  return {
    heading,
    intro,
    palette,
    total: stages.length,
    stages: stages.slice(0, unlockedCount),
  };
}
/** Clamp visitor progress against current published settings; never reach a locked stage. */
export function clampRevealed(count: number, config: PublicIncubator): number {
  return Math.max(
    0,
    Math.min(
      config.stages.length,
      Number.isFinite(count) ? Math.trunc(count) : 0,
    ),
  );
}
