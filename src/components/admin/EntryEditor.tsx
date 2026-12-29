"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  BLOCK_LABELS,
  emptyBlock,
  type Block,
  type BlockType,
  PARAGRAPH_SIZES,
} from "@/lib/blocks";
import { saveEntry, type Entry } from "@/app/(admin)/admin/entries/actions";
import { ImageField } from "./ImageField";
import { ConfirmDialog } from "./ConfirmDialog";
import { PublicationDateField } from "./PublicationDateField";
import { slugify } from "@/lib/redact";
import { createCampaign } from "@/app/(admin)/admin/entries/actions";
import { EDITORIAL_STARTERS, getEditorialStarter, materializeEditorialStarter, copyTemplateContent, signalPublishIssue, type TemplateContent } from "@/lib/editorial-templates";

type TemplateOption = { id: string; name: string; blocks: Block[]; kind: string };

const FIELD =
  "w-full border border-paper/20 bg-white/[0.03] px-3.5 py-2.5 font-body text-[14.5px] text-paper placeholder:text-paper/25 outline-none transition-colors duration-300 focus:border-spectre";
const LABEL =
  "mb-2 block font-pixel text-[9.5px] tracking-[0.28em] text-paper/40 uppercase";

/**
 * Inline markup is a fixed five-tag vocabulary parsed into React elements,
 * never injected as HTML -- so it is worth telling the author exactly which
 * tags exist rather than letting them guess and get literal angle brackets.
 */
function FormattingHint() {
  return (
    <p className="font-pixel text-[9px] leading-relaxed tracking-[0.14em] text-paper/30 uppercase">
      {"<b> <i> <u> <code> <reveal>"}
    </p>
  );
}

export function EntryEditor({ entry }: { entry: Entry }) {
  const [title, setTitle] = useState(entry.title);
  const [subtitle, setSubtitle] = useState(entry.subtitle);
  const [summary, setSummary] = useState(entry.summary);
  const [heroImage, setHeroImage] = useState(entry.heroImage);
  const [status, setStatus] = useState(entry.status);
  const [featured, setFeatured] = useState((entry as any).featured ?? false);
  const [blocks, setBlocks] = useState<Block[]>(entry.blocks);
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | { type: string; id?: string; index?: number }>(null);

  // Word count + reading time + SEO preview
  const allText = [title, subtitle, summary, ...blocks.map((b) => ("text" in b ? (b as any).text : "") + ("items" in b ? (b as any).items?.join(" ") : "") + ("caption" in b ? (b as any).caption : ""))].join(" ");
  const words = allText.trim().split(/\s+/).filter(Boolean).length;
  const readingTime = Math.max(1, Math.ceil(words / 200));
  const seoTitle = title ? `${title} — Spectre Rex Studios` : "Spectre Rex Studios";
  const seoDesc = summary || subtitle || "";
  const canonicalUrl = `https://spectrerex.com/${entry.kind}s/${entry.slug || "your-slug"}`;

  const [adding, setAdding] = useState(false);
  const publishIssue = entry.kind === "signal" && status !== "published" ? signalPublishIssue(title, blocks) : null;

  useEffect(() => {
    let active = true;
    fetch(`/api/templates?kind=${entry.kind}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load saved templates.");
        const data = await res.json();
        if (active && Array.isArray(data)) setTemplates(data);
      })
      .catch(() => { if (active) setTemplateNotice("Saved templates could not be loaded."); });
    return () => { active = false; };
  }, [entry.kind]);

  function applyContent(content: TemplateContent) {
    setTitle(content.title || `Untitled ${entry.kind}`);
    setSubtitle(content.subtitle);
    setSummary(content.summary);
    setHeroImage(content.heroImage);
    setBlocks(content.blocks);
    setTemplateNotice("Template loaded. Review and save this entry when ready.");
  }

  async function applyTemplate(id: string) {
    setTemplateLoading(true);
    setTemplateNotice(null);
    try {
      const starter = entry.kind === "signal" ? getEditorialStarter(id) : undefined;
      if (starter) {
        applyContent(materializeEditorialStarter(starter));
      } else {
        const res = await fetch(`/api/templates/${encodeURIComponent(id)}`);
        if (!res.ok) throw new Error("Could not load template.");
        const template = await res.json();
        if (template.kind !== entry.kind || !Array.isArray(template.blocks)) {
          throw new Error("This template is not for the current entry type.");
        }
        applyContent(copyTemplateContent(template));
      }
    } catch {
      setTemplateNotice("Template could not be loaded. Your entry is unchanged.");
    } finally {
      setTemplateLoading(false);
      setSelectedTemplateId("");
    }
  }

  async function loadTemplate(id: string) {
    if (!id) return;
    const blankTitle = !title.trim() || title.trim() === `Untitled ${entry.kind}`;
    const hasContent = blocks.length > 0 || !blankTitle || subtitle.trim() !== "" || summary.trim() !== "" || !!heroImage;
    if (hasContent) {
      setPendingTemplateId(id);
      setConfirmAction({ type: "load-template", id });
      setConfirmOpen(true);
      return;
    }
    await applyTemplate(id);
  }

  async function confirmLoadTemplate() {
    if (!pendingTemplateId) return;
    setConfirmOpen(false);
    setPendingTemplateId(null);
    setConfirmAction(null);
    await applyTemplate(pendingTemplateId);
  }

  async function saveAsTemplate() {
    const name = prompt(`Save as template for ${entry.kind}?`, `${title || entry.code} template`)?.trim();
    if (!name) return;
    setTemplateLoading(true);
    setTemplateNotice(null);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          kind: entry.kind,
          title,
          subtitle,
          summary,
          heroImage,
          blocks,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok || !result.id) throw new Error("Failed to save template.");
      setTemplates((list) => [{ id: result.id, name, blocks, kind: entry.kind }, ...list]);
      setTemplateNotice("Template saved. Reuse it in future entries.");
    } catch {
      setTemplateNotice("Failed to save template. Please try again.");
    } finally {
      setTemplateLoading(false);
    }
  }
  const [saved, setSaved] = useState<string | null>(null);
  /* Campaign drafting used to log and vanish; a failure was indistinguish-
     able from the feature not running at all. The outcome is surfaced. */
  const [campaign, setCampaign] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const update = (id: string, patch: Partial<Block>) =>
    setBlocks((list) =>
      list.map((block) =>
        block.id === id ? ({ ...block, ...patch } as Block) : block,
      ),
    );
  const remove = (id: string) => {
    setConfirmAction({ type: "remove-block", id });
    setConfirmOpen(true);
  };

  const confirmRemoveBlock = () => {
    if (confirmAction?.type === "remove-block" && confirmAction.id) {
      const id = confirmAction.id;
      setBlocks((list) => list.filter((block) => block.id !== id));
    }
    setConfirmOpen(false);
    setConfirmAction(null);
  };
  const move = (index: number, delta: number) =>
    setBlocks((list) => {
      const next = [...list];
      const target = index + delta;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  function persist(nextStatus: "draft" | "published") {
    if (nextStatus === "published" && publishIssue) return;
    setSaveError(null);
    startTransition(async () => {
      try {
        const result = await saveEntry({
          kind: entry.kind,
          id: entry.id,
          title,
          subtitle,
          slug: entry.slug,
          code: entry.code,
          summary,
          heroImage,
          status: nextStatus,
          blocks,
        });
        setStatus(nextStatus);
        setSaved(nextStatus === "published" ? "Published" : "Draft saved");
        if (result?.campaign) {
          setCampaign(
            result.campaign.ok
              ? "Campaign drafted in Resend."
              : `Campaign not drafted: ${result.campaign.error}`,
          );
        }
        setTimeout(() => setSaved(null), 2600);
      } catch {
        setSaveError("Could not save this entry. Your unsaved changes are still here.");
      }
    });
  }

  async function draftCampaignNow() {
    setCampaign("Working...");
    const result = await createCampaign(entry.kind, entry.id);
    setCampaign(
      !result
        ? "No campaign to draft."
        : result.ok
          ? "Campaign drafted in Resend."
          : `Campaign not drafted: ${result.error}`,
    );
  }

  async function toggleStar() {
    try {
      const { toggleFeatured } = await import("@/app/(admin)/admin/entries/actions");
      const res = await toggleFeatured(entry.kind, entry.id);
      setFeatured(res.featured);
      setSaved(res.featured ? "Featured" : "Unfeatured");
      setTimeout(() => setSaved(null), 2000);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <>
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      {/* ------------------------------- blocks ------------------------ */}
      <div>
        {/* -------------------------- templates ------------------------ */}
        <div className="mb-5 border border-paper/12 bg-white/[0.02] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-pixel text-[9.5px] tracking-[0.28em] text-paper/40 uppercase">
              Templates · {entry.kind}
            </span>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/templates" className="border border-paper/20 px-3 py-1.5 font-pixel text-[9px] tracking-[0.2em] text-paper/60 uppercase hover:border-spectre hover:text-spectre">Library</Link>
              <button
              type="button"
              disabled={templateLoading}
              onClick={saveAsTemplate}
              className="border border-paper/20 px-3 py-1.5 font-pixel text-[9px] tracking-[0.2em] text-paper/60 uppercase hover:border-spectre hover:text-spectre"
            >
              Save as template
              </button>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <select
              aria-label="Choose a template"
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              value={selectedTemplateId}
              className="w-full border border-paper/20 bg-night px-3 py-2.5 font-pixel text-[10px] tracking-[0.2em] text-paper/70 uppercase"
              disabled={templateLoading}
            >
              <option value="">Load template…</option>
              {entry.kind === "signal" && (
                <optgroup label="Editorial starters">
                  {EDITORIAL_STARTERS.map((starter) => <option key={starter.id} value={starter.id}>{starter.name}</option>)}
                </optgroup>
              )}
              {templates.length > 0 && (
                <optgroup label="Your saved templates">
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} · {tpl.blocks?.length ?? 0} blocks
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <button type="button" disabled={!selectedTemplateId || templateLoading} onClick={() => loadTemplate(selectedTemplateId)} className="shrink-0 border border-spectre/50 px-3 py-2 font-pixel text-[9px] tracking-[0.2em] text-spectre uppercase hover:bg-spectre hover:text-night disabled:opacity-40">{templateLoading ? "Working…" : "Apply"}</button>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-paper/30">
            Start a fresh structure or save this entry as a reusable custom template. Applying a template replaces its content locally; save or publish when you are ready.
          </p>
          {templateNotice && <p role="status" className="mt-3 text-sm text-paper/70">{templateNotice}</p>}
        </div>

        <div className="grid gap-4 border border-paper/12 bg-white/[0.02] p-5 md:p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={LABEL} htmlFor="title">
                Title
              </label>
              <input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={FIELD}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="subtitle">
                Subtitle
              </label>
              <input
                id="subtitle"
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                className={FIELD}
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-[100px_1fr]">
            <div>
              <span className={LABEL}>Code</span>
              <p className="border border-paper/10 bg-white/[0.015] px-3.5 py-2.5 font-body text-[14.5px] text-paper/50">
                {entry.code}
              </p>
            </div>
            <div>
              <span className={LABEL}>Slug (automatic)</span>
              <p className="truncate border border-paper/10 bg-white/[0.015] px-3.5 py-2.5 font-body text-[14.5px] text-paper/50">
                /{entry.kind}s/{slugify(title) || `${entry.kind}-${entry.code}`}
              </p>
            </div>
          </div>

          <div>
            <span className={LABEL}>Hero image</span>
            <ImageField value={heroImage} onChange={setHeroImage} />
          </div>
          <div>
            <label className={LABEL} htmlFor="summary">
              Summary
            </label>
            <textarea
              id="summary"
              rows={2}
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              className={`${FIELD} resize-y`}
            />
          </div>
        </div>

        <ul className="mt-6 space-y-4">
          {blocks.map((block, index) => (
            <li
              key={block.id}
              className="border border-paper/12 bg-white/[0.02]"
            >
              <header className="flex items-center justify-between border-b border-paper/10 px-4 py-2.5">
                <span className="font-pixel text-[9.5px] tracking-[0.28em] text-spectre uppercase">
                  {BLOCK_LABELS[block.type]}
                </span>
                <div className="flex items-center gap-1">
                  <IconButton
                    label="Move up"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton
                    label="Move down"
                    onClick={() => move(index, 1)}
                    disabled={index === blocks.length - 1}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton label="Delete" onClick={() => remove(block.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
              </header>
              <div className="p-4">
                <BlockFields block={block} update={update} />
              </div>
            </li>
          ))}
        </ul>

        {/* ---------------------------- add block ---------------------- */}
        <div className="mt-5">
          {adding ? (
            <div className="border border-paper/12 bg-white/[0.02] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-pixel text-[9.5px] tracking-[0.28em] text-paper/40 uppercase">
                  Add block
                </span>
                <IconButton label="Close" onClick={() => setAdding(false)}>
                  <X className="h-3.5 w-3.5" />
                </IconButton>
              </div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(BLOCK_LABELS) as BlockType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setBlocks((list) => [...list, emptyBlock(type)]);
                      setAdding(false);
                    }}
                    className="border border-paper/20 px-3 py-2 font-pixel text-[9.5px] tracking-[0.22em] text-paper/70 uppercase transition-colors duration-300 hover:border-spectre hover:bg-spectre hover:text-night"
                  >
                    {BLOCK_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-2 border border-paper/25 px-4 py-2.5 font-pixel text-[10px] tracking-[0.24em] text-paper/70 uppercase transition-colors duration-300 hover:border-spectre hover:bg-spectre hover:text-night"
            >
              <Plus className="h-3.5 w-3.5" />
              Add block
            </button>
          )}
        </div>
      </div>

      {/* ------------------------------ sidebar ------------------------ */}
      <aside className="lg:sticky lg:top-8">
        <div className="border border-paper/12 bg-white/[0.02] p-5">
          <p className="font-pixel text-[9.5px] tracking-[0.28em] text-paper/40 uppercase">
            Status
          </p>
          <p
            className={`mt-3 inline-flex items-center border px-3 py-1.5 font-pixel text-[10px] tracking-[0.24em] uppercase ${
              status === "published"
                ? "border-spectre bg-spectre text-night"
                : "border-paper/30 text-paper/70"
            }`}
          >
            {status}
          </p>

          <button
            type="button"
            onClick={toggleStar}
            className={`mt-4 inline-flex w-full items-center justify-center gap-2 border px-4 py-2.5 font-pixel text-[10px] tracking-[0.24em] uppercase transition-colors ${
              featured
                ? "border-amber-400 bg-amber-400 text-night"
                : "border-paper/20 text-paper/50 hover:border-amber-400/50 hover:text-amber-300"
            }`}
            title={featured ? "Featured — click to unfeature" : "Star to feature (only 1 per kind)"}
          >
            <Star className={`h-3.5 w-3.5 ${featured ? "fill-night" : ""}`} />
            {featured ? "Featured" : "Feature this"}
          </button>

          {/* Word count + reading time */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-paper/10 pt-5">
            <div>
              <p className="font-pixel text-[9px] tracking-[0.24em] text-paper/30 uppercase">Words</p>
              <p className="mt-1 font-display text-[1.1rem] font-bold text-paper">{words}</p>
            </div>
            <div>
              <p className="font-pixel text-[9px] tracking-[0.24em] text-paper/30 uppercase">Reading</p>
              <p className="mt-1 font-display text-[1.1rem] font-bold text-paper">{readingTime}m</p>
            </div>
            <div className="col-span-2">
              <p className="font-pixel text-[9px] tracking-[0.24em] text-paper/30 uppercase">Blocks</p>
              <p className="mt-1 font-display text-[1.1rem] font-bold text-paper">{blocks.length}</p>
            </div>
          </div>

          {/* SEO preview */}
          <div className="mt-6 border-t border-paper/10 pt-5">
            <p className="font-pixel text-[9px] tracking-[0.28em] text-paper/40 uppercase">SEO preview</p>
            <div className="mt-3 rounded border border-paper/10 bg-[#0f0f0f] p-3">
              <p className="truncate text-[12px] leading-none text-[#4a8d3b]">{canonicalUrl}</p>
              <p className="mt-1.5 line-clamp-2 text-[15px] leading-tight text-[#6b8cff] hover:underline">{seoTitle}</p>
              <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-paper/60">{seoDesc || "No description yet — add summary."}</p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-paper/30">
              Title {seoTitle.length} chars {seoTitle.length > 60 ? "· too long" : "· ok"} · Desc {seoDesc.length} chars
            </p>
          </div>

          {entry.kind === "signal" && <PublicationDateField id={entry.id} status={status} publishedOn={entry.publishedOn} />}

          <div className="mt-7 grid gap-2.5">
            <button
              type="button"
              disabled={pending}
              onClick={() => persist("draft")}
              className="inline-flex items-center justify-center gap-2 border border-paper/25 px-4 py-3 font-pixel text-[10px] tracking-[0.24em] text-paper/80 uppercase transition-colors duration-300 hover:border-paper disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save draft
            </button>
            <button
              type="button"
              disabled={pending || Boolean(publishIssue)}
              title={publishIssue ?? undefined}
              onClick={() => persist("published")}
              className="inline-flex items-center justify-center gap-2 bg-paper px-4 py-3 font-pixel text-[10px] tracking-[0.24em] text-night uppercase transition-colors duration-300 hover:bg-spectre disabled:opacity-50"
            >
              Publish
            </button>
            <a
              href={`/admin/entries/${entry.kind}/${entry.id}/preview`}
              className="inline-flex items-center justify-center gap-2 border border-paper/25 px-4 py-3 font-pixel text-[10px] tracking-[0.24em] text-paper/80 uppercase transition-colors duration-300 hover:border-spectre"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </a>
            <a
              href={`/admin/entries/${entry.kind}/${entry.id}/email`}
              className="inline-flex items-center justify-center gap-2 border border-paper/25 px-4 py-3 font-pixel text-[10px] tracking-[0.24em] text-paper/80 uppercase transition-colors duration-300 hover:border-spectre"
            >
              Campaign HTML
            </a>
            {entry.broadcastId ? (
              <a
                href={`https://resend.com/broadcasts/${entry.broadcastId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 border border-spectre px-4 py-3 font-pixel text-[10px] tracking-[0.24em] text-spectre uppercase transition-colors duration-300 hover:bg-spectre hover:text-night"
              >
                Open campaign
              </a>
            ) : (
              /* Manual trigger: covers entries published before drafting
                 existed, and retries after a failed attempt. */
              <button
                type="button"
                disabled={pending}
                onClick={draftCampaignNow}
                className="inline-flex items-center justify-center gap-2 border border-paper/25 px-4 py-3 font-pixel text-[10px] tracking-[0.24em] text-paper/80 uppercase transition-colors duration-300 hover:border-spectre disabled:opacity-50"
              >
                Draft campaign
              </button>
            )}
          </div>

          {publishIssue && <p className="mt-3 text-xs leading-relaxed text-paper/50">{publishIssue}</p>}
          {saveError && <p role="alert" className="mt-3 text-sm text-red-400">{saveError}</p>}
          {campaign ? (
            <p
              className={`mt-4 border px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                campaign.startsWith("Campaign not drafted")
                  ? "border-spectre/50 bg-spectre/10 text-paper/80"
                  : "border-paper/15 text-paper/55"
              }`}
            >
              {campaign}
            </p>
          ) : null}

          {saved ? (
            <p className="mt-5 font-pixel text-[9.5px] tracking-[0.24em] text-spectre uppercase">
              {saved}
            </p>
          ) : null}
          <p className="mt-5 font-pixel text-[9px] tracking-[0.22em] text-paper/25 uppercase">
            {blocks.length} block{blocks.length === 1 ? "" : "s"}
          </p>
        </div>
      </aside>
    </div>
    <ConfirmDialog
      open={confirmOpen}
      title={
        confirmAction?.type === "load-template"
          ? "Load template?"
          : confirmAction?.type === "remove-block"
            ? "Delete block?"
            : "Are you sure?"
      }
      message={
        confirmAction?.type === "load-template"
          ? "Loading a template will replace your current title, subtitle, summary, hero image and all blocks. This cannot be undone."
          : confirmAction?.type === "remove-block"
            ? "This block will be permanently removed. This cannot be undone."
            : "This action cannot be undone."
      }
      confirmLabel={confirmAction?.type === "load-template" ? "Load template" : "Delete"}
      onConfirm={() => {
        if (confirmAction?.type === "load-template") {
          confirmLoadTemplate();
        } else if (confirmAction?.type === "remove-block") {
          confirmRemoveBlock();
        } else {
          setConfirmOpen(false);
        }
      }}
      onCancel={() => {
        setConfirmOpen(false);
        setConfirmAction(null);
        setPendingTemplateId(null);
      }}
    />
    </>
  );
}

function IconButton({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-7 w-7 place-items-center border border-transparent text-paper/45 transition-colors duration-200 hover:border-paper/25 hover:text-paper disabled:opacity-25 disabled:hover:border-transparent"
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Per-type fields                                                     */
/* ------------------------------------------------------------------ */


function BlockFields({
  block,
  update,
}: {
  block: Block;
  update: (id: string, patch: Partial<Block>) => void;
}) {
  const FIELD =
    "w-full border border-paper/20 bg-white/[0.03] px-3.5 py-2.5 font-body text-[14.5px] text-paper placeholder:text-paper/25 outline-none transition-colors duration-300 focus:border-spectre";
  const LABEL =
    "mb-2 block font-pixel text-[9.5px] tracking-[0.28em] text-paper/40 uppercase";
  switch (block.type) {
    case "title":
    case "subtitle":
      return (
        <input
          value={block.text}
          onChange={(event) => update(block.id, { text: event.target.value })}
          placeholder="Heading text"
          className={FIELD}
        />
      );

    case "paragraph":
      return (
        <div className="grid gap-2.5">
          <textarea
            rows={4}
            value={block.text}
            onChange={(event) => update(block.id, { text: event.target.value })}
            placeholder="Body copy — supports <b> <i> <u> <code> <reveal> inline"
            className={`${FIELD} resize-y`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-pixel text-[9px] tracking-[0.24em] text-paper/35 uppercase">
              Size
            </span>
            {PARAGRAPH_SIZES.map((option) => {
              const active = (block.size ?? "base") === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => update(block.id, { size: option.value })}
                  className={`border px-2.5 py-1 font-pixel text-[9px] tracking-[0.2em] uppercase transition-colors duration-300 ${
                    active
                      ? "border-spectre bg-spectre text-night"
                      : "border-paper/20 text-paper/50 hover:text-paper"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      );

    case "divider":
      return (
        <p className="font-pixel text-[9px] tracking-[0.24em] text-paper/30 uppercase">
          Divider — no settings, renders as rule with dot
        </p>
      );

    case "callout":
      return (
        <div className="grid gap-3">
          <textarea
            rows={3}
            value={block.text}
            onChange={(event) => update(block.id, { text: event.target.value })}
            placeholder="Callout text — supports <b> <i> <reveal> inline"
            className={`${FIELD} resize-y`}
          />
          <div className="flex gap-2">
            {(["info", "warning", "success"] as const).map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => update(block.id, { tone })}
                className={`border px-3 py-1.5 font-pixel text-[9px] tracking-[0.2em] uppercase ${
                  block.tone === tone ? "border-spectre bg-spectre text-night" : "border-paper/20 text-paper/50"
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
        </div>
      );

    case "embed":
      return (
        <div className="grid gap-3">
          <input
            value={block.url}
            onChange={(event) => update(block.id, { url: event.target.value })}
            placeholder="https://youtube.com/watch?v=... or https://twitter.com/..."
            className={FIELD}
          />
          <input
            value={block.caption}
            onChange={(event) => update(block.id, { caption: event.target.value })}
            placeholder="Caption (optional)"
            className={FIELD}
          />
        </div>
      );

    case "button":
      return (
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_120px]">
          <input
            value={block.label}
            onChange={(e) => update(block.id, { label: e.target.value })}
            placeholder="Button label"
            className={FIELD}
          />
          <input
            value={block.href}
            onChange={(e) => update(block.id, { href: e.target.value })}
            placeholder="/contact or https://..."
            className={FIELD}
          />
          <select
            value={block.variant}
            onChange={(e) => update(block.id, { variant: e.target.value as any })}
            className={FIELD}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="outline">Outline</option>
          </select>
        </div>
      );

    case "stats":
      return (
        <div className="grid gap-3">
          {block.items.map((item, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                value={item.value}
                onChange={(e) => {
                  const items = [...block.items];
                  items[idx] = { ...items[idx], value: e.target.value };
                  update(block.id, { items });
                }}
                placeholder="100"
                className={FIELD}
              />
              <input
                value={item.label}
                onChange={(e) => {
                  const items = [...block.items];
                  items[idx] = { ...items[idx], label: e.target.value };
                  update(block.id, { items });
                }}
                placeholder="Label"
                className={FIELD}
              />
              <button
                onClick={() => update(block.id, { items: block.items.filter((_, i) => i !== idx) })}
                className="grid h-10 w-10 place-items-center border border-paper/20 text-paper/45"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            onClick={() => update(block.id, { items: [...block.items, { label: "Label", value: "100" }] })}
            className="inline-flex w-fit items-center gap-1.5 font-pixel text-[9px] tracking-[0.24em] text-paper/45 uppercase hover:text-spectre"
          >
            <Plus className="h-3 w-3" /> Add stat
          </button>
        </div>
      );

    case "gallery":
      return (
        <div className="grid gap-3">
          {block.images.map((img, idx) => (
            <div key={idx} className="grid gap-2 border border-paper/10 p-3">
              <ImageField value={img.src} onChange={(src) => {
                const images = [...block.images];
                images[idx] = { ...images[idx], src };
                update(block.id, { images });
              }} />
              <div className="grid gap-2 md:grid-cols-[1fr_1fr_40px]">
                <input value={img.alt} onChange={(e) => {
                  const images = [...block.images];
                  images[idx] = { ...images[idx], alt: e.target.value };
                  update(block.id, { images });
                }} placeholder="Alt" className={FIELD} />
                <input value={img.caption ?? ""} onChange={(e) => {
                  const images = [...block.images];
                  images[idx] = { ...images[idx], caption: e.target.value };
                  update(block.id, { images });
                }} placeholder="Caption" className={FIELD} />
                <button onClick={() => update(block.id, { images: block.images.filter((_, i) => i !== idx) })} className="grid h-10 w-10 place-items-center border border-paper/20 text-paper/45">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          <button onClick={() => update(block.id, { images: [...block.images, { src: "", alt: "", caption: "" }] })} className="inline-flex w-fit items-center gap-1.5 font-pixel text-[9px] tracking-[0.24em] text-paper/45 uppercase hover:text-spectre">
            <Plus className="h-3 w-3" /> Add image
          </button>
        </div>
      );

    case "quote":
      return (
        <div className="grid gap-3">
          <textarea
            rows={2}
            value={block.text}
            onChange={(event) => update(block.id, { text: event.target.value })}
            placeholder="Quote"
            className={`${FIELD} resize-y`}
          />
          <input
            value={block.attribution}
            onChange={(event) =>
              update(block.id, { attribution: event.target.value })
            }
            placeholder="Attribution"
            className={FIELD}
          />
        </div>
      );

    case "code":
      return (
        <div className="grid gap-3">
          <input
            value={block.label}
            onChange={(event) => update(block.id, { label: event.target.value })}
            placeholder="Label (optional)"
            className={FIELD}
          />
          <textarea
            rows={5}
            value={block.text}
            onChange={(event) => update(block.id, { text: event.target.value })}
            placeholder="Highlighted text"
            className={`${FIELD} resize-y font-pixel`}
          />
        </div>
      );

    case "list":
      return (
        <div className="grid gap-3">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={block.ordered}
              onChange={(event) =>
                update(block.id, { ordered: event.target.checked })
              }
              className="h-4 w-4 accent-[#35AEE4]"
            />
            <span className="font-pixel text-[9.5px] tracking-[0.24em] text-paper/55 uppercase">
              Numbered
            </span>
          </label>
          {block.items.map((item, index) => (
            <div key={index} className="flex gap-2">
              <input
                value={item}
                onChange={(event) => {
                  const items = [...block.items];
                  items[index] = event.target.value;
                  update(block.id, { items });
                }}
                placeholder={`Item ${index + 1}`}
                className={FIELD}
              />
              <button
                type="button"
                onClick={() =>
                  update(block.id, {
                    items: block.items.filter((_, i) => i !== index),
                  })
                }
                className="grid h-7 w-7 place-items-center border border-paper/20 text-paper/45 hover:text-paper"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => update(block.id, { items: [...block.items, ""] })}
            className="inline-flex w-fit items-center gap-1.5 font-pixel text-[9px] tracking-[0.24em] text-paper/45 uppercase hover:text-spectre"
          >
            <Plus className="h-3 w-3" /> Add item
          </button>
        </div>
      );

    case "table":
      return (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            {block.headers.map((header, index) => (
              <input
                key={index}
                value={header}
                onChange={(event) => {
                  const headers = [...block.headers];
                  headers[index] = event.target.value;
                  update(block.id, { headers });
                }}
                placeholder={`Header ${index + 1}`}
                className={`${FIELD} max-w-[190px]`}
              />
            ))}
            <button
              type="button"
              onClick={() =>
                update(block.id, {
                  headers: [...block.headers, ""],
                  rows: block.rows.map((row) => [...row, ""]),
                })
              }
              className="inline-flex w-fit items-center gap-1.5 font-pixel text-[9px] tracking-[0.24em] text-paper/45 uppercase hover:text-spectre"
            >
              <Plus className="h-3 w-3" /> Column
            </button>
          </div>
          {block.rows.map((row, rowIndex) => (
            <div key={rowIndex} className="flex flex-wrap gap-2">
              {row.map((cell, cellIndex) => (
                <input
                  key={cellIndex}
                  value={cell}
                  onChange={(event) => {
                    const rows = block.rows.map((r) => [...r]);
                    rows[rowIndex][cellIndex] = event.target.value;
                    update(block.id, { rows });
                  }}
                  className={`${FIELD} max-w-[190px]`}
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  update(block.id, {
                    rows: block.rows.filter((_, i) => i !== rowIndex),
                  })
                }
                className="grid h-7 w-7 place-items-center border border-paper/20 text-paper/45 hover:text-paper"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              update(block.id, {
                rows: [...block.rows, block.headers.map(() => "")],
              })
            }
            className="inline-flex w-fit items-center gap-1.5 font-pixel text-[9px] tracking-[0.24em] text-paper/45 uppercase hover:text-spectre"
          >
            <Plus className="h-3 w-3" /> Row
          </button>
        </div>
      );

    case "image":
      return (
        <div className="grid gap-3">
          <ImageField value={block.src} onChange={(src) => update(block.id, { src })} />
          <div className="grid gap-3 md:grid-cols-2">
            <input
              value={block.alt}
              onChange={(event) => update(block.id, { alt: event.target.value })}
              placeholder="Alt text"
              className={FIELD}
            />
            <input
              value={block.caption}
              onChange={(event) => update(block.id, { caption: event.target.value })}
              placeholder="Caption"
              className={FIELD}
            />
          </div>
        </div>
      );

    case "imageGroup":
      return (
        <div className="grid gap-3">
          {block.images.map((image, index) => (
            <div key={index} className="grid gap-2 border border-paper/10 p-3">
              <ImageField
                value={image.src}
                onChange={(src) => {
                  const images = block.images.map((item, i) =>
                    i === index ? { ...item, src } : item,
                  );
                  update(block.id, { images });
                }}
              />
              <div className="flex gap-2">
                <input
                  value={image.alt}
                  onChange={(event) => {
                    const images = block.images.map((item, i) =>
                      i === index ? { ...item, alt: event.target.value } : item,
                    );
                    update(block.id, { images });
                  }}
                  placeholder="Alt text"
                  className={FIELD}
                />
                <button
                  type="button"
                  onClick={() =>
                    update(block.id, {
                      images: block.images.filter((_, i) => i !== index),
                    })
                  }
                  className="grid h-7 w-7 place-items-center border border-paper/20 text-paper/45 hover:text-paper"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              update(block.id, {
                images: [...block.images, { src: "", alt: "" }],
              })
            }
            className="inline-flex w-fit items-center gap-1.5 font-pixel text-[9px] tracking-[0.24em] text-paper/45 uppercase hover:text-spectre"
          >
            <Plus className="h-3 w-3" /> Add image
          </button>
          <input
            value={block.caption}
            onChange={(event) => update(block.id, { caption: event.target.value })}
            placeholder="Caption"
            className={FIELD}
          />
        </div>
      );

    case "video":
      return (
        <div className="grid gap-3">
          <input
            value={block.url}
            onChange={(event) => update(block.id, { url: event.target.value })}
            placeholder="https://youtube.com/watch?v=…"
            className={FIELD}
          />
          <input
            value={block.caption}
            onChange={(event) => update(block.id, { caption: event.target.value })}
            placeholder="Caption"
            className={FIELD}
          />
        </div>
      );

    default:
      return null;
  }
}



function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex w-fit items-center gap-1.5 font-pixel text-[9px] tracking-[0.24em] text-paper/45 uppercase transition-colors hover:text-spectre"
    >
      <Plus className="h-3 w-3" />
      {label}
    </button>
  );
}
