"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { ADMIN_MIN_WIDTH, isDesktopAdminViewport } from "@/lib/admin-device";
import { AdminDesktopNotice } from "./AdminDesktopNotice";

function subscribe(onChange: () => void) {
  const breakpoint = window.matchMedia(`(min-width: ${ADMIN_MIN_WIDTH}px)`);
  breakpoint.addEventListener("change", onChange);
  return () => breakpoint.removeEventListener("change", onChange);
}

function getSnapshot(): boolean | null {
  return isDesktopAdminViewport(
    window.innerWidth, navigator.userAgent, navigator.platform, navigator.maxTouchPoints,
  );
}

/** On narrow windows do not mount the editor or login form. The desktop
 * server HTML still carries a neutral, non-editor shell until viewport
 * detection resolves. True mobile UAs are redirected by middleware before
 * any admin editor route is rendered. This is not a security boundary. */
export function AdminViewportGate({ children }: { children: ReactNode }) {
  const desktop = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const [openedOnDesktop, setOpenedOnDesktop] = useState(false);
  if (desktop && !openedOnDesktop) setOpenedOnDesktop(true);
  if (desktop === null) {
    return <div role="status" className="grid min-h-svh place-items-center bg-night px-6 font-pixel text-[10px] tracking-[0.28em] text-paper/60 uppercase">Opening studio workspace…</div>;
  }
  // A narrow initial load never mounts admin content. A previously opened
  // desktop workspace keeps its form state through a resize (not interactive
  // while narrow), so an accidental resize cannot silently destroy edits.
  if (!desktop && !openedOnDesktop) return <AdminDesktopNotice />;
  return (
    <>
      <div className={desktop ? "contents" : "hidden"} inert={!desktop}>{children}</div>
      {!desktop && <AdminDesktopNotice />}
    </>
  );
}
