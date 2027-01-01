import { AdminDocumentLink } from "@/components/admin/AdminDocumentLink";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";
import { assertAdmin } from "@/lib/admin-auth";
import { readSiteSettingsForAdmin } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  try {
    await assertAdmin();
  } catch {
    redirect("/admin/login?next=%2Fadmin%2Fsettings");
  }
  const data = await readSiteSettingsForAdmin();

  return (
    <main className="mx-auto max-w-[1240px] px-5 py-10 md:px-10 md:py-14">
      <AdminHeader current="settings" />
      <div className="mt-10">
        <h1 className="font-display text-[1.8rem] font-extrabold tracking-[-0.03em]">Site settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/55">
          Manage public presentation and studio contact details without changing your content or email infrastructure.
        </p>
      </div>
      {data.state !== "ready" && (
        <div role="status" className="mt-8 border border-amber-300/50 bg-amber-300/5 p-4 text-sm leading-relaxed text-amber-200">
          <p className="font-semibold">{data.state === "migration-required" ? "Database migration required" : "Settings storage unavailable"}</p>
          <p className="mt-1">{data.state === "migration-required"
            ? "Apply supabase/site-settings.sql if the base table is missing, then supabase/site-settings-threads.sql in the Supabase SQL editor and reload. Existing public settings remain available where readable; saving is disabled until the migration is complete."
            : "Check the database connection and reload this page. The public site still has safe defaults; saving is unavailable."}</p>
        </div>
      )}
      <AdminDocumentLink href="/admin/settings/team" className="mt-8 block border border-paper/15 bg-white/[0.02] p-5 transition-colors hover:border-spectre">
        <span className="font-display text-base font-semibold text-spectre">Manage team cards →</span>
        <span className="mt-1 block text-sm text-paper/55">Edit member profiles, generate playful stats, reorder cards or hide members from the public Studio and press kit.</span>
      </AdminDocumentLink>
      <SiteSettingsForm initial={data.settings} writable={data.state === "ready"} />
    </main>
  );
}
