import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { TransitionLink } from "@/components/transition/TransitionLink";
import { Reveal } from "@/components/motion/bits";
import { PageHero } from "@/components/sections/PageHero";
import { BlockRenderer } from "@/components/content/BlockRenderer";
import { SignalArtwork } from "@/components/sections/SignalArtwork";
import { signalArtworkSource, visibleSignalDate } from "@/lib/signal-archive";
import { signalStudioLink } from "@/lib/signal-studio-links";
import type { PublicEntry } from "@/lib/entries";

function EndOfTransmission({ kind, code }: { kind: string; code?: string }) {
  return (
    <div aria-hidden className="mt-20 flex items-center gap-4 border-t border-ink/10 pt-8">
      <span className="font-pixel text-[10px] tracking-[0.3em] text-ink/40 uppercase">
        End of transmission
      </span>
      <span className="h-px flex-1 bg-ink/12" />
      <span className="font-pixel text-[10px] tracking-[0.3em] text-ink/30 uppercase">
        {kind === "signal" ? "SIG" : "PRJ"}{code ? ` ${code}` : ""}
      </span>
    </div>
  );
}

export function EntryArticle({
  entry,
  previous,
  next,
  chrome = true,
  signalNumber,
  showSignalDates = false,
}: {
  entry: PublicEntry;
  previous?: PublicEntry | null;
  next?: PublicEntry | null;
  chrome?: boolean;
  signalNumber?: number;
  showSignalDates?: boolean;
}) {
  const isSignal = entry.kind === "signal";
  const label = isSignal ? "SIGNAL" : "PROJECT";
  const displayCode = isSignal ? (signalNumber ? String(signalNumber) : undefined) : entry.code;
  const heroSource = isSignal ? signalArtworkSource(entry.heroImage) : entry.heroImage;
  const signalDate = isSignal ? visibleSignalDate(entry, showSignalDates) : null;
  const indexHref = entry.kind === "signal" ? "/signals" : "/projects";
  const studioLink = chrome ? signalStudioLink(entry.kind, entry.slug) : null;

  return (
    <>
      <PageHero
        above={
          chrome ? (
            <Reveal delay={0.3} y={16} scroll={false}>
              <TransitionLink
                href={indexHref}
                className="group inline-flex items-center gap-2 font-pixel text-[11px] tracking-[0.3em] text-paper/50 uppercase transition-colors hover:text-spectre"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
                All {entry.kind}s
              </TransitionLink>
            </Reveal>
          ) : null
        }
        titleNode={
          <>
            <Reveal delay={0.4} y={16} scroll={false} className="mt-12">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <span className="font-pixel text-[11px] tracking-[0.3em] text-paper/50 uppercase">
                  {label}{displayCode ? ` ${displayCode}` : ""}
                </span>
                {signalDate && (
                  <time dateTime={signalDate.iso} className="font-pixel text-[11px] tracking-[0.18em] text-paper/65">{signalDate.label}</time>
                )}
                {!isSignal && entry.dateLabel ? (
                  <span className="font-pixel text-[11px] tracking-[0.18em] text-paper/40">
                    {entry.dateLabel}
                  </span>
                ) : null}
              </div>
            </Reveal>
            <Reveal delay={0.5} y={20} scroll={false}>
              <h1 className="mt-7 font-display text-[clamp(2.4rem,6.4vw,5.4rem)] leading-[0.98] font-extrabold tracking-[-0.04em]">
                {entry.title}
              </h1>
            </Reveal>
            {entry.subtitle ? (
              <Reveal delay={0.58} y={18} scroll={false}>
                <p className="mt-6 max-w-[46ch] font-display text-[1.25rem] leading-snug font-semibold text-paper/60 md:text-[1.5rem]">
                  {entry.subtitle}
                </p>
              </Reveal>
            ) : null}
          </>
        }
      />

      {heroSource ? (
        <section className="bg-paper">
          <div className="mx-auto max-w-[1440px] px-5 pt-16 md:px-10 md:pt-24">
            <Reveal y={28}>
              {isSignal ? (
                <SignalArtwork title={entry.title} slug={entry.slug} number={signalNumber} source={heroSource} eager decorative={false} />
              ) : (
                <div className="relative aspect-[16/9] overflow-hidden bg-night">
                  <Image
                    src={heroSource}
                    alt={entry.title}
                    fill
                    priority
                    sizes="(min-width: 1440px) 1360px, 100vw"
                    className="object-cover"
                  />
                </div>
              )}
            </Reveal>
          </div>
        </section>
      ) : null}

      <section className="bg-paper text-ink">
        <div className="mx-auto max-w-[820px] px-5 py-20 md:px-10 md:py-28">
          {entry.summary ? (
            <Reveal y={20}>
              <p className="mb-12 border-l-2 border-spectre pl-6 text-[21px] leading-[1.55] text-ink/85 md:text-[24px]">
                {entry.summary}
              </p>
            </Reveal>
          ) : null}

          {entry.blocks.length > 0 ? (
            <BlockRenderer blocks={entry.blocks} />
          ) : (
            <p className="border border-ink/10 bg-ink/[0.02] px-6 py-14 text-center text-[15px] text-ink/45">
              Nothing written here yet.
            </p>
          )}

          {studioLink ? (
            <aside className="mt-14 border-t border-ink/10 pt-6 text-[16px] leading-relaxed text-ink/65">
              <p>
                Explore how our independent studio approaches{" "}
                <TransitionLink href={studioLink.href} className="font-medium text-ink underline decoration-spectre/60 underline-offset-4 hover:text-spectre">
                  {studioLink.label}
                </TransitionLink>
                {" "}in Gurugram, Delhi NCR.
              </p>
            </aside>
          ) : null}
          <EndOfTransmission kind={entry.kind} code={displayCode} />
        </div>
      </section>

      {chrome && (previous || next) ? (
        <section className="border-t border-ink/10 bg-paper text-ink">
          <div className="mx-auto grid max-w-[1440px] gap-px bg-ink/10 px-0 md:grid-cols-2">
            {[
              { entry: previous, dir: "Previous" as const },
              { entry: next, dir: "Next" as const },
            ].map(({ entry: item, dir }) =>
              item ? (
                <TransitionLink
                  key={dir}
                  href={`/${item.kind}s/${item.slug}`}
                  className="group bg-paper px-5 py-10 transition-colors duration-300 hover:bg-ink hover:text-paper md:px-10 md:py-14"
                >
                  <span className="flex items-center gap-2 font-pixel text-[10px] tracking-[0.3em] text-ink/40 uppercase group-hover:text-paper/50">
                    {dir === "Previous" ? <ArrowLeft className="h-3.5 w-3.5" /> : null}
                    {dir}
                    {dir === "Next" ? <ArrowRight className="h-3.5 w-3.5" /> : null}
                  </span>
                  <p className="mt-4 font-display text-[1.4rem] leading-tight font-bold tracking-[-0.02em] md:text-[1.7rem]">
                    {item.title}
                  </p>
                </TransitionLink>
              ) : (
                <span key={dir} className="bg-paper px-5 py-10 md:px-10" />
              ),
            )}
          </div>
        </section>
      ) : null}
    </>
  );
}
