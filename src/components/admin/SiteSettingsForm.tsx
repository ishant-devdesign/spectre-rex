"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Check, Globe, Mail, Save, Settings2, Share2 } from "lucide-react";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";
import { ImageField } from "./ImageField";
import { SearchSharePreviews } from "./SearchSharePreviews";
import { saveSiteSettings } from "@/app/(admin)/admin/settings/actions";
import { SOCIAL_FIELDS, type SiteSettings, type SiteSettingKey, type SettingsErrors } from "@/lib/site-settings-model";

const fieldClass = "w-full min-w-0 border border-paper/20 bg-white/[0.03] px-3.5 py-2.5 text-sm text-paper placeholder:text-paper/30 outline-none focus:border-spectre disabled:opacity-60";
const labelClass = "block font-pixel text-[10px] tracking-[0.22em] text-paper/60 uppercase";
type TextKey = Exclude<SiteSettingKey, "showSignalDates">;

export function SiteSettingsForm({ initial, writable }: { initial: SiteSettings; writable: boolean }) {
  const [values, setValues] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const changed = Object.keys(values).some((key) => values[key as SiteSettingKey] !== baseline[key as SiteSettingKey]);
  const disabled = !writable || pending;
  const saveDisabled = disabled || uploading;
  useUnsavedChangesGuard(changed, pending, uploading);
  function change<K extends SiteSettingKey>(key: K, value: SiteSettings[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setMessage("");
    setSuccess(false);
  }

  function renderField(key: TextKey, label: string, helper: string, { multiline = false, max = 2048, type = "text", optional = false }: { multiline?: boolean; max?: number; type?: string; optional?: boolean } = {}) {
    const id = `settings-${key}`;
    const props = { id, name: key, value: values[key], maxLength: max, required: !optional,
      className: fieldClass, "aria-invalid": Boolean(errors[key]), "aria-describedby": `${id}-hint${errors[key] ? ` ${id}-error` : ""}` };
    return (
      <div className="min-w-0 space-y-2">
        <label className={labelClass} htmlFor={id}>{label}</label>
        {multiline ? <textarea {...props} rows={3} onChange={(event) => change(key, event.target.value)} />
          : <input {...props} type={type} onChange={(event) => change(key, event.target.value)} />}
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-paper/45">{helper}</p>
        {errors[key] && <p id={`${id}-error`} role="alert" className="text-xs text-amber-300">{errors[key]}</p>}
      </div>
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveDisabled || !changed) return;
    const submitted = { ...values };
    startTransition(async () => {
      try {
        const result = await saveSiteSettings(submitted);
        if (!result.ok) {
          setErrors(result.errors ?? {});
          setMessage(result.message);
          setSuccess(false);
          return;
        }
        setBaseline(submitted);
        setErrors({});
        setSuccess(true);
        setMessage("Settings saved. Public pages will use the new values on the next visit.");
      } catch {
        setSuccess(false);
        setMessage("The save could not be confirmed. Reload the page before trying again.");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-5">
      <p className="text-xs leading-relaxed text-paper/55">Edits are not saved automatically. Select Save settings to apply them to public pages.</p>
      <fieldset disabled={disabled} className="space-y-5">
        <section className="border border-paper/12 bg-white/[0.02] p-5 md:p-7">
          <h2 className="flex items-center gap-3 font-display text-lg font-bold"><Settings2 className="h-4 w-4 text-spectre" /> Public presentation</h2>
          <label className="mt-5 flex cursor-pointer flex-wrap items-center justify-between gap-4 border-t border-paper/10 pt-5">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Show publication dates</span>
              <span className="mt-1 block text-xs leading-relaxed text-paper/50">Show the verified publication date on public Signals cards and articles. Hidden dates remain stored and available to search engines.</span>
            </span>
            <input type="checkbox" role="switch" checked={values.showSignalDates} onChange={(event) => change("showSignalDates", event.target.checked)}
              className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full border border-paper/25 bg-paper/10 transition-colors before:absolute before:top-0.5 before:left-0.5 before:h-5 before:w-5 before:rounded-full before:bg-paper before:transition-transform checked:border-spectre checked:bg-spectre/50 checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-spectre" />
          </label>
          {errors.showSignalDates && <p role="alert" className="mt-2 text-xs text-amber-300">{errors.showSignalDates}</p>}
          <div className="mt-6 border-t border-paper/10 pt-6">{renderField("footerTagline", "Footer tagline", "Public studio description in the footer.", { max: 220, multiline: true })}</div>
        </section>

        <section className="border border-paper/12 bg-white/[0.02] p-5 md:p-7">
          <h2 className="flex items-center gap-3 font-display text-lg font-bold"><Globe className="h-4 w-4 text-spectre" /> Search and sharing</h2>
          <p className="mt-2 text-xs leading-relaxed text-paper/50">Site-wide fallback metadata and home page title. Page and article-specific titles, descriptions and cover artwork take priority. Canonical domain and indexing are managed in code.</p>
          <div className="mt-6 grid gap-6">
            {renderField("seoTitle", "Default search title / home title", "Keep this descriptive and relevant to the studio.", { max: 120 })}
            {renderField("seoDescription", "Default search description", "Used on pages without a custom description and in our default share preview.", { max: 320, multiline: true })}
            <div className="min-w-0 space-y-2">
              <label htmlFor="settings-shareImage" className={labelClass}>Default share image</label>
              <ImageField id="settings-shareImage" name="shareImage" value={values.shareImage}
                onChange={(value) => change("shareImage", value)} onUploadState={setUploading}
                placeholder="/assets/og.png" disabled={disabled} required maxLength={2048}
                rasterOnly showThumbnail={false} invalid={Boolean(errors.shareImage)}
                describedBy={`settings-shareImage-hint${errors.shareImage ? " settings-shareImage-error" : ""}`} />
              <p id="settings-shareImage-hint" className="text-xs leading-relaxed text-paper/45">Enter an existing /assets/ raster path or public HTTPS image URL, or upload directly to public media storage. Uploading doesn&apos;t save your settings; article covers remain preferred.</p>
              {errors.shareImage && <p id="settings-shareImage-error" role="alert" className="text-xs text-amber-300">{errors.shareImage}</p>}
            </div>
            <SearchSharePreviews values={values} />
          </div>
        </section>

        <section className="border border-paper/12 bg-white/[0.02] p-5 md:p-7">
          <h2 className="flex items-center gap-3 font-display text-lg font-bold"><Mail className="h-4 w-4 text-spectre" /> Public email aliases</h2>
          <p className="mt-2 text-xs leading-relaxed text-paper/50">Display and mailto links only. Use existing studio-owned aliases. Contact form delivery, Resend sender/recipient and mail forwarding are not changed here.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {renderField("generalEmail", "General", "Main public contact.", { type: "email", max: 254 })}
            {renderField("supportEmail", "Support", "Help and technical enquiries.", { type: "email", max: 254 })}
            {renderField("pressEmail", "Press", "Media and press kit enquiries.", { type: "email", max: 254 })}
            {renderField("businessEmail", "Business", "Partners and project enquiries.", { type: "email", max: 254 })}
          </div>
        </section>

        <section className="border border-paper/12 bg-white/[0.02] p-5 md:p-7">
          <h2 className="flex items-center gap-3 font-display text-lg font-bold"><Share2 className="h-4 w-4 text-spectre" /> Social profiles</h2>
          <p className="mt-2 text-xs leading-relaxed text-paper/50">Optional: add your verified public studio profiles. Only configured valid URLs appear in the footer and organization metadata; leave any field blank to hide it.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {SOCIAL_FIELDS.map((social) => <div className="min-w-0" key={social.key}>{renderField(social.key, social.name, `Full HTTPS ${social.name} profile URL.`, { type: "url", optional: true })}</div>)}
          </div>
        </section>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-4 border border-paper/12 bg-white/[0.02] p-4 md:p-5">
        <div className="min-w-0 flex-1">
          {message ? <p role="status" className={`flex items-start gap-2 text-sm ${success ? "text-spectre" : "text-amber-300"}`}>{success && <Check className="mt-0.5 h-4 w-4 shrink-0" />}<span>{message}</span></p>
            : <p className="text-xs text-paper/45">{!writable ? "Saving is unavailable until storage is ready." : uploading ? "Image upload in progress" : pending ? "Saving changes…" : changed ? "Unsaved changes" : "All changes saved"}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={saveDisabled || !changed} onClick={() => { setValues(baseline); setErrors({}); setMessage(""); setSuccess(false); }}
            className="border border-paper/20 px-4 py-3 font-pixel text-[10px] tracking-[0.18em] text-paper/70 uppercase hover:border-paper disabled:opacity-40">Discard edits</button>
          <button type="submit" disabled={saveDisabled || !changed} className="inline-flex items-center gap-2 bg-spectre px-4 py-3 font-pixel text-[10px] tracking-[0.18em] text-night uppercase hover:bg-paper disabled:opacity-40"><Save className="h-4 w-4" /> {pending ? "Saving…" : uploading ? "Uploading…" : "Save settings"}</button>
        </div>
      </div>
    </form>
  );
}
