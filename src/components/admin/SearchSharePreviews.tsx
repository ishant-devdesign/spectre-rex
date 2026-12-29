"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { DEFAULT_SITE_SETTINGS, validShareImage, type SiteSettings } from "@/lib/site-settings-model";
import { defaultShareTitle } from "@/lib/seo";

function ShareArtwork({ image }: { image: string }) {
  const [configuredFailed, setConfiguredFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const valid = validShareImage(image);
  const useFallback = !valid || configuredFailed;
  const source = useFallback ? DEFAULT_SITE_SETTINGS.shareImage : image;
  const failed = useFallback && (fallbackFailed || (configuredFailed && image === DEFAULT_SITE_SETTINGS.shareImage));

  return (
    <>
      <div className="relative grid aspect-[1.91/1] w-full place-items-center overflow-hidden border-b border-paper/10 bg-white/[0.04]">
        {!failed ? (
          // Public metadata URLs may use any valid HTTPS raster host, so we
          // intentionally use an ordinary browser image, not a server proxy.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={source}
            src={source}
            alt={useFallback ? "Default Spectre Rex social share artwork" : "Configured social share artwork"}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => useFallback ? setFallbackFailed(true) : setConfiguredFailed(true)}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 text-center text-xs text-paper/50">
            <ImageOff aria-hidden className="h-7 w-7" />
            Social artwork is unavailable.
          </div>
        )}
      </div>
      {useFallback && (
        <p role="status" className="border-b border-paper/10 px-3 py-2 text-xs leading-relaxed text-amber-300">
          {valid ? "The configured image could not load." : "Enter a valid public image URL or /assets/ raster path."}
          {" "}{failed ? "The default artwork is unavailable as well." : "Previewing the built-in artwork instead."}
        </p>
      )}
    </>
  );
}

/** This previews metadata only; final appearance depends on the crawler/app. */
export function SearchSharePreviews({ values }: { values: SiteSettings }) {
  const shareImage = values.shareImage.trim();
  const shareTitle = defaultShareTitle(values.seoTitle.trim());
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <section aria-labelledby="search-preview-title" className="min-w-0">
        <h3 id="search-preview-title" className="mb-2 font-pixel text-[10px] tracking-[0.22em] text-paper/60 uppercase">Search preview</h3>
        <div className="min-w-0 border border-paper/10 bg-night p-4">
          <p className="text-xs text-paper/40">spectrerex.com</p>
          <p className="mt-1 break-words text-base font-semibold text-spectre">{values.seoTitle}</p>
          <p className="mt-1 break-words text-sm leading-relaxed text-paper/65">{values.seoDescription}</p>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-paper/45">Illustrative search listing. Search engines may rewrite the title or description.</p>
      </section>
      <section aria-labelledby="social-preview-title" className="min-w-0">
        <h3 id="social-preview-title" className="mb-2 font-pixel text-[10px] tracking-[0.22em] text-paper/60 uppercase">Social share preview</h3>
        <div className="min-w-0 overflow-hidden border border-paper/10 bg-night">
          <ShareArtwork key={shareImage} image={shareImage} />
          <div className="min-w-0 p-4">
            <p className="text-xs text-paper/40">spectrerex.com</p>
            <p className="mt-1 break-words text-base font-semibold text-spectre">{shareTitle}</p>
            <p className="mt-1 break-words text-sm leading-relaxed text-paper/65">{values.seoDescription}</p>
          </div>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-paper/45">Representative Open Graph card (1.91:1). Platforms can crop, omit or cache the image. Unsaved changes are shown here only.</p>
      </section>
    </div>
  );
}
