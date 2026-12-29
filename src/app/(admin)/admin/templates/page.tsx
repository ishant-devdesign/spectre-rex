"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, FileText, Layers, Mail, Loader2 } from "lucide-react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PixelLoader } from "@/components/admin/PixelLoader";
import { EditorialStarterGrid, SavedSignalTemplateAction } from "@/components/admin/EditorialStarterGrid";

type TemplateKind = "signal" | "project" | "email";

interface Template {
  id: string;
  name: string;
  kind: TemplateKind;
  blocks: any[];
  updatedAt: string;
}

const KIND_ICON: Record<TemplateKind, any> = {
  signal: FileText,
  project: Layers,
  email: Mail,
};

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState<TemplateKind | null>(null);

  const load = () => {
    setLoading(true);
    fetch("/api/templates")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setTemplates(data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (kind: TemplateKind) => {
    setCreating(kind);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: `New ${kind} template`, kind }),
      });
      const data = await res.json();
      if (data.ok && data.id) {
        window.location.href = `/admin/templates/${data.id}`;
      } else {
        alert(data.error || "Failed to create template");
      }
    } catch (e) {
      alert("Failed to create template");
    } finally {
      setCreating(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-[1240px] px-5 py-10 md:px-10 md:py-14">
        <AdminHeader current="templates" />
        <PixelLoader label="Loading templates..." />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1240px] px-5 py-10 md:px-10 md:py-14">
      <AdminHeader current="templates" />

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[1.8rem] font-extrabold tracking-[-0.03em]">Templates</h1>
          <p className="mt-1.5 font-pixel text-[9.5px] tracking-[0.28em] text-paper/40 uppercase">
            {templates.length} custom · reusable for signals, projects, emails
          </p>
        </div>
        <div className="flex gap-2">
          {(["signal", "project", "email"] as TemplateKind[]).map((kind) => (
            <button
              key={kind}
              onClick={() => create(kind)}
              disabled={creating === kind}
              className="inline-flex items-center gap-1.5 border border-paper/20 px-3 py-2 font-pixel text-[9px] tracking-[0.2em] text-paper/60 uppercase hover:border-spectre hover:text-spectre disabled:opacity-50"
            >
              {creating === kind ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />} {kind}
            </button>
          ))}
        </div>
      </div>

      <EditorialStarterGrid library />

      <section className="mt-10" aria-labelledby="custom-templates">
        <h2 id="custom-templates" className="font-display text-xl font-bold">Custom templates</h2>
        <p className="mt-2 text-sm text-paper/55">Customize an editorial starter, save a layout from an entry, or create a blank template. Project and broadcast email templates stay separate.</p>
        {(["signal", "project", "email"] as TemplateKind[]).map((kind) => {
          const group = templates.filter((template) => template.kind === kind);
          const Icon = KIND_ICON[kind];
          const label = kind === "signal" ? "Signal articles" : kind === "project" ? "Project entries" : "Campaign emails";
          return (
            <div key={kind} className="mt-5 border border-paper/12 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 font-display text-base font-bold"><Icon className="h-4 w-4 text-paper/50" />{label}</h3>
                <span className="font-pixel text-[9px] tracking-[0.2em] text-paper/40 uppercase">{group.length} saved</span>
              </div>
              {group.length === 0 ? (
                <p className="mt-3 text-sm text-paper/45">No custom templates in this category yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-paper/10">
                  {group.map((template) => (
                    <li key={template.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <Link href={`/admin/templates/${template.id}`} className="min-w-0 hover:text-spectre">
                        <p className="font-display text-[1.05rem] font-bold">{template.name}</p>
                        <p className="font-pixel text-[9px] tracking-[0.2em] text-paper/40 uppercase">
                          {template.blocks?.length ?? 0} blocks · {new Date(template.updatedAt).toLocaleDateString()}
                        </p>
                      </Link>
                      <div className="flex flex-wrap gap-2">
                        {kind === "signal" && <SavedSignalTemplateAction id={template.id} />}
                        <Link href={`/admin/templates/${template.id}`} className="border border-paper/20 px-3 py-2 font-pixel text-[9px] tracking-[0.2em] text-paper/60 uppercase hover:border-spectre">Edit</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

    </main>
  );
}
