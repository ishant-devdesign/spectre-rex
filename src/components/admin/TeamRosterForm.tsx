"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Sparkles, X } from "lucide-react";
import { CardArtwork, PixelGlyph } from "@/components/cards/GameCard";
import { ImageField } from "@/components/admin/ImageField";
import { generatePixelSeed } from "@/lib/pixel-glyph";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";
import { saveTeamRoster } from "@/app/(admin)/admin/settings/team/actions";
import { MAX_TEAM_MEMBERS, STAT_KEYS, TEAM_TEXT_LIMITS, TEAM_IMAGE_ALT_LIMIT, validTeamImageUrl, validateTeamImageFile, suggestTeamStats, validateTeamRoster, type TeamRosterEntry, type TeamFieldErrors, type TeamTextKey } from "@/lib/team-model";

const inputClass = "w-full min-w-0 border border-paper/20 bg-white/[0.03] px-3 py-2.5 text-sm text-paper outline-none focus:border-spectre disabled:opacity-60";
const buttonClass = "inline-flex items-center justify-center gap-2 border border-paper/25 px-3 py-2 text-xs text-paper/75 hover:border-spectre hover:text-spectre disabled:opacity-40";
const labelClass = "block font-pixel text-[10px] tracking-[0.2em] text-paper/60 uppercase";

export function TeamRosterForm({ initial, initialRevision }: { initial: TeamRosterEntry[]; initialRevision: string | null }) {
  const [members, setMembers] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [revision, setRevision] = useState(initialRevision);
  const [errors, setErrors] = useState<Record<string, TeamFieldErrors>>({});
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();
  const [uploadingIds, setUploadingIds] = useState<Set<string>>(new Set());
  const uploading = uploadingIds.size > 0;
  const disabled = revision === null || pending;
  const changed = JSON.stringify(members) !== JSON.stringify(baseline);
  useUnsavedChangesGuard(changed, pending, uploading);

  function change(id: string, patch: Partial<TeamRosterEntry>) {
    setMembers((previous) => previous.map((member) => member.id === id ? { ...member, ...patch } : member));
    setErrors((previous) => ({ ...previous, [id]: {} }));
    setMessage("");
    setSuccess(false);
  }
  function move(index: number, delta: number) {
    setMembers((previous) => {
      const next = [...previous];
      const target = index + delta;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setMessage("");
    setSuccess(false);
  }
  function add() {
    if (members.length >= MAX_TEAM_MEMBERS) return;
    setMembers((previous) => [...previous, {
      id: crypto.randomUUID(), name: "", role: "", initials: "", description: "", flavor: "",
      seed: Math.floor(Math.random() * 2147483648), stats: { DESIGN: 3, CODE: 3, DRAGON: 4 }, active: false,
      imageUrl: null, imageAlt: null,
    }]);
    setMessage("");
    setSuccess(false);
  }
  function discardNew(id: string) {
    if (baseline.some((member) => member.id === id)) return;
    setMembers((previous) => previous.filter((member) => member.id !== id));
    setMessage("");
    setSuccess(false);
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || uploading || !changed) return;
    const parsed = validateTeamRoster(members);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setSuccess(false);
      setMessage(parsed.message || "Check the highlighted card fields.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await saveTeamRoster(parsed.members, revision);
        if (!result.ok) {
          setErrors(result.errors ?? {});
          setSuccess(false);
          setMessage(result.message);
          return;
        }
        setMembers(parsed.members);
        setBaseline(parsed.members);
        setRevision(result.revision);
        setErrors({});
        setSuccess(true);
        setMessage("Team saved. The Studio page and both press kits use the active roster.");
      } catch {
        setSuccess(false);
        setMessage("The save could not be confirmed. Reload before trying again.");
      }
    });
  }
  function textField(member: TeamRosterEntry, key: TeamTextKey, label: string, multiline = false) {
    const id = `team-${member.id}-${key}`;
    const error = errors[member.id]?.[key];
    const props = { id, value: member[key], maxLength: TEAM_TEXT_LIMITS[key], required: true, className: inputClass,
      "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined };
    return <div className="min-w-0 space-y-2">
      <label className={labelClass} htmlFor={id}>{label}</label>
      {multiline
        ? <textarea {...props} rows={2} onChange={(event) => change(member.id, { [key]: event.target.value })} />
        : <input {...props} onChange={(event) => change(member.id, { [key]: key === "initials" ? event.target.value.toUpperCase() : event.target.value })} />}
      {error && <p id={`${id}-error`} className="text-xs text-amber-300">{error}</p>}
    </div>;
  }
  const activeCount = members.filter((member) => member.active).length;
  return (
    <form onSubmit={save} className="mt-8 space-y-6">
      <fieldset disabled={disabled} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-none border border-paper/12 bg-white/[0.02] p-4">
          <p className="text-sm text-paper/65"><strong className="text-paper">{activeCount}</strong> visible · {members.length - activeCount} hidden · {members.length} total</p>
          <button type="button" onClick={add} disabled={members.length >= MAX_TEAM_MEMBERS} className={buttonClass}><Plus className="h-4 w-4" /> Add team member</button>
        </div>
        {members.map((member, index) => {
          const savedMember = baseline.find((item) => item.id === member.id);
          const existing = Boolean(savedMember);
          const error = errors[member.id] || {};
          return (
            <section key={member.id} aria-labelledby={`team-heading-${member.id}`} className="border border-paper/12 bg-white/[0.02] p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative grid h-12 w-12 shrink-0 place-items-center border border-paper/20 bg-night" aria-hidden>
                    <PixelGlyph seed={Number.isInteger(member.seed) ? member.seed : 0} mirrorAccents className="w-8 text-paper/50" />
                  </div>
                  <div>
                    <h2 id={`team-heading-${member.id}`} className="font-display text-base font-semibold break-words">{member.name || "New team member"}</h2>
                    <p className="font-pixel text-[10px] tracking-widest text-paper/45 uppercase">Position {index + 1} · {member.active ? "Visible" : "Hidden"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className={buttonClass} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${member.name || "member"} up`}><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" className={buttonClass} disabled={index === members.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${member.name || "member"} down`}><ArrowDown className="h-4 w-4" /></button>
                  <label className="flex cursor-pointer items-center gap-2 p-2 text-sm text-paper/75">
                    <input type="checkbox" checked={member.active} onChange={(event) => change(member.id, { active: event.target.checked })} className="accent-spectre" />
                    Visible on site
                  </label>
                  {!existing && <button type="button" className={buttonClass} disabled={uploadingIds.has(member.id)} onClick={() => discardNew(member.id)}><X className="h-4 w-4" /> Discard new card</button>}
                </div>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 border-t border-paper/10 pt-5">
                {textField(member, "name", "Display name")}
                {textField(member, "role", "Role")}
                {textField(member, "initials", "Card initials")}
                <div className="space-y-2">
                  <label htmlFor={`seed-${member.id}`} className={labelClass}>Pixel glyph seed</label>
                  <input id={`seed-${member.id}`} type="number" min={0} max={2147483647} step={1} value={Number.isFinite(member.seed) ? member.seed : ""} required className={inputClass} aria-invalid={Boolean(error.seed)}
                    onChange={(event) => change(member.id, { seed: event.target.valueAsNumber })} />
                  {error.seed && <p className="text-xs text-amber-300">{error.seed}</p>}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative grid h-16 w-16 shrink-0 place-items-center border border-paper/20 bg-night" aria-hidden="true">
                      <PixelGlyph seed={Number.isInteger(member.seed) ? member.seed : 0} mirrorAccents className="w-11 text-paper/85" />
                    </div>
                    <div className="flex flex-1 flex-wrap gap-2">
                      <button type="button" className={buttonClass} onClick={() => change(member.id, { seed: generatePixelSeed(member.seed) })}>
                        <Sparkles className="h-4 w-4" /> Generate pixel artwork
                      </button>
                      {savedMember && savedMember.seed !== member.seed && (
                        <button type="button" className={buttonClass} onClick={() => change(member.id, { seed: savedMember.seed })}>Restore saved seed</button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-paper/45">Generate a new left-to-right mirrored glyph, or edit its seed. Changes are drafts until saved. An uploaded card image stays selected; clear it to display the glyph instead.</p>
                </div>
                {textField(member, "description", "Card description", true)}
                {textField(member, "flavor", "Flavor text", true)}
              </div>
              <div className="mt-5 border-t border-paper/10 pt-5">
                <label htmlFor={`team-image-${member.id}`} className={labelClass}>Optional card image</label>
                <p className="mt-1 text-xs leading-relaxed text-paper/45">Upload a public JPG, PNG, WebP, AVIF or GIF (up to 10 MB) to replace the glyph. Use a 5:4 image for the best fit. The glyph returns when the image is cleared or cannot load. Files are public in the media library even for hidden cards.</p>
                <div className="mt-3 grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
                  <div className="space-y-3">
                    <ImageField value={member.imageUrl || ""} id={`team-image-${member.id}`} maxLength={2048}
                      placeholder="Upload or paste a studio media image URL"
                      rasterOnly validateFile={validateTeamImageFile} validateSource={validTeamImageUrl}
                      disabled={disabled}
                      onUploadState={(busy) => setUploadingIds((previous) => {
                        const next = new Set(previous);
                        if (busy) next.add(member.id); else next.delete(member.id);
                        return next;
                      })}
                      onChange={(src) => change(member.id, { imageUrl: src || null, imageAlt: src === member.imageUrl ? member.imageAlt : null })}
                    />
                    {error.imageUrl && <p role="alert" className="text-xs text-amber-300">{error.imageUrl}</p>}
                    {member.imageUrl && (
                      <div className="space-y-2">
                        <label htmlFor={`image-alt-${member.id}`} className={labelClass}>Image description (alt text)</label>
                        <input id={`image-alt-${member.id}`} value={member.imageAlt || ""} maxLength={TEAM_IMAGE_ALT_LIMIT} required className={inputClass} aria-invalid={Boolean(error.imageAlt)} onChange={(event) => change(member.id, { imageAlt: event.target.value })} placeholder="Describe what the image shows" />
                        {error.imageAlt && <p role="alert" className="text-xs text-amber-300">{error.imageAlt}</p>}
                      </div>
                    )}
                    <p className="text-xs text-paper/45">Removing a card image only clears the reference; it does not delete the media file.</p>
                  </div>
                  <div>
                    <p className="mb-2 font-pixel text-[10px] tracking-widest text-paper/55 uppercase">Artwork preview</p>
                    <div className="group relative grid aspect-[10/8] place-items-center overflow-hidden border border-paper/10 bg-white/[0.035]">
                      <CardArtwork key={member.imageUrl || "glyph"} index={member.initials} initials={member.initials} seed={Number.isInteger(member.seed) ? member.seed : 0} dark teamArtwork imageUrl={validTeamImageUrl(member.imageUrl) ? member.imageUrl : null} imageAlt={member.imageAlt || "Selected card image preview"} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-5 border-t border-paper/10 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className={labelClass}>Playful RPG stats</p>
                    <p className="mt-1 text-xs text-paper/45">Creative card flavor, not a measured performance score.</p>
                  </div>
                  <button type="button" className={buttonClass} onClick={() => change(member.id, { stats: suggestTeamStats(member.role) })}><Sparkles className="h-4 w-4" /> Generate stats</button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {STAT_KEYS.map((key) => (
                    <div key={key} className="space-y-2">
                      <label htmlFor={`${member.id}-${key}`} className={labelClass}>{key}</label>
                      <input id={`${member.id}-${key}`} type="number" min={0} max={5} step={1} required value={Number.isFinite(member.stats[key]) ? member.stats[key] : ""} aria-invalid={Boolean(error[key])} className={inputClass}
                        onChange={(event) => change(member.id, { stats: { ...member.stats, [key]: event.target.valueAsNumber } })} />
                      {error[key] && <p className="text-xs text-amber-300">{error[key]}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-4 border border-paper/12 bg-white/[0.02] p-4 md:p-5">
        <p role="status" className={`text-sm ${message ? success ? "text-spectre" : "text-amber-300" : "text-paper/50"}`}>{message || (uploading ? "Waiting for image upload…" : disabled && !pending ? "Saving is unavailable until storage is ready." : changed ? "Unsaved changes" : "All changes saved")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={disabled || uploading || !changed} onClick={() => { setMembers(baseline); setErrors({}); setMessage(""); setSuccess(false); }} className={buttonClass}>Discard edits</button>
          <button type="submit" disabled={disabled || uploading || !changed} className="inline-flex items-center gap-2 bg-spectre px-4 py-3 font-pixel text-[10px] tracking-[0.18em] text-night uppercase hover:bg-paper disabled:opacity-40"><Save className="h-4 w-4" /> {pending ? "Saving…" : "Save team"}</button>
        </div>
      </div>
    </form>
  );
}
