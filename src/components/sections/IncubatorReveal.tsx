"use client";
import { useCallback, useState, useEffect, useRef } from "react";
import { PixelEgg } from "@/components/ui/PixelEgg";
import { PixelTag } from "@/components/ui/chrome";
import { TransitionLink } from "@/components/transition/TransitionLink";
import { IncubatorDragon } from "@/components/ui/IncubatorDragon";
import { clampRevealed, type PublicIncubator } from "@/lib/incubator-model";

const glow = { ice: "#35aee4", ember: "#f2a05d", violet: "#b58bed" };
const SESSION_KEY = "srx:incubator:revealed-v1";
export function IncubatorReveal({
  config,
  persist = true,
}: {
  config: PublicIncubator;
  persist?: boolean;
}) {
  const [revealed, setRevealed] = useState(0),
    [taps, setTaps] = useState(0),
    [scroll, setScroll] = useState(0),
    [selected, setSelected] = useState(-1),
    [hatching, setHatching] = useState(false),
    [intro, setIntro] = useState(false),
    [replay, setReplay] = useState(0),
    [ready, setReady] = useState(false);
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);
  const locked = clampRevealed(revealed, config);
  const next = config.stages[locked];
  const complete = locked === config.total && config.total > 0;
  const stage =
    selected >= 0 && selected < locked ? config.stages[selected] : undefined;
  const reached = next
    ? next.trigger === "scroll"
      ? scroll
      : taps / next.taps
    : 0;
  const shellProgress = (locked + reached) / Math.max(1, config.total);
  const loadSignature = config.stages.map((s) => s.id).join("|");
  useEffect(() => {
    if (!persist) return;
    let raf = requestAnimationFrame(() => {
      let count = 0;
      try {
        const ids: unknown = JSON.parse(
          sessionStorage.getItem(SESSION_KEY) || "[]",
        );
        if (Array.isArray(ids)) {
          for (const [i, id] of ids.entries()) {
            if (configRef.current.stages[i]?.id !== id) break;
            count++;
          }
        }
      } catch {}
      setRevealed(count);
      setSelected(count - 1);
      setTaps(0);
      setScroll(0);
      setHatching(false);
      setIntro(false);
      setReady(count === configRef.current.total);
    });
    return () => cancelAnimationFrame(raf);
  }, [persist, loadSignature]);
  function completeNext() {
    if (!next) return;
    const n = locked + 1;
    if (n > config.stages.length) return;
    setRevealed(n);
    setSelected(n - 1);
    setTaps(0);
    setScroll(0);
    if (persist) {
      try {
        sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify(config.stages.slice(0, n).map((s) => s.id)),
        );
      } catch {}
    }
    if (n === config.total) {
      setIntro(true);
      setHatching(true);
      setReady(false);
      setReplay((v) => v + 1);
    }
  }
  function poke() {
    if (!next || next.trigger !== "tap") return;
    if (taps + 1 >= next.taps) completeNext();
    else setTaps(taps + 1);
  }
  const onReveal = useCallback(() => {
    setReady(true);
    setHatching(false);
  }, []);
  function replayHatch() {
    setSelected(config.total - 1);
    setIntro(true);
    setHatching(true);
    setReady(false);
    setReplay((v) => v + 1);
  }
  const status = complete
    ? "HATCH COMPLETE"
    : next
      ? "SIGNAL AVAILABLE"
      : "AWAITING STUDIO SIGNAL";
  return (
    <div
      className="relative mx-auto grid max-w-[1440px] items-start gap-14 px-5 py-20 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] md:gap-16 md:px-10 md:py-28"
      data-incubator
    >
      <div className="relative mx-auto w-full max-w-[470px] px-5 py-9 md:px-8 md:py-12">
        <span
          aria-hidden
          className="absolute top-0 left-0 h-10 w-10 border-t-2 border-l-2 border-spectre/50"
        />
        <span
          aria-hidden
          className="absolute top-0 right-0 h-10 w-10 border-t-2 border-r-2 border-spectre/50"
        />
        <span
          aria-hidden
          className="absolute bottom-0 left-0 h-10 w-10 border-b-2 border-l-2 border-spectre/50"
        />
        <span
          aria-hidden
          className="absolute bottom-0 right-0 h-10 w-10 border-b-2 border-r-2 border-spectre/50"
        />
        <div
          className="flex min-h-[320px] items-center justify-center"
          data-incubator-visual
        >
          {complete ? (
            <IncubatorDragon
              key={replay}
              palette={config.palette}
              intro={intro}
              onReveal={onReveal}
            />
          ) : (
            <PixelEgg
              control={{
                progress: shellProgress,
                onPoke: poke,
                disabled: !next || next.trigger !== "tap",
                status,
                glow: glow[config.palette],
              }}
            />
          )}
        </div>
        <div className="relative mt-3 space-y-4 text-center">
          <p className="font-pixel text-[11px] tracking-[0.23em] text-spectre uppercase">
            {complete
              ? "It has hatched"
              : next?.trigger === "tap"
                ? `Tap the shell · ${taps}/${next.taps}`
                : next?.trigger === "scroll"
                  ? "Scroll to charge"
                  : "Incubating…"}
          </p>
          {next?.trigger === "scroll" && (
            <div className="space-y-3">
              <div
                data-lenis-prevent
                tabIndex={0}
                aria-label="Scroll the charge track to reveal the fragment"
                className="relative h-20 overflow-y-auto overscroll-contain border border-paper/20 bg-white/[0.04]"
                key={next.id}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const v =
                    el.scrollTop /
                    Math.max(1, el.scrollHeight - el.clientHeight);
                  setScroll(v);
                  if (v >= 0.93) completeNext();
                }}
              >
                <div className="flex h-56 flex-col items-center justify-between py-3 font-pixel text-xs tracking-widest text-paper/65">
                  <span>SCROLL TO CHARGE</span>
                  <span>CHARGING</span>
                  <span>SEAL RELEASE</span>
                </div>
              </div>
              <button
                type="button"
                onClick={completeNext}
                className="border border-paper/25 px-3 py-2 text-sm hover:border-spectre"
              >
                Reveal with button instead
              </button>
            </div>
          )}
          <div
            role="progressbar"
            aria-label="Fragment charge"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(
              (complete ? 1 : next ? reached : 1) * 100,
            )}
            className="mx-auto h-1.5 max-w-[300px] overflow-hidden bg-paper/10"
          >
            <div
              className="h-full bg-spectre transition-[width] duration-300 motion-reduce:transition-none"
              style={{
                width: `${Math.round((complete ? 1 : next ? reached : 1) * 100)}%`,
              }}
            />
          </div>
          <p className="text-xs text-paper/50" aria-live="polite">
            {complete
              ? "Final reveal unlocked"
              : next
                ? `${locked} of ${config.total} fragments discovered`
                : "All currently released fragments discovered. More from the studio soon."}
          </p>
          {complete && ready && !hatching && (
            <button
              type="button"
              onClick={replayHatch}
              className="border border-paper/25 px-3 py-2 text-xs hover:border-spectre"
            >
              Replay hatch
            </button>
          )}
        </div>
      </div>
      <div>
        <PixelTag tone="paper">The incubator</PixelTag>
        <h2 className="mt-6 break-words font-display text-[2.6rem] leading-[0.98] font-extrabold tracking-[-0.035em] md:text-[4rem]">
          {config.heading}
        </h2>
        <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-paper/60">
          {config.intro}
        </p>
        <div
          className="mt-8 min-h-[170px] border border-paper/15 bg-white/[0.025] p-5 md:p-6"
          aria-live="polite"
        >
          {hatching ? (
            <div className="grid min-h-[130px] place-items-center">
              <span className="font-pixel text-xs tracking-[0.22em] text-spectre">
                DECRYPTING FINAL SIGNAL…
              </span>
            </div>
          ) : stage && (!complete || ready || selected < config.total - 1) ? (
            <>
              <span className="font-pixel text-[11px] tracking-[0.25em] text-spectre uppercase">
                {stage.type}
              </span>
              <h3 className="mt-3 font-display text-2xl font-bold break-words">
                {stage.title}
              </h3>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-paper/70">
                {stage.body}
              </p>
              {stage.image && (
                <div className="mt-5 aspect-[16/9] overflow-hidden border border-paper/15 bg-night">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={stage.image}
                    alt={stage.imageAlt}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              {stage.link &&
                (stage.link.startsWith("/") ? (
                  <TransitionLink
                    href={stage.link}
                    className="mt-5 inline-flex border border-spectre bg-spectre px-4 py-2 font-pixel text-xs tracking-wider text-night uppercase"
                  >
                    {stage.linkLabel}
                  </TransitionLink>
                ) : (
                  <a
                    href={stage.link}
                    className="mt-5 inline-flex border border-spectre bg-spectre px-4 py-2 font-pixel text-xs tracking-wider text-night uppercase"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {stage.linkLabel}
                  </a>
                ))}
            </>
          ) : (
            <div>
              <span className="font-pixel text-xs tracking-[0.22em] text-spectre">
                {next ? "SIGNAL AVAILABLE" : "SEALED"}
              </span>
              <h3 className="mt-3 font-display text-xl font-bold">
                {next
                  ? "Unknown specimen"
                  : "Waiting for the next transmission"}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-paper/60">
                {next
                  ? "Interact with the egg to reveal a new fragment. Only the studio can unlock future content."
                  : "The studio will reveal the next fragment when it is ready."}
              </p>
            </div>
          )}
        </div>
        <ol className="mt-4 grid divide-y divide-paper/10 border-y border-paper/10">
          {Array.from({ length: config.total }, (_, i) => {
            const done = i < locked && (!hatching || i < config.total - 1),
              available = i < config.stages.length;
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => setSelected(i)}
                  className={`flex w-full items-center gap-3 px-2 py-3 text-left text-sm ${selected === i && done ? "bg-white/[0.04] text-spectre" : "text-paper/75"} disabled:cursor-default disabled:text-paper/40`}
                >
                  <span className="font-pixel text-[11px] tracking-widest">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    {done
                      ? config.stages[i]?.title
                      : available
                        ? "Fragment available"
                        : "Encrypted fragment"}
                  </span>
                  <span className="shrink-0 font-pixel text-[10px] tracking-wider uppercase">
                    {done ? "Revealed" : available ? "Unrevealed" : "Locked"}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
