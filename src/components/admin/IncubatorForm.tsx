"use client";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { ArrowUp, ArrowDown, Plus, Save, X } from "lucide-react";
import { ImageField } from "./ImageField";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";
import { saveIncubator } from "@/app/(admin)/admin/incubator/actions";
import {
  INCUBATOR_TYPES,
  defaultIncubator,
  blankIncubatorStage,
  publicIncubator,
  validateIncubator,
  validIncubatorImage,
  type IncubatorConfig,
  type IncubatorStage,
  type IncubatorType,
  type IncubatorTrigger,
} from "@/lib/incubator-model";
import { IncubatorReveal } from "@/components/sections/IncubatorReveal";
import type { DragonPalette } from "@/lib/incubator-dragon";

const fieldClass =
  "w-full min-w-0 border border-paper/20 bg-white/[0.03] px-3.5 py-2.5 text-sm text-paper outline-none focus:border-spectre disabled:opacity-50";
const buttonClass =
  "inline-flex items-center justify-center gap-2 border border-paper/25 px-3 py-2 text-sm text-paper/75 hover:border-spectre hover:text-spectre disabled:opacity-40";
const labelClass =
  "block font-pixel text-[10px] tracking-[0.2em] text-paper/60 uppercase";
const panelClass = "border border-paper/12 bg-white/[0.02] p-5 md:p-6";
function Field({
  label,
  id,
  children,
  note,
}: {
  label: string;
  id: string;
  children: ReactNode;
  note?: string;
}) {
  return (
    <div className="space-y-2">
      <label className={labelClass} htmlFor={id}>
        {label}
      </label>
      {children}
      {note && <p className="text-xs leading-relaxed text-paper/50">{note}</p>}
    </div>
  );
}
export function IncubatorForm({
  initial,
  initialRevision,
}: {
  initial: IncubatorConfig;
  initialRevision: number | null;
}) {
  const [draft, setDraft] = useState(initial),
    [baseline, setBaseline] = useState(initial),
    [revision, setRevision] = useState(initialRevision),
    [selected, setSelected] = useState(0),
    [pending, startTransition] = useTransition(),
    [busy, setBusy] = useState(false),
    [errors, setErrors] = useState<string[]>([]),
    [message, setMessage] = useState(""),
    [preview, setPreview] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  const disabled = revision === null || pending;
  const stage = draft.stages[selected];
  const final = selected === draft.stages.length - 1;
  useUnsavedChangesGuard(dirty, pending, busy);
  function update(patch: Partial<IncubatorConfig>) {
    setDraft((v) => ({ ...v, ...patch }));
    setErrors([]);
    setMessage("");
  }
  function editStage(patch: Partial<IncubatorStage>) {
    setDraft((v) => ({
      ...v,
      stages: v.stages.map((s, i) => (i === selected ? { ...s, ...patch } : s)),
    }));
    setErrors([]);
    setMessage("");
  }
  function add() {
    if (draft.stages.length >= 10) return;
    if (!draft.stages.length) {
      update({
        stages: [
          blankIncubatorStage(crypto.randomUUID()),
          blankIncubatorStage(crypto.randomUUID(), true),
        ],
        unlockedCount: 0,
      });
      setSelected(0);
      return;
    }
    const stages = [...draft.stages];
    const position = stages.length - 1;
    stages.splice(position, 0, blankIncubatorStage(crypto.randomUUID()));
    update({ stages, unlockedCount: Math.min(draft.unlockedCount, position) });
    setSelected(position);
  }
  function newCampaign() {
    update({
      ...defaultIncubator(),
      heading: draft.heading,
      intro: draft.intro,
      palette: draft.palette,
      stages: [
        blankIncubatorStage(crypto.randomUUID()),
        blankIncubatorStage(crypto.randomUUID(), true),
      ],
    });
    setSelected(0);
    setPreview(false);
    setMessage(
      "New campaign draft created. The saved campaign is untouched until you save.",
    );
  }
  function canMove(index: number, delta: number) {
    const target = index + delta;
    return (
      target >= 0 &&
      target < draft.stages.length - 1 &&
      index < draft.stages.length - 1 &&
      index < draft.unlockedCount === target < draft.unlockedCount
    );
  }
  function move(index: number, delta: number) {
    if (!canMove(index, delta)) return;
    const stages = [...draft.stages],
      target = index + delta;
    [stages[index], stages[target]] = [stages[target], stages[index]];
    update({ stages });
    setSelected(target);
  }
  function remove(index: number) {
    if (index >= draft.stages.length - 1 || draft.stages.length <= 2) return;
    const stages = draft.stages.filter((_, i) => i !== index);
    update({
      stages,
      unlockedCount: Math.max(
        0,
        draft.unlockedCount - (index < draft.unlockedCount ? 1 : 0),
      ),
    });
    setSelected(Math.min(selected, stages.length - 1));
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (disabled || busy || !dirty) return;
    const parsed = validateIncubator(draft);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setMessage("Check the fields below. Nothing has been published.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await saveIncubator(parsed.config, revision);
        if (!result.ok) {
          setMessage(result.message);
          setErrors(result.errors || []);
          return;
        }
        setDraft(parsed.config);
        setBaseline(parsed.config);
        setRevision(result.revision);
        setErrors([]);
        setMessage(
          parsed.config.enabled
            ? "Campaign saved. The unlocked fragments are available on Projects."
            : "Saved. The existing egg remains unchanged while the campaign is disabled.",
        );
      } catch {
        setMessage("The save could not be confirmed. Reload before retrying.");
      }
    });
  }
  const draftPreview = publicIncubator({ ...draft, enabled: true });
  return (
    <div className="mt-8">
      <form onSubmit={save} className="space-y-6">
        <fieldset
          disabled={disabled || busy}
          className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        >
          <div className="space-y-6 min-w-0">
            <section className={panelClass}>
              <h2 className="font-display text-lg font-bold">Campaign</h2>
              <p className="mt-2 text-sm leading-relaxed text-paper/55">
                Edits are drafts until you save. Disabling the campaign restores
                the original egg.
              </p>
              {draft.stages.length > 0 && (
                <button
                  type="button"
                  onClick={newCampaign}
                  className={`${buttonClass} mt-3`}
                >
                  Start new campaign draft
                </button>
              )}
              <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(e) => update({ enabled: e.target.checked })}
                  className="accent-spectre"
                />{" "}
                Enable reveal campaign on Projects
              </label>
              <div className="mt-5 space-y-4">
                <Field label="Public heading" id="incubator-heading">
                  <input
                    id="incubator-heading"
                    className={fieldClass}
                    value={draft.heading}
                    maxLength={100}
                    onChange={(e) => update({ heading: e.target.value })}
                  />
                </Field>
                <Field label="Public introduction" id="incubator-intro">
                  <textarea
                    id="incubator-intro"
                    rows={3}
                    className={fieldClass}
                    value={draft.intro}
                    maxLength={500}
                    onChange={(e) => update({ intro: e.target.value })}
                  />
                </Field>
                <Field label="Artwork accent" id="incubator-palette">
                  <select
                    id="incubator-palette"
                    className={fieldClass}
                    value={draft.palette}
                    onChange={(e) =>
                      update({ palette: e.target.value as DragonPalette })
                    }
                  >
                    <option value="ice">Spectre blue</option>
                    <option value="ember">Ember</option>
                    <option value="violet">Violet</option>
                  </select>
                </Field>
              </div>
            </section>
            <section className={panelClass}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">
                  Reveal stages
                </h2>
                <button
                  type="button"
                  onClick={add}
                  disabled={draft.stages.length >= 10}
                  className={buttonClass}
                >
                  <Plus className="h-4 w-4" />
                  {draft.stages.length ? "Add stage" : "Create campaign"}
                </button>
              </div>
              <p className="mt-2 text-sm text-paper/55">
                The final hatch remains last. Reorder within each release group;
                lock a stage first to move it across the release boundary.
              </p>
              <div className="mt-4 space-y-2">
                {draft.stages.map((s, i) => (
                  <div
                    key={s.id}
                    className="flex min-w-0 flex-wrap items-center gap-2 border border-paper/10 p-2"
                  >
                    <button
                      type="button"
                      onClick={() => setSelected(i)}
                      className={`min-w-0 flex-1 text-left p-2 ${i === selected ? "border border-spectre/60 bg-spectre/5" : "border border-transparent"}`}
                    >
                      <span className="block text-sm break-words">
                        {String(i + 1).padStart(2, "0")} · {s.title || s.type}
                      </span>
                      <span
                        className={`font-pixel text-[10px] uppercase tracking-wider ${i < draft.unlockedCount ? "text-spectre" : "text-paper/40"}`}
                      >
                        {i < draft.unlockedCount ? "Unlocked" : "Locked"} ·{" "}
                        {s.trigger === "tap" ? `${s.taps} taps` : "Scroll"}
                      </span>
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label={`Move stage ${i + 1} up`}
                        className={buttonClass}
                        disabled={!canMove(i, -1)}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move stage ${i + 1} down`}
                        className={buttonClass}
                        disabled={!canMove(i, 1)}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove stage ${i + 1}`}
                        className={buttonClass}
                        disabled={
                          i === draft.stages.length - 1 ||
                          draft.stages.length <= 2
                        }
                        onClick={() => remove(i)}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {!draft.stages.length && (
                <p className="mt-4 text-sm text-paper/45">
                  Start with a teaser and a final reveal. No sample project
                  content will be published.
                </p>
              )}
            </section>
          </div>
          <div className="min-w-0 space-y-6">
            <section className={panelClass}>
              <h2 className="font-display text-lg font-bold">
                {stage
                  ? final
                    ? "Final reveal"
                    : `Edit stage ${selected + 1}`
                  : "Stage editor"}
              </h2>
              {stage ? (
                <div className="mt-4 space-y-4">
                  <Field label="Content type" id="incubator-type">
                    <select
                      id="incubator-type"
                      value={stage.type}
                      className={fieldClass}
                      disabled={final}
                      onChange={(e) =>
                        editStage({ type: e.target.value as IncubatorType })
                      }
                    >
                      {INCUBATOR_TYPES.filter((t) =>
                        final ? t === "Final reveal" : t !== "Final reveal",
                      ).map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Reveal title" id="incubator-stage-title">
                    <input
                      id="incubator-stage-title"
                      value={stage.title}
                      className={fieldClass}
                      maxLength={100}
                      onChange={(e) => editStage({ title: e.target.value })}
                    />
                  </Field>
                  <Field label="Reveal copy" id="incubator-stage-body">
                    <textarea
                      id="incubator-stage-body"
                      value={stage.body}
                      className={fieldClass}
                      rows={4}
                      maxLength={1500}
                      onChange={(e) => editStage({ body: e.target.value })}
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Interaction" id="incubator-trigger">
                      <select
                        id="incubator-trigger"
                        className={fieldClass}
                        value={stage.trigger}
                        onChange={(e) =>
                          editStage({
                            trigger: e.target.value as IncubatorTrigger,
                          })
                        }
                      >
                        <option value="tap">Tap egg</option>
                        <option value="scroll">Scroll to charge</option>
                      </select>
                    </Field>
                    <Field label="Required taps" id="incubator-taps">
                      <input
                        id="incubator-taps"
                        type="number"
                        min={1}
                        max={20}
                        className={fieldClass}
                        disabled={stage.trigger === "scroll"}
                        value={Number.isFinite(stage.taps) ? stage.taps : ""}
                        onChange={(e) =>
                          editStage({ taps: e.target.valueAsNumber })
                        }
                      />
                    </Field>
                  </div>
                  <Field
                    label="Artwork / screenshot (optional)"
                    id="incubator-image"
                    note="The existing media uploader uses public storage. Do not upload confidential unreleased art until it can be shared; keep its URL out of drafts if it must remain private."
                  >
                    <ImageField
                      key={stage.id}
                      value={stage.image}
                      id="incubator-image"
                      onChange={(image) => editStage({ image })}
                      onUploadState={setBusy}
                      rasterOnly
                      maxLength={2048}
                      validateSource={validIncubatorImage}
                      disabled={disabled || busy}
                    />
                  </Field>
                  <Field label="Artwork alt text" id="incubator-alt">
                    <input
                      id="incubator-alt"
                      value={stage.imageAlt}
                      maxLength={250}
                      className={fieldClass}
                      onChange={(e) => editStage({ imageAlt: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="Reveal destination (optional)"
                    id="incubator-link"
                    note="Use a published project or Signal path, or an HTTPS trailer/wishlist link."
                  >
                    <input
                      id="incubator-link"
                      value={stage.link}
                      className={fieldClass}
                      placeholder="/projects/your-project"
                      maxLength={2048}
                      onChange={(e) => editStage({ link: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="Destination button label"
                    id="incubator-link-label"
                  >
                    <input
                      id="incubator-link-label"
                      value={stage.linkLabel}
                      className={fieldClass}
                      maxLength={60}
                      placeholder="View project"
                      onChange={(e) => editStage({ linkLabel: e.target.value })}
                    />
                  </Field>
                </div>
              ) : (
                <p className="mt-3 text-sm text-paper/50">
                  Create a campaign to edit its reveal stages.
                </p>
              )}
            </section>
            <section className={panelClass}>
              <h2 className="font-display text-lg font-bold">
                Release control
              </h2>
              <p className="mt-2 text-sm text-paper/55">
                {baseline.enabled
                  ? `${baseline.unlockedCount} of ${baseline.stages.length} stages currently public`
                  : "The campaign is currently disabled."}{" "}
                {draft.unlockedCount === draft.stages.length &&
                draft.stages.length > 0
                  ? "Final hatch selected in draft."
                  : "Future stages stay sealed."}
              </p>
              <div className="mt-4">
                <Field
                  label="Stages unlocked after saving"
                  id="incubator-unlocked"
                >
                  <select
                    id="incubator-unlocked"
                    className={fieldClass}
                    value={draft.unlockedCount}
                    onChange={(e) =>
                      update({ unlockedCount: Number(e.target.value) })
                    }
                  >
                    {Array.from({ length: draft.stages.length + 1 }, (_, i) => (
                      <option key={i} value={i}>
                        {i === 0
                          ? "0 — All sealed"
                          : i === draft.stages.length
                            ? `${i} — Final hatch enabled`
                            : `${i} — Through ${draft.stages[i - 1]?.title || `stage ${i}`}`}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={draft.unlockedCount >= draft.stages.length}
                    onClick={() =>
                      update({
                        unlockedCount: Math.min(
                          draft.stages.length,
                          draft.unlockedCount + 1,
                        ),
                      })
                    }
                  >
                    Unlock next stage
                  </button>
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={
                      !draft.stages.length ||
                      draft.unlockedCount === draft.stages.length
                    }
                    onClick={() =>
                      update({ unlockedCount: draft.stages.length })
                    }
                  >
                    Enable final hatch
                  </button>
                </div>
              </div>
              <p className="mt-4 border-l border-spectre/50 pl-3 text-xs leading-relaxed text-paper/55">
                The public server sends only unlocked stage content. Saving does
                not publish a project entry, send a campaign email, or modify
                Signals.
              </p>
            </section>
          </div>
        </fieldset>
        {errors.length > 0 && (
          <ul
            role="alert"
            className="space-y-1 border border-amber-300/30 p-4 text-sm text-amber-200"
          >
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border border-paper/15 bg-night/95 px-4 py-3 backdrop-blur">
          <div role="status" className="text-sm text-paper/60">
            {pending
              ? "Saving…"
              : busy
                ? "Uploading…"
                : dirty
                  ? "Unsaved changes"
                  : message || "All changes saved"}
            {message && dirty && (
              <span className="block text-amber-200">{message}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPreview((v) => !v)}
              className={buttonClass}
              disabled={!draftPreview || busy}
            >
              {preview ? "Hide visitor preview" : "Preview draft"}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(baseline);
                setSelected(0);
                setErrors([]);
                setMessage("");
              }}
              className={buttonClass}
              disabled={!dirty || disabled || busy}
            >
              Discard
            </button>
            <button
              type="submit"
              disabled={!dirty || disabled || busy}
              className="inline-flex items-center gap-2 border border-spectre bg-spectre px-4 py-2 text-sm font-semibold text-night disabled:opacity-40"
            >
              <Save className="h-4 w-4" /> Save Incubator
            </button>
          </div>
        </div>
      </form>
      {preview && draftPreview && (
        <section className="mt-6 border border-paper/20 bg-night">
          <div className="border-b border-paper/15 p-4 font-pixel text-xs tracking-widest text-spectre uppercase">
            Admin-only draft preview · not published
          </div>
          <IncubatorReveal
            key={JSON.stringify(draftPreview)}
            config={draftPreview}
            persist={false}
          />
        </section>
      )}
    </div>
  );
}
