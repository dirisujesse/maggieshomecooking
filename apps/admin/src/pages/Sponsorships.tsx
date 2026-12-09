import { useEffect, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router";
import { DEAL_STAGES, formatNaira, PARTNERSHIP_FORMATS, type DealStage } from "@maggies/core";
import { api, type Deal, type Settings, type SupporterSummary } from "../api";
import { useApp, useLoad } from "../app-context";
import { Dialog } from "../components/Dialog";
import { Icon } from "../components/Icon";
import { ProductsPanel } from "./Shop";

const DAY = 86_400_000;

const monthName = (date: string) => new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
const dayMonth = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

function replyNote(deal: Deal, replyDays: number): string {
  const days = Math.ceil((new Date(deal.createdAt).getTime() + replyDays * DAY - Date.now()) / DAY);
  if (days < 0) return "New · reply overdue";
  if (days === 0) return "New · reply due today";
  return `New · reply due in ${days} day${days === 1 ? "" : "s"}`;
}

function DealCard({
  deal,
  replyDays,
  onOpen,
  onDragStart,
}: {
  deal: Deal;
  replyDays: number;
  onOpen: () => void;
  onDragStart: (e: DragEvent) => void;
}) {
  const confirmed = deal.stage === "confirmed";
  const detail =
    deal.stage === "enquiry" && deal.publishDate ? `${deal.format} · wants ${monthName(deal.publishDate)}` : deal.format;
  let extra: React.ReactNode = null;
  if (confirmed) {
    const parts = [deal.filmDate ? `Films ${dayMonth(deal.filmDate)}` : "Filming date to set", deal.valueKobo != null ? formatNaira(deal.valueKobo) : null];
    extra = <span className="deal__extra deal__extra--pepper">{parts.filter(Boolean).join(" · ")}</span>;
  } else if (deal.stage === "enquiry") {
    extra = (
      <>
        {deal.budget && <span className="deal__detail">Budget {deal.budget}</span>}
        <span className="deal__extra deal__extra--alert">{replyNote(deal, replyDays)}</span>
      </>
    );
  } else if (deal.valueKobo != null) {
    extra = <span className="deal__extra">{formatNaira(deal.valueKobo)}</span>;
  } else if (deal.budget) {
    extra = <span className="deal__detail">Budget {deal.budget}</span>;
  }

  return (
    <button type="button" className={`deal${confirmed ? " deal--confirmed" : ""}`} draggable onDragStart={onDragStart} onClick={onOpen}>
      <strong>
        {deal.brand}
        {deal.product ? ` · ${deal.product}` : ""}
      </strong>
      <span className="deal__detail">{detail}</span>
      {extra}
    </button>
  );
}

type DealForm = Pick<Deal, "brand" | "stage" | "format"> & {
  product: string;
  contactName: string;
  email: string;
  budget: string;
  value: string;
  publishDate: string;
  filmDate: string;
  message: string;
  notes: string;
};

const toForm = (d: Deal | null): DealForm => ({
  brand: d?.brand ?? "",
  stage: d?.stage ?? "enquiry",
  format: d?.format ?? PARTNERSHIP_FORMATS[0],
  product: d?.product ?? "",
  contactName: d?.contactName ?? "",
  email: d?.email ?? "",
  budget: d?.budget ?? "",
  value: d?.valueKobo != null ? String(d.valueKobo / 100) : "",
  publishDate: d?.publishDate ?? "",
  filmDate: d?.filmDate ?? "",
  message: d?.message ?? "",
  notes: d?.notes ?? "",
});

const ALL_STAGES: { stage: DealStage; label: string }[] = [
  ...DEAL_STAGES,
  { stage: "paid", label: "Paid" },
  { stage: "lost", label: "Didn’t go ahead" },
];

function DealDialog({ deal, onClose, onSaved }: { deal: Deal | null; onClose: () => void; onSaved: () => void }) {
  const { notify } = useApp();
  const [form, setForm] = useState(() => toForm(deal));
  const [busy, setBusy] = useState(false);
  const set = (changes: Partial<DealForm>) => setForm((f) => ({ ...f, ...changes }));

  const save = async () => {
    if (!form.brand.trim()) return notify("Add the brand’s name.", "error");
    const { value, ...rest } = form;
    const input = { ...rest, valueKobo: value ? Math.round(Number(value) * 100) : null };
    setBusy(true);
    try {
      if (deal) await api.patch(`/deals/${deal.id}`, input);
      else await api.post("/deals", input);
      notify(deal ? "Deal saved." : "Deal added.");
      onSaved();
    } catch (e) {
      notify((e as Error).message, "error");
      setBusy(false);
    }
  };

  const formats: string[] = [...PARTNERSHIP_FORMATS];
  if (!formats.includes(form.format)) formats.push(form.format);

  return (
    <Dialog title={deal ? deal.brand : "Add deal"} onClose={onClose} onSubmit={save} busy={busy} submitLabel={deal ? "Save" : "Add deal"} wide>
      {deal?.message && (
        <blockquote className="deal-message">
          {deal.message}
          {deal.email && (
            <a className="btn btn--sm" href={`mailto:${deal.email}?subject=${encodeURIComponent(`Re: ${deal.brand} × Maggie’s Home Cooking`)}`}>
              <Icon name="mail" size={16} />
              Reply
            </a>
          )}
        </blockquote>
      )}
      <div className="field-grid field-grid--wide">
        <label className="label">
          Brand
          <input className="input" autoFocus={!deal} value={form.brand} onChange={(e) => set({ brand: e.target.value })} />
        </label>
        <label className="label">
          Product
          <input className="input" placeholder="e.g. cooking oil" value={form.product} onChange={(e) => set({ product: e.target.value })} />
        </label>
        <label className="label">
          Stage
          <select className="select" value={form.stage} onChange={(e) => set({ stage: e.target.value as DealStage })}>
            {ALL_STAGES.map((s) => (
              <option key={s.stage} value={s.stage}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Format
          <select className="select" value={form.format} onChange={(e) => set({ format: e.target.value })}>
            {formats.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="label">
          Contact
          <input className="input" value={form.contactName} onChange={(e) => set({ contactName: e.target.value })} />
        </label>
        <label className="label">
          Email
          <input className="input" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
        </label>
        <label className="label">
          Their budget
          <input className="input" value={form.budget} onChange={(e) => set({ budget: e.target.value })} />
        </label>
        <label className="label">
          Agreed value (₦)
          <input className="input" type="number" min={0} step="any" inputMode="decimal" value={form.value} onChange={(e) => set({ value: e.target.value })} />
        </label>
        <label className="label">
          Wants to publish
          <input className="input" type="date" value={form.publishDate} onChange={(e) => set({ publishDate: e.target.value })} />
        </label>
        <label className="label">
          Filming date
          <input className="input" type="date" value={form.filmDate} onChange={(e) => set({ filmDate: e.target.value })} />
        </label>
      </div>
      <label className="label">
        Notes
        <textarea className="textarea" rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
      </label>
    </Dialog>
  );
}

export function Sponsorships({ focus }: { focus?: "support" }) {
  const { me, notify } = useApp();
  const { data: deals, error, reload, setData } = useLoad<Deal[]>("/deals");
  const { data: support } = useLoad<SupporterSummary>("/supporters/summary");
  const { data: settings } = useLoad<Settings>("/settings");
  // The partner page promises a reply within this many days.
  const replyDays = Number(settings?.reply_days) || 3;
  const [editing, setEditing] = useState<Deal | "new" | null>(null);
  const [over, setOver] = useState<DealStage | null>(null);
  const dragged = useRef<Deal | null>(null);
  const supportRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (focus === "support" && support) supportRef.current?.scrollIntoView({ block: "start" });
  }, [focus, support]);

  const moveDeal = async (deal: Deal, stage: DealStage) => {
    if (deal.stage === stage || !deals) return;
    setData(deals.map((d) => (d.id === deal.id ? { ...d, stage } : d)));
    try {
      await api.patch(`/deals/${deal.id}`, { stage });
    } catch (e) {
      notify((e as Error).message, "error");
      reload();
    }
  };

  const exportCredits = () => {
    if (!support?.creditNames.length) return;
    const blob = new Blob([`Thank you, kitchen friends\n\n${support.creditNames.join("\n")}\n`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: "end-screen-credits.txt" });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="page-head">
        <div className="page-head__titles">
          <h1 className="page-title">Sponsorships</h1>
          <span className="page-sub">Brand deals from first enquiry to paid, plus viewer support.</span>
        </div>
        <div className="actions">
          {me?.mediaKitUrl ? (
            <a className="btn" href={me.mediaKitUrl} target="_blank" rel="noreferrer">
              Media kit
            </a>
          ) : (
            <Link className="btn" to="/settings" title="Add a link to your media kit in Settings">
              Media kit
            </Link>
          )}
          <button type="button" className="btn btn--primary" onClick={() => setEditing("new")}>
            <Icon name="plus" strokeWidth={2.4} />
            Add deal
          </button>
        </div>
      </div>

      {error ? (
        <p className="error-text">{error}</p>
      ) : !deals ? (
        <p className="loading">Loading…</p>
      ) : (
        <div className="pipeline">
          {DEAL_STAGES.map(({ stage, label }) => {
            const inStage = deals.filter((d) => d.stage === stage);
            return (
              <section
                key={stage}
                aria-label={label}
                className={`pipeline__col${over === stage ? " is-over" : ""}`}
                onDragOver={(e) => {
                  if (!dragged.current) return;
                  e.preventDefault();
                  setOver(stage);
                }}
                onDragLeave={() => setOver((s) => (s === stage ? null : s))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  if (dragged.current) void moveDeal(dragged.current, stage);
                  dragged.current = null;
                }}
              >
                <h2 className="pipeline__head">
                  <span>{label}</span>
                  <span className="muted">{inStage.length}</span>
                </h2>
                {inStage.map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    replyDays={replyDays}
                    onOpen={() => setEditing(deal)}
                    onDragStart={(e) => {
                      dragged.current = deal;
                      e.dataTransfer.effectAllowed = "move";
                    }}
                  />
                ))}
                {!inStage.length && (
                  <span className="dashed">{stage === "live" ? "Drag a deal here once its video is live" : "Drag a deal here"}</span>
                )}
              </section>
            );
          })}
        </div>
      )}

      <div className="row">
        <ProductsPanel />

        <section ref={supportRef} className="panel panel--pad side support" aria-labelledby="support-title">
          <h2 id="support-title" className="panel-title">
            Viewer support
          </h2>
          <dl className="support__stats">
            <div>
              <dt>Monthly supporters</dt>
              <dd>{support ? support.monthlySupporters : "—"}</dd>
            </div>
            <div>
              <dt>This month</dt>
              <dd>{support ? formatNaira(support.thisMonthKobo) : "—"}</dd>
            </div>
          </dl>
          {support && (
            <>
              <span className="support__text">
                {support.creditNames.length
                  ? `Kitchen friends are thanked in the credits — the next end screen lists ${support.creditNames.length} name${support.creditNames.length === 1 ? "" : "s"}.`
                  : "Kitchen friends are thanked in the credits. No names for the next end screen yet."}
              </span>
              {support.creditNames.length > 0 && (
                <button type="button" className="btn btn--link support__export" onClick={exportCredits}>
                  Export credits for the end screen
                </button>
              )}
            </>
          )}
        </section>
      </div>

      {editing && (
        <DealDialog
          deal={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}
