import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { isMobileAdminUserAgent } from "@/lib/admin-device";
import { AdminDesktopNotice } from "@/components/admin/AdminDesktopNotice";
import { AdminViewportGate } from "@/components/admin/AdminViewportGate";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

/**
 * Admin shell. Deliberately free of the site chrome — no nav, footer,
 * smooth scroll, pixel transition or first-load intro. It shares the
 * palette and pixel type so it still feels like the same studio.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (isMobileAdminUserAgent((await headers()).get("user-agent"))) return <AdminDesktopNotice />;
  return <div className="min-h-svh bg-night text-paper"><AdminViewportGate>{children}</AdminViewportGate></div>;
}
