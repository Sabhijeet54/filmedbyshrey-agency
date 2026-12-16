"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useApi, useCatalog, useSession } from "@/lib/session";
import { date, inr } from "@/lib/format";
import { Package } from "@/components/Packages";
import { Alert, Button, Card, Empty, ErrorList, Field, Input, Select, Spinner, StatusPill, Textarea } from "@/components/ui";

type Req = { reference: string; package: string; package_number: string; price_paise: number; final_price_paise: number | null; preferred_date: string | null; city: string; theme: string | null; notes: string; status: string; status_label: string; scheduled_at: string | null; created_at: string; quotes: { id: string; reference: string; status: string; total_paise: number; valid_until: string | null; lines: { description: string; amount_paise: number }[] }[] };
const TONE: Record<string, any> = { new: "info", contacted: "info", quoted: "warn", awaiting_payment: "warn", confirmed: "good", shoot_completed: "good", editing: "good", delivered: "good", closed: "neutral", cancelled: "bad" };

function Requests() {
  const sp = useSearchParams();
  const { site } = useSession();
  const catalog = useCatalog();
  const { data: list, loading, reload } = useApi<Req[]>("/model/portfolio-enquiries");
  const { data: pk } = useApi<{ results: Package[] }>("/packages");
  const [f, setF] = useState({ package: "", state: "", city: "", preferred_date: "", alternate_date: "", theme: "", notes: "" });
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<any>(null);
  const [showForm, setShowForm] = useState(!!sp.get("package"));

  useEffect(() => {
    const slug = sp.get("package");
    if (slug && pk) {
      const p = pk.results.find((x) => x.slug === slug);
      if (p) setF((v) => ({ ...v, package: String(p.id) }));
    }
  }, [sp, pk]);

  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const chosen = pk?.results.find((p) => String(p.id) === f.package);
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => v && k !== "state" && fd.append(k, v));
      files.slice(0, 5).forEach((x) => fd.append("references", x));
      const r = await api("/model/portfolio-enquiries", { form: fd });
      setDone(r);
      setShowForm(false);
      reload();
    } catch (x) {
      setErr(x);
    } finally {
      setBusy(false);
    }
  }
  async function respond(id: string, action: "accept" | "decline") {
    try { await api(`/quotes/${id}/${action}`, { method: "POST", body: {} }); reload(); } catch (x: any) { alert(x.message); }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[36px]">Portfolio shoots</h1>
          <p className="mt-1 text-muted">Professional shoots by {site?.photography_partner || "Filmed by Shrey"}. <Link href="/packages" className="underline">Compare packages</Link></p>
        </div>
        {!showForm && <Button onClick={() => setShowForm(true)}>Request a shoot</Button>}
      </div>
      {done && <div className="mt-5"><Alert tone="success"><strong>Request {done.reference} sent.</strong> {done.ack}{done.attachment_errors?.length ? ` Some reference images weren't accepted: ${done.attachment_errors.join(" ")}` : ""}</Alert></div>}

      {showForm && (
        <form onSubmit={submit} className="mt-6">
          <Card>
            <h2 className="text-xl">Request a portfolio shoot</h2>
            <div className="mt-5 space-y-5">
              <ErrorList error={err} />
              <Field label="Package" id="pk" required>
                <Select id="pk" required value={f.package} onChange={set("package")}>
                  <option value="">Choose a package</option>
                  {pk?.results.map((p) => <option key={p.id} value={p.id}>{p.number} {p.name} — {inr(p.price_paise)}</option>)}
                </Select>
              </Field>
              {chosen && <p className="rounded-xl bg-cloud px-4 py-3 text-[14px]">Includes: {chosen.inclusions.join(", ")}.{chosen.exclusions.length ? ` Not included: ${chosen.exclusions.join(", ")}.` : ""}</p>}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="State" id="st" required>
                  <Select id="st" required value={f.state} onChange={(e) => setF({ ...f, state: e.target.value, city: "" })}>
                    <option value="">Choose</option>{catalog?.states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                </Field>
                <Field label="City for the shoot" id="ct" required error={err?.field?.("city")}>
                  <Select id="ct" required disabled={!f.state} value={f.city} onChange={set("city")}>
                    <option value="">Choose</option>{catalog?.cities.filter((c) => String(c.parent_id) === f.state).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Preferred date" id="pd" error={err?.field?.("preferred_date")}><Input id="pd" type="date" min={today} value={f.preferred_date} onChange={set("preferred_date")} /></Field>
                <Field label="Alternate date (optional)" id="ad"><Input id="ad" type="date" min={today} value={f.alternate_date} onChange={set("alternate_date")} /></Field>
                <Field label="Theme (optional)" id="th">
                  <Select id="th" value={f.theme} onChange={set("theme")}>
                    <option value="">No preference</option><option value="western">Western</option><option value="traditional">Traditional</option><option value="fashion">Fashion</option><option value="bridal">Bridal</option><option value="casual">Casual / lifestyle</option><option value="other">Other</option>
                  </Select>
                </Field>
                <Field label="Reference images (optional)" id="rf" hint="Up to 5 JPEG/PNG/WebP images"><Input id="rf" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} /></Field>
              </div>
              <Field label="Notes (optional)" id="nt" hint="Looks you'd like, outfits, anything we should know."><Textarea id="nt" rows={3} maxLength={2000} value={f.notes} onChange={set("notes")} /></Field>
              <p className="text-[13.5px] text-muted">The price is held at today's rate for this request. Our team will contact you to confirm the date, final quotation and advance before anything is booked.</p>
              <div className="flex gap-3"><Button type="submit" busy={busy}>Send shoot request</Button><Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button></div>
            </div>
          </Card>
        </form>
      )}

      <h2 className="mt-10 text-2xl">My requests</h2>
      <div className="mt-4">
        {loading ? <Spinner /> : !list?.length ? (
          <Empty title="No shoot requests yet">Choose a package to request your first professional portfolio shoot.</Empty>
        ) : (
          <ul className="space-y-4">
            {list.map((r) => (
              <li key={r.reference}><Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-lg font-bold">{r.package_number} {r.package}</p>
                  <StatusPill tone={TONE[r.status]}>{r.status_label}</StatusPill>
                </div>
                <p className="mt-1 text-[14px] text-muted">{r.reference} · {inr(r.final_price_paise ?? r.price_paise)} · {r.city}{r.preferred_date ? ` · preferred ${date(r.preferred_date)}` : ""}{r.scheduled_at ? ` · scheduled ${date(r.scheduled_at, true)}` : ""}</p>
                {r.quotes.filter((q) => q.status === "sent").map((q) => (
                  <div key={q.id} className="mt-4 rounded-2xl bg-cloud p-4">
                    <p className="font-semibold">Quotation {q.reference}: {inr(q.total_paise)}{q.valid_until ? ` (valid until ${date(q.valid_until)})` : ""}</p>
                    <ul className="mt-2 text-[14px]">{q.lines.map((l, i) => <li key={i} className="flex justify-between"><span>{l.description}</span><span>{inr(l.amount_paise)}</span></li>)}</ul>
                    <div className="mt-3 flex gap-2"><Button size="sm" onClick={() => respond(q.id, "accept")}>Accept quotation</Button><Button size="sm" variant="outline" onClick={() => respond(q.id, "decline")}>Decline</Button></div>
                  </div>
                ))}
                {r.quotes.filter((q) => q.status === "accepted").map((q) => <p key={q.id} className="mt-3 text-[14px] text-forest">Quotation {q.reference} accepted ({inr(q.total_paise)}). The agency will share payment details.</p>)}
              </Card></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense><Requests /></Suspense>;
}
