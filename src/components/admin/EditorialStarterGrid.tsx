"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { ArrowRight, Copy, Loader2 } from "lucide-react";
import { EDITORIAL_STARTERS } from "@/lib/editorial-templates";
import { createSignalFromTemplate } from "@/app/(admin)/admin/entries/actions";
import { copyEditorialStarter } from "@/app/(admin)/admin/templates/actions";

function ActionButton({ copy = false }: { copy?: boolean }) {
  const { pending } = useFormStatus();
  const Icon = pending ? Loader2 : copy ? Copy : ArrowRight;
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center gap-1.5 border px-2.5 py-2 font-pixel text-[10px] tracking-[0.14em] uppercase transition-colors disabled:opacity-50 ${copy ? "border-paper/20 text-paper/65 hover:border-spectre hover:text-spectre" : "border-spectre/50 bg-spectre/10 text-spectre hover:border-spectre hover:bg-spectre hover:text-night"}`}
    >
      <Icon aria-hidden="true" className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} />
      {pending ? "Working..." : copy ? "Customize" : "New draft"}
    </button>
  );
}

export function SavedSignalTemplateAction({ id }: { id: string }) {
  return <form action={createSignalFromTemplate.bind(null, id)}><ActionButton /></form>;
}

export function EditorialStarterGrid({ library = false }: { library?: boolean }) {
  return (
    <section className="mt-8 border border-paper/12 bg-white/[0.02] p-5 md:p-6" aria-labelledby="editorial-starters">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-pixel text-[9.5px] tracking-[0.28em] text-spectre uppercase">Editorial toolkit</p>
          <h2 id="editorial-starters" className="mt-2 font-display text-xl font-bold">Start with a structure</h2>
          <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-paper/60">
            Choose the type of article you’re writing. Each starter opens a separate Signal draft with editable section headings and blank writing blocks; nothing is published or emailed.
          </p>
        </div>
        {!library && <Link href="/admin/templates" className="border border-paper/20 px-3 py-2 font-pixel text-[10px] tracking-[0.18em] text-paper/60 uppercase hover:border-spectre hover:text-spectre">Manage templates</Link>}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {EDITORIAL_STARTERS.map((starter) => (
          <article key={starter.id} className="flex flex-col border border-paper/15 bg-night/50 p-4">
            <p className="font-pixel text-[9px] tracking-[0.2em] text-paper/40 uppercase">{starter.sections.length} sections · Signal</p>
            <h3 className="mt-2 font-display text-base font-bold">{starter.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-paper/60">{starter.description}</p>
            <p className="mt-3 border-t border-paper/10 pt-3 text-xs leading-relaxed text-paper/45">{starter.sections.map((section) => section.heading).join(" / ")}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-4">
              <SavedSignalTemplateAction id={starter.id} />
              {library && <form action={copyEditorialStarter.bind(null, starter.id)}><ActionButton copy /></form>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
