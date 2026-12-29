import { AdminDocumentLink } from "./AdminDocumentLink";
import { Monitor } from "lucide-react";
import { DragonMark } from "@/components/svg/DragonMark";
import { LogoMark } from "@/components/svg/LogoMark";
import { ADMIN_MIN_WIDTH } from "@/lib/admin-device";

export function AdminDesktopNotice() {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-night px-5 py-12 text-paper">
      <div aria-hidden className="bg-grid-night pointer-events-none absolute inset-0 opacity-40" />
      <DragonMark aria-hidden className="pointer-events-none absolute -right-[10%] -bottom-[8%] w-[75vw] max-w-[540px] text-paper opacity-[0.04]" />
      <div className="relative w-full max-w-lg border border-paper/12 bg-night p-6 sm:p-10">
        <LogoMark className="h-8 w-auto" />
        <span className="mt-10 grid h-12 w-12 place-items-center border border-spectre/40 text-spectre"><Monitor aria-hidden className="h-6 w-6" /></span>
        <p className="mt-6 font-pixel text-[10px] tracking-[0.28em] text-spectre uppercase">Desktop workspace</p>
        <h1 className="mt-3 font-display text-[clamp(1.75rem,5vw,2.4rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">Admin is available on desktop.</h1>
        <p className="mt-4 text-sm leading-relaxed text-paper/60">Open the studio admin on a desktop or laptop with a browser window at least {ADMIN_MIN_WIDTH}px wide. The public website is still available on this device.</p>
        <AdminDocumentLink href="/" className="mt-8 inline-flex border border-paper/25 px-4 py-3 font-pixel text-[10px] tracking-[0.18em] text-paper uppercase transition-colors hover:border-spectre hover:text-spectre">Back to website</AdminDocumentLink>
      </div>
    </main>
  );
}
