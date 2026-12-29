"use client";

import { useState } from "react";
import { signalArtworkSource, signalMonogram, signalMotifVariant } from "@/lib/signal-archive";

const pixelMotifs = [
  "M2 8h2V6h2V4h2V2h2v2h2v2h2v2h2v2h-2v2h-2v2h-2v2H8v-2H6v-2H4v-2H2z M8 7v4h3V7z",
  "M3 3h5v2H5v3H3z M11 3h5v5h-2V5h-3z M3 11h2v3h3v2H3z M14 11h2v5h-5v-2h3z M8 8h3v3H8z",
  "M2 8h3V6h3V4h3v2h3v2h3v3h-3v2h-3v2H8v-2H5v-2H2z M8 8h3v3H8z",
  "M2 3h15v2H2z M2 8h9v2H2z M13 8h4v2h-4z M2 13h5v2H2z M9 13h8v2H9z",
];

function ArtworkMotif({ title, slug, number }: { title: string; slug: string; number?: number }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 isolate flex flex-col justify-between overflow-hidden bg-night p-[6%] text-paper">
      <div className="pointer-events-none absolute inset-0 bg-grid-night opacity-70" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_80%,#35aee42b,transparent_65%)]" />
      <div className="relative flex items-center justify-between gap-2 font-pixel text-[10px] tracking-[0.23em] text-paper/75 uppercase sm:text-[11px]">
        <span><span className="mr-2 inline-block h-2 w-2 bg-spectre" />SRX / Signals</span>
        <span className="border border-spectre/65 px-2 py-0.5 text-spectre">Archive</span>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-between gap-4">
        <span className="font-display [font-size:clamp(2.8rem,17cqw,8rem)] font-extrabold leading-[0.85] tracking-[-0.07em] text-paper">
          {signalMonogram(title)}<span className="text-spectre">.</span>
        </span>
        <div className="relative grid aspect-square w-[27%] max-w-[138px] shrink-0 place-items-center border border-spectre/45">
          <span className="absolute -top-px -left-px h-4 w-4 border-t-2 border-l-2 border-spectre" />
          <span className="absolute -right-px -bottom-px h-4 w-4 border-r-2 border-b-2 border-spectre" />
          <svg viewBox="0 0 19 19" shapeRendering="crispEdges" className="w-[68%] text-spectre">
            <path d={pixelMotifs[signalMotifVariant(slug)]} fill="currentColor" fillRule="evenodd" />
          </svg>
        </div>
      </div>
      <div className="relative flex items-center gap-3 font-pixel text-[10px] tracking-[0.25em] text-paper/65 uppercase">
        <span>Transmission{number ? ` / ${String(number).padStart(2, "0")}` : ""}</span>
        <span className="h-px flex-1 bg-spectre/45" />
      </div>
    </div>
  );
}

/**
 * Actual hero art when available. The built-in editorial graphic stays behind
 * it and becomes the visible artwork if a URL is missing or fails to load.
 * No unrelated project image, additional asset or fabricated screenshot.
 */
export function SignalArtwork({
  title, slug, number, source, decorative = true, eager = false, className = "",
}: {
  title: string;
  slug: string;
  number?: number;
  source?: string | null;
  decorative?: boolean;
  eager?: boolean;
  className?: string;
}) {
  const src = signalArtworkSource(source);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const showImage = src !== null && failedSource !== src;
  return (
    <div className={`relative isolate aspect-video w-full min-w-0 overflow-hidden bg-night [container-type:inline-size] ${className}`}
      data-signal-artwork={showImage ? "image" : "fallback"}>
      <ArtworkMotif title={title} slug={slug} number={number} />
      {showImage && (
        // Editorial covers are already optimized WebP assets. The browser
        // handles optional remote URLs safely without Next's strict host loader.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={decorative ? "" : title}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          onError={() => setFailedSource(src)}
          className="absolute inset-0 z-10 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.035]"
        />
      )}
    </div>
  );
}
