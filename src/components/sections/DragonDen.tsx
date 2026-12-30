"use client";

import { useEffect, useRef, useState } from "react";
import { PixelTag } from "@/components/ui/chrome";
import { animateIncubatorDragon } from "@/lib/incubator-dragon";
import { useReducedMotion } from "@/lib/hooks";

const EMBERS = [[92,70],[103,63],[112,76],[120,54],[138,69],[84,84]];
const MESSAGES = [
  "The guardian is resting.",
  "The dragon acknowledges you.",
  "A little warmth for the road.",
];

export function DragonDen() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [greetings, setGreetings] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const noMotion = reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return animateIncubatorDragon(el, false, "ice", noMotion, undefined, greetings ? 2480 : 0);
  }, [greetings, reduced]);
  const warmed = greetings > 0;
  const status = greetings ? MESSAGES[1 + (greetings - 1) % 2] : MESSAGES[0];
  return (
    <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-20 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-20 md:px-10 md:py-28">
      <div className="group relative isolate overflow-hidden border border-spectre/25 bg-[#0b121c]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_70%,#263e52_0%,#101c2c_40%,#080d16_75%)]" aria-hidden />
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 160 112" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden>
          {/* Far cave arch, fractured rock and crystalline pillars. */}
          <path fill="#142638" d="M0 12h12V8h16V4h24V2h45v4h25v5h17v12h21v88H0z"/>
          <path fill="#1c3347" d="M0 29h14V19h20v-9h17V6h51v7h17v8h21v16h20v64H0z"/>
          <path fill="#101d2b" d="M0 2h38v5H25v9H13v12H7v38H0zM160 0h-32v6h12v13h9v15h6v35h5z"/>
          <path fill="#0b131f" d="M0 0h50v4H38v7H26v11H15v16H7v34H0z M160 0h-21v6h10v15h7v42h4z"/>
          <path fill="#263e53" d="M15 0h13v14h-3v10h-4v9h-6z M67 0h9v12h-2v11h-3V12h-4z M120 0h11v12h-3v14h-4V16h-4z"/>
          <path fill="#29465a" d="M0 85h14v-7h18v5h12v8h30v-5h40v5h30v-7h16v28H0z"/>
          <path fill="#172b3c" d="M0 93h22v-4h17v8h28v-4h50v-6h20v8h23v17H0z"/>
          <path fill="#0a121b" d="M0 103h30v-4h21v5h29v-4h30v5h22v-4h28v11H0z"/>
          <g fill="#3c6076"><path d="M8 81V66h3V56h3v8h3v17z"/><path d="M145 81V62h3V53h3v6h3v22z"/></g>
          <g fill="#71a9c0"><path d="M11 70V58h3v12z"/><path d="M148 69V56h3v13z"/></g>
          <path fill="#08202b" d="M16 87h29v2H16zM119 87h25v2h-25z" />
          <g fill="#355465" opacity=".65">
            <rect x="20" y="40" width="4" height="1"/><rect x="140" y="35" width="4" height="1"/><rect x="136" y="48" width="1" height="7"/><rect x="27" y="52" width="1" height="5"/>
          </g>
          {/* A little hearth, not another reveal meter. */}
          <path fill="#0b131a" d="M100 90h26v3h-4v3h-18v-3h-4z"/>
          <path fill="#6b4b38" d="M103 88h20v3h-20z"/>
          <path fill="#a46a41" d="M107 86h12v3h-12z"/>
          <path fill="#e79b48" d="M109 87v-5h2v-5h2v4h2v-3h2v9z"/>
          <path fill="#ffe0a0" d="M112 87v-5h2v5z"/>
          <g fill="#efa65d">
            {EMBERS.map(([x,y],i)=><rect key={i} x={x} y={y} width={i % 2 + 1} height="1" className="motion-safe:animate-pulse" style={{animationDelay:`${i * 0.37}s`,opacity:warmed ? .9 : .35}}/>)}
          </g>
        </svg>
        <div aria-hidden className={`absolute inset-0 bg-[radial-gradient(ellipse_at_72%_76%,rgba(239,140,54,.26),transparent_36%)] transition-opacity duration-700 motion-reduce:transition-none ${warmed ? "opacity-100" : "opacity-35 group-hover:opacity-65"}`} />
        <div className="relative flex min-h-[260px] flex-col sm:min-h-[350px]">
          <div className="flex items-center justify-between px-4 py-4 font-pixel text-[9px] tracking-[0.22em] text-paper/50 md:px-6">
            <span>Rex // Habitat 01</span><span className="text-spectre">● Resting</span>
          </div>
          <canvas ref={canvas} width={80} height={64} className="mx-auto mt-auto w-[80%] max-w-[390px] [image-rendering:pixelated]" aria-label="A slender blue pixel-art dragon rests in its cavern." role="img"/>
          <div className="relative mt-auto flex min-h-16 items-center justify-between gap-4 border-t border-spectre/20 bg-night/80 px-4 py-3 backdrop-blur-sm md:px-6">
            <span role="status" className="text-xs text-paper/65">{status}</span>
            <button type="button" onClick={()=>setGreetings(n=>n+1)} className="shrink-0 border border-spectre/50 px-3 py-2 font-pixel text-[10px] tracking-wider text-spectre uppercase transition-colors hover:bg-spectre/15 focus-visible:outline-2 focus-visible:outline-spectre">
              Greet Rex
            </button>
          </div>
        </div>
      </div>
      <div>
        <PixelTag tone="paper">The Dragon&rsquo;s Den</PixelTag>
        <h2 className="mt-6 font-display text-[2.6rem] leading-[0.98] font-extrabold tracking-[-0.035em] md:text-[4.4rem]">Even dragons <span className="text-spectre">need a rest.</span></h2>
        <p className="mt-6 max-w-md text-base leading-relaxed text-paper/65 md:text-lg">The den is quiet for now. When there is something new to reveal, the Incubator will open here.</p>
        <div className="mt-8 flex items-center gap-3 font-pixel text-[10px] tracking-[0.2em] text-paper/50 uppercase">
          <span className="h-2 w-2 bg-spectre/70" aria-hidden /> No active reveal
        </div>
      </div>
    </div>
  );
}
