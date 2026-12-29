import { AdminDocumentLink } from "@/components/admin/AdminDocumentLink";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { TeamRosterForm } from "@/components/admin/TeamRosterForm";
import { assertAdmin } from "@/lib/admin-auth";
import { readTeamForAdmin } from "@/lib/team";

export const dynamic = "force-dynamic";
export default async function TeamSettingsPage() {
  try {
    await assertAdmin();
  } catch {
    redirect("/admin/login?next=%2Fadmin%2Fsettings%2Fteam");
  }
  const data = await readTeamForAdmin();
  return (
    <main className="mx-auto max-w-[1240px] px-5 py-10 md:px-10 md:py-14">
      <AdminHeader current="settings" />
      <div className="mt-10">
        <AdminDocumentLink href="/admin/settings" className="font-pixel text-[10px] tracking-widest text-spectre uppercase hover:text-paper">← Site settings</AdminDocumentLink>
        <h1 className="mt-3 font-display text-[1.8rem] font-extrabold tracking-[-0.03em]">Team cards</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/55">
          Add and edit public profiles, change their order, and hide members without losing their card. Only visible members appear in Studio and the press kit. Keep this public-facing; don&apos;t add personal contact or private information.
        </p>
      </div>
      {data.state !== "ready" && (
        <div role="status" className="mt-8 border border-amber-300/50 bg-amber-300/5 p-4 text-sm leading-relaxed text-amber-200">
          <p className="font-semibold">{data.state === "migration-required" || data.state === "image-migration-required" ? "Database migration required" : "Team storage unavailable"}</p>
          <p className="mt-1">{data.state === "migration-required"
            ? "Run supabase/team-members.sql followed by supabase/team-member-images.sql in the Supabase SQL Editor and reload. Until then, the public site uses its built-in existing roster; saving is disabled."
            : data.state === "image-migration-required"
              ? "Run supabase/team-member-images.sql in the Supabase SQL Editor and reload. Your current saved roster remains live; editing is disabled until the optional image columns are ready."
              : "Check the database connection and stored roster, then reload. Saving is disabled to protect existing cards."}</p>
        </div>
      )}
      <TeamRosterForm initial={data.members} initialRevision={data.revision} />
    </main>
  );
}
