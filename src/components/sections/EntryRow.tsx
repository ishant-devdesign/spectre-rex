import { ListRow } from "@/components/sections/ListRow";
import { Chip } from "@/components/ui/chrome";
import type { PublicEntry } from "@/lib/entries";
import { visibleSignalDate } from "@/lib/signal-archive";

export function EntryRow({
  entry,
  showSummary = true,
  signalNumber,
  showSignalDates = false,
}: {
  entry: PublicEntry;
  showSummary?: boolean;
  signalNumber?: number;
  showSignalDates?: boolean;
}) {
  const isSignal = entry.kind === "signal";
  const label = isSignal ? "SIGNAL" : "PROJECT";
  const number = isSignal ? signalNumber : entry.code;
  const displayLabel = number ? `${label} ${number}` : label;
  const signalDate = isSignal ? visibleSignalDate(entry, showSignalDates) : null;

  return (
    <ListRow
      href={`/${entry.kind}s/${entry.slug}`}
      ariaLabel={`${displayLabel} — ${entry.title}`}
      meta={
        <>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span className="font-pixel text-[11px] tracking-[0.3em] text-ink/50">
              {displayLabel}
            </span>
            {signalDate && (
              <>
                <span aria-hidden className="h-2.5 w-px bg-ink/20" />
                <time dateTime={signalDate.iso} className="font-pixel text-[11px] tracking-[0.14em] text-ink/65">{signalDate.label}</time>
              </>
            )}
            {!isSignal && entry.dateLabel ? (
              <>
                <span aria-hidden className="h-2.5 w-px bg-ink/20" />
                <span className="font-pixel text-[11px] tracking-[0.14em] text-ink/40">
                  {entry.dateLabel}
                </span>
              </>
            ) : null}
          </div>
          <Chip tone="ink">PUBLIC</Chip>
        </>
      }
      title={<span>{entry.title}</span>}
      description={showSummary ? entry.summary : undefined}
    />
  );
}
