import { useEffect, useState } from "react";
import { api, type Settings } from "../api";
import { useApp, useLoad } from "../app-context";

type Kind = "text" | "url" | "email" | "number" | "naira" | "lines";
interface Field {
  key: string;
  label: string;
  kind?: Kind;
  hint?: string;
}

const GROUPS: { title: string; note?: string; fields: Field[] }[] = [
  {
    title: "You",
    fields: [
      { key: "owner_name", label: "Your name", hint: "Used in greetings and on the site" },
      { key: "contact_email", label: "Contact email", kind: "email" },
      { key: "hero_sticker", label: "Home page sticker", hint: "The handwritten note on the home page hero" },
    ],
  },
  {
    title: "Channel & links",
    note: "Channel numbers appear on the partner page. Leave one empty to hide it.",
    fields: [
      { key: "channel_url", label: "YouTube channel", kind: "url" },
      { key: "facebook_url", label: "Facebook", kind: "url" },
      { key: "substack_url", label: "Substack", kind: "url" },
      { key: "channel_subscriber_count", label: "Subscribers", kind: "number" },
      { key: "channel_view_count", label: "Total views", kind: "number" },
      { key: "channel_video_count", label: "Videos", kind: "number" },
    ],
  },
  {
    title: "Partnerships",
    note: "Rates show on the partner page. Leave them empty to show “Rates on request”.",
    fields: [
      { key: "partnerships_email", label: "Partnerships email", kind: "email" },
      { key: "reply_days", label: "Reply within (days)", kind: "number" },
      { key: "media_kit_url", label: "Media kit link", kind: "url" },
      { key: "rate_sponsored_recipe_kobo", label: "Sponsored recipe from (₦)", kind: "naira" },
      { key: "rate_product_integration_kobo", label: "Product integration from (₦)", kind: "naira" },
      { key: "rate_shorts_bundle_kobo", label: "Shorts & Reels bundle from (₦)", kind: "naira" },
      { key: "budget_ranges", label: "Budget choices on the enquiry form", kind: "lines", hint: "One per line" },
    ],
  },
  {
    title: "Viewer support",
    note: "Each tier shows “Coming soon” until it has a payment link.",
    fields: [
      { key: "support_once_url", label: "One-off payment link", kind: "url" },
      { key: "support_once_amount_kobo", label: "One-off amount (₦)", kind: "naira", hint: "Empty for any amount" },
      { key: "support_friend_url", label: "Kitchen friend payment link", kind: "url" },
      { key: "support_friend_amount_kobo", label: "Kitchen friend monthly (₦)", kind: "naira" },
      { key: "support_family_url", label: "Kitchen family payment link", kind: "url" },
      { key: "support_family_amount_kobo", label: "Kitchen family monthly (₦)", kind: "naira" },
    ],
  },
  {
    title: "Shop",
    fields: [
      { key: "delivery_note", label: "Delivery note", kind: "lines", hint: "Shown on product pages and the basket" },
      { key: "payment_provider", label: "Payment provider", hint: "For your records — checkout isn’t connected yet" },
    ],
  },
];

const ALL_FIELDS = GROUPS.flatMap((g) => g.fields);

/** Stored values are kobo; the form shows naira. */
function toForm(settings: Settings): Settings {
  return Object.fromEntries(
    ALL_FIELDS.map((f) => {
      const v = settings[f.key] ?? "";
      return [f.key, f.kind === "naira" && v ? String(Number(v) / 100) : v];
    }),
  );
}
function fromForm(form: Settings): Settings {
  return Object.fromEntries(
    ALL_FIELDS.map((f) => {
      const v = (form[f.key] ?? "").trim();
      return [f.key, f.kind === "naira" && v ? String(Math.round(Number(v) * 100)) : v];
    }),
  );
}

export function SettingsPage() {
  const { notify, refreshMe } = useApp();
  const { data, error } = useLoad<Settings>("/settings");
  const [form, setForm] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm(toForm(data));
  }, [data]);

  if (error) return <p className="error-text">{error}</p>;
  if (!form || !data) return <p className="loading">Loading…</p>;
  const dirty = JSON.stringify(fromForm(form)) !== JSON.stringify(fromForm(toForm(data)));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = ALL_FIELDS.find((f) => (f.kind === "naira" || f.kind === "number") && form[f.key]?.trim() && !Number.isFinite(Number(form[f.key])));
    if (bad) return notify(`“${bad.label}” needs to be a number.`, "error");
    setSaving(true);
    try {
      const saved = await api.put<Settings>("/settings", fromForm(form));
      setForm(toForm(saved));
      refreshMe();
      notify("Settings saved.");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="settings">
      <div className="page-head">
        <div className="page-head__titles">
          <h1 className="page-title">Settings</h1>
          <span className="page-sub">Details the website shows. Anything left empty is hidden or shows a friendly fallback.</span>
        </div>
        <div className="actions">
          <button type="submit" className="btn btn--primary" disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </div>

      {GROUPS.map((group) => (
        <section key={group.title} className="panel panel--pad settings__group" aria-labelledby={`g-${group.title}`}>
          <div>
            <h2 id={`g-${group.title}`} className="panel-title">
              {group.title}
            </h2>
            {group.note && <p className="muted small">{group.note}</p>}
          </div>
          <div className="field-grid field-grid--wide">
            {group.fields.map((f) => (
              <label key={f.key} className={`label${f.kind === "lines" ? " label--full" : ""}`}>
                {f.label}
                {f.kind === "lines" ? (
                  <textarea className="textarea" rows={3} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                ) : (
                  <input
                    className="input"
                    // Links may be site paths like /media-kit.pdf, so they aren't validated as full URLs.
                    type={f.kind === "email" ? "email" : "text"}
                    inputMode={f.kind === "naira" ? "decimal" : f.kind === "number" ? "numeric" : f.kind === "url" ? "url" : undefined}
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                )}
                {f.hint && <span className="hint">{f.hint}</span>}
              </label>
            ))}
          </div>
        </section>
      ))}
    </form>
  );
}
