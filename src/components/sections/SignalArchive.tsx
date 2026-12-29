import { ArrowUpRight, Star } from "lucide-react";
import type { PublicEntry } from "@/lib/entries";
import { numberedSignalArchive, visibleSignalDate, type IndexedSignal } from "@/lib/signal-archive";
import { Reveal } from "@/components/motion/bits";
import { PixelTag } from "@/components/ui/chrome";
import { TransitionLink } from "@/components/transition/TransitionLink";
import { SignalArtwork } from "@/components/sections/SignalArtwork";

type SignalCardProps = IndexedSignal<PublicEntry> & { featured?: boolean; showSignalDates?: boolean };

function SignalCard({ entry, number, featured = false, showSignalDates = false }: SignalCardProps) {
  const title = entry.title || `Signal ${number}`;
  const summary = entry.summary || entry.subtitle;
  const date = visibleSignalDate(entry, showSignalDates);
  const Heading = featured ? "h2" : "h3";
  return (
    <article className="h-full min-w-0">
      <TransitionLink
        href={`/signals/${entry.slug}`}
        aria-label={`Signal ${number}: ${title}`}
        data-signal-card={number}
        className={`group h-full min-w-0 border border-ink/15 bg-white/35 transition-colors hover:border-ink/45 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ${featured ? "grid items-center md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]" : "flex flex-col"}`}
      >
        {featured ? (
          // Reserve a 16:9 minimum using the in-flow spacer on desktop, then
          // stretch the artwork over the full grid row if the text is taller.
          <div className="relative min-w-0 md:self-stretch md:before:block md:before:aspect-video">
            <SignalArtwork title={title} slug={entry.slug} number={number} source={entry.heroImage} eager className="md:absolute md:inset-0 md:h-full" />
          </div>
        ) : (
          <SignalArtwork title={title} slug={entry.slug} number={number} source={entry.heroImage} />
        )}
        <div className={`flex min-w-0 flex-1 flex-col ${featured ? "p-5 sm:p-7 lg:p-10" : "h-full p-5 sm:p-6"}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-pixel text-[11px] tracking-[0.25em] text-ink/65 uppercase">Signal {number}</span>
            {date && <time dateTime={date.iso} className="font-pixel text-[11px] tracking-[0.16em] text-ink/65">{date.label}</time>}
            {featured && <span className="inline-flex items-center gap-1.5 border border-amber-600/45 bg-amber-200 px-2 py-0.5 font-pixel text-[10px] tracking-[0.16em] text-ink uppercase"><Star className="h-3 w-3 fill-current" aria-hidden="true" /> Featured</span>}
          </div>
          <Heading className={`mt-3 break-words font-display font-extrabold leading-[1.18] tracking-[-0.035em] text-ink ${featured ? "text-[clamp(1.7rem,3.1vw,2.8rem)]" : "text-[1.25rem] md:text-[1.4rem]"}`}>
            {title}
          </Heading>
          {summary && <p className={`mt-3 text-[15px] leading-relaxed text-ink/70 ${featured ? "max-w-[55ch] md:text-base" : "line-clamp-3"}`}>{summary}</p>}
          <div className="mt-auto flex items-center justify-between gap-3 pt-6">
            <span className="font-pixel text-[10px] tracking-[0.24em] text-ink/65 uppercase">Read Signal</span>
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center border border-ink/25 text-ink transition-colors group-hover:border-spectre group-hover:bg-spectre group-hover:text-night group-focus-visible:border-ink group-focus-visible:bg-spectre">
              <ArrowUpRight className="h-4 w-4 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </TransitionLink>
    </article>
  );
}

export function SignalArchive({ entries, showSignalDates = false }: { entries: PublicEntry[]; showSignalDates?: boolean }) {
  const numbered = numberedSignalArchive(entries);
  const featured = numbered[0]?.entry.featured ? numbered[0] : null;
  const rest = featured ? numbered.slice(1) : numbered;

  return (
    <>
      {featured && (
        <section className="border-b border-ink/10 bg-ghost text-ink" aria-label="Featured Signal">
          <div className="mx-auto max-w-[1440px] px-5 py-14 md:px-10 md:py-20">
            <Reveal><PixelTag>Featured transmission</PixelTag></Reveal>
            <Reveal className="mt-7" y={24}><SignalCard {...featured} featured showSignalDates={showSignalDates} /></Reveal>
          </div>
        </section>
      )}
      <section className="bg-paper text-ink" aria-labelledby="signal-archive-heading">
        <div className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-ink/12 pb-7">
            <Reveal y={16}>
              <PixelTag>Archive / Transmissions</PixelTag>
              <h2 id="signal-archive-heading" className="mt-4 font-display text-[2rem] font-extrabold leading-tight tracking-[-0.045em] sm:text-[2.5rem]">{featured ? "More Signals." : "All Signals."}</h2>
            </Reveal>
            <Reveal y={16} delay={0.1}>
              <p className="font-pixel text-[11px] tracking-[0.24em] text-ink/65 uppercase">{entries.length} {entries.length === 1 ? "Entry" : "Entries"}</p>
            </Reveal>
          </div>
          {rest.length ? (
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7" data-signal-grid>
              {rest.map((item, i) => (
                <li key={item.entry.id} className="min-w-0">
                  <Reveal y={24} delay={(i % 3) * 0.075} className="h-full">
                    <SignalCard {...item} showSignalDates={showSignalDates} />
                  </Reveal>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-10 border border-ink/15 bg-white/35 px-6 py-14 text-center text-[15px] text-ink/70">
              {featured ? "More transmissions are on the way." : "No Signals published yet."}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
