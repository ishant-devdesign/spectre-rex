import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { IncubatorForm } from "@/components/admin/IncubatorForm";
import { assertAdmin } from "@/lib/admin-auth";
import { readIncubatorForAdmin } from "@/lib/incubator";
export const dynamic = "force-dynamic";
export default async function IncubatorPage() {
  try {
    await assertAdmin();
  } catch {
    redirect("/admin/login?next=%2Fadmin%2Fincubator");
  }
  const data = await readIncubatorForAdmin();
  return (
    <main className="mx-auto max-w-[1240px] px-5 py-10 md:px-10 md:py-14">
      <AdminHeader current="incubator" />
      <div className="mt-10">
        <h1 className="font-display text-[1.8rem] font-extrabold tracking-[-0.03em]">
          Incubator
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/55">
          Build a staged reveal campaign. The existing Projects egg stays
          unchanged until you enable and save a campaign.
        </p>
      </div>
      {data.state !== "ready" && (
        <div
          role="status"
          className="mt-8 border border-amber-300/50 bg-amber-300/5 p-4 text-sm text-amber-200"
        >
          {data.state === "migration-required"
            ? "Run supabase/incubator-settings.sql in the Spectre Rex Supabase SQL editor, then reload. Until then, the existing egg remains on Projects."
            : "Incubator storage is unavailable. Saving is disabled; no public announcement has been changed."}
        </div>
      )}
      <IncubatorForm initial={data.config} initialRevision={data.revision} />
    </main>
  );
}
