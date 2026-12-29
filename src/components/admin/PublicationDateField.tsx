"use client";

import { useState, useTransition } from "react";
import { recordVerifiedSignalPublicationDate } from "@/app/(admin)/admin/entries/actions";
import { signalDateLabel, studioPublicationDate, verifiedDateIssue } from "@/lib/entry-publication";

export function PublicationDateField({ id, publishedOn, status }: {
  id: string;
  publishedOn?: string | null;
  status: "draft" | "published";
}) {
  const [fixedDate, setFixedDate] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startTransition] = useTransition();
  const current = publishedOn || fixedDate;

  if (current) {
    return (
      <div className="mt-5 border-t border-paper/10 pt-4">
        <p className="font-pixel text-[9px] tracking-[0.24em] text-paper/40 uppercase">First published</p>
        <p className="mt-1 text-sm text-paper/75">{signalDateLabel(current)}</p>
        <p className="mt-1 text-xs text-paper/40">Original date stays unchanged when this Signal is edited or republished.</p>
      </div>
    );
  }
  if (status !== "published") return null;

  function recordDate() {
    const issue = verifiedDateIssue(value);
    if (issue || !confirmed) {
      setError(issue ?? "Verify that this is the original publication day.");
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const result = await recordVerifiedSignalPublicationDate(id, value, confirmed);
        setFixedDate(result.publishedOn);
      } catch {
        setError("Publication date could not be saved. It may already be recorded. Reload and verify before retrying.");
      }
    });
  }

  return (
    <section className="mt-5 border-t border-paper/10 pt-4" aria-labelledby="publication-date-heading">
      <p id="publication-date-heading" className="font-pixel text-[9px] tracking-[0.24em] text-paper/40 uppercase">Missing original publication date</p>
      <p className="mt-2 text-xs leading-relaxed text-paper/55">Only add the date you know this Signal was first public. It is not the last editing date. Saving it does not republish the Signal or create a campaign.</p>
      <label htmlFor="verified-publication-date" className="mt-3 block text-xs text-paper/70">Original publication day (IST)</label>
      <input id="verified-publication-date" type="date" value={value} onChange={(event) => setValue(event.target.value)} max={studioPublicationDate()}
        className="mt-1 w-full border border-paper/20 bg-night px-2.5 py-2 text-sm text-paper" />
      <label className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-paper/60">
        <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#35AEE4]" />
        I verified the original public publication day.
      </label>
      <button type="button" onClick={recordDate} disabled={saving || !value || !confirmed} className="mt-3 w-full border border-paper/25 px-3 py-2.5 font-pixel text-[9px] tracking-[0.18em] text-paper/75 uppercase hover:border-spectre hover:text-spectre disabled:opacity-40">
        {saving ? "Recording…" : "Record verified date"}
      </button>
      {error && <p role="alert" className="mt-3 text-xs leading-relaxed text-red-400">{error}</p>}
    </section>
  );
}
