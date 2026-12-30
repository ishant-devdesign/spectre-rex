"use client";
import { useEffect, useRef } from "react";
import {
  animateIncubatorDragon,
  type DragonPalette,
} from "@/lib/incubator-dragon";
import { useReducedMotion } from "@/lib/hooks";
import { PixelEgg } from "./PixelEgg";

export function IncubatorDragon({
  palette,
  intro,
  onReveal,
}: {
  palette: DragonPalette;
  intro: boolean;
  onReveal: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    callback = useRef(onReveal),
    reduce = useReducedMotion();
  useEffect(() => {
    callback.current = onReveal;
  }, [onReveal]);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const reduced =
      reduce || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return animateIncubatorDragon(el, intro, palette, reduced, () =>
      callback.current(),
    );
  }, [intro, palette, reduce]);
  return (
    <div
      className="relative grid min-h-[290px] w-full place-items-center overflow-hidden"
      aria-label="A pixel dragon hatches, breathes fire and settles into its idle animation"
    >
      <div
        className="pointer-events-none absolute inset-10 rounded-full bg-spectre/10 blur-3xl"
        aria-hidden
      />
      <canvas
        ref={canvas}
        width={80}
        height={64}
        className="relative w-full max-w-[420px] [image-rendering:pixelated]"
        aria-hidden
      />
      {intro && !reduce && (
        <div
          className="pointer-events-none absolute inset-0 grid place-items-center"
          aria-hidden
        >
          <div className="incubator-shell-left absolute">
            <PixelEgg
              control={{
                progress: 1,
                status: "",
                disabled: true,
                onPoke: () => {},
                visualOnly: true,
              }}
            />
          </div>
          <div className="incubator-shell-right absolute">
            <PixelEgg
              control={{
                progress: 1,
                status: "",
                disabled: true,
                onPoke: () => {},
                visualOnly: true,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
