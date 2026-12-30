import Link from "next/link";
import { AdminDocumentLink } from "./AdminDocumentLink";
import { LogOut } from "lucide-react";
import { LogoMark } from "@/components/svg/LogoMark";

export type AdminTab = "projects" | "signals" | "campaigns" | "templates" | "settings" | "incubator";

const TABS: { href: string; label: string; key: AdminTab }[] = [
  { href: "/admin/projects", label: "Projects", key: "projects" },
  { href: "/admin/incubator", label: "Incubator", key: "incubator" },
  { href: "/admin/signals", label: "Signals", key: "signals" },
  { href: "/admin/templates", label: "Templates", key: "templates" },
  { href: "/admin/campaigns", label: "Campaigns", key: "campaigns" },
  { href: "/admin/settings", label: "Settings", key: "settings" },
];

export function AdminHeader({ current }: { current: AdminTab }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-6 border-b border-paper/12 pb-8">
      <div className="flex min-w-0 flex-wrap items-center gap-4 md:gap-6">
        <LogoMark className="h-[26px] w-auto" />
        <nav className="flex min-w-0 flex-wrap gap-1">
          {TABS.map((tab) => {
            const NavigationLink = current === "incubator" || tab.key === "incubator" || current === "settings" || tab.key === "settings" ? AdminDocumentLink : Link;
            return (
            <NavigationLink
              key={tab.key}
              href={tab.href}
              aria-current={current === tab.key ? "page" : undefined}
              className={`px-3 py-2 font-pixel text-[10px] tracking-[0.24em] uppercase transition-colors duration-300 ${
                current === tab.key
                  ? "text-spectre"
                  : "text-paper/40 hover:text-paper"
              }`}
            >
              {tab.label}
            </NavigationLink>
            );
          })}
        </nav>
      </div>
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          className="inline-flex items-center gap-2 border border-paper/25 px-3.5 py-2 font-pixel text-[10px] tracking-[0.24em] text-paper/70 uppercase transition-colors duration-300 hover:border-spectre hover:bg-spectre hover:text-night"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </form>
    </header>
  );
}
