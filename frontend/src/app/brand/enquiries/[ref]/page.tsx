"use client";
import Link from "next/link";
import { use, useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/session";
import { date, inr } from "@/lib/format";
import { Alert, Button, Card, Empty, Spinner, StatusPill, Textarea } from "@/components/ui";
import { enquiryTone as tone } from "@/lib/brand";

type Q = { id: string; reference: string; status: string; valid_until: string | null; sent_at: string; message: string; terms: string; subtotal_paise: number; tax_paise: number; total_paise: number; lines: { description: string; model: string | null; quantity: number; unit_price_paise: number; amount_paise: number }[] };
type D = { reference: string; title: string; project_type: string; status: string; created_at: string; date_from: string | null; date_to: string | null; dates_tbd: boolean; location: string; number_of_models: number; models: string[]; selected_models: string[]; brief: string; duration: string; working_hours: string; budget_type: string; budget_paise: number | null; usage_channels: string; notes: string; quotes: Q[];
  bookings: { reference: string; status: string; starts_at: string; ends_at: string; location: string; models: string[]; payments: { kind: string; amount_paise: number; status: string; paid_at: string | null; payment_link: string }[]; contracts: { id: string; title: string; status: string; download: string }[] }[] };

export default function Detail({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = use(params);
  const { data: e, loading, error, reload } = useApi<D>(`/client/enquiries/${ref}`);
  const [declining, setDeclining] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ tone: any; text: string } | null>(null);
  if (loading) return <Spinner />;
  if (error || !e) return <Empty title="Enquiry not found" action={<Link href="/brand/enquiries" className="underline">Back to enquiries</Link>} />;
  async function respond(id: string, action: "accept" | "decline") {
    setMsg(null);
    try {
      await api(`/quotes/${id}/${action}`, { body: { reason } });
      setMsg({ tone: "success", text: action === "accept" ? "Quotation accepted. Our team will share the advance payment details and contract next." : "Quotation declined. Our team may follow up with a revised quote." });
      setDeclining(null);
      reload();
    } catch (x: any) {
      setMsg({ tone: "error", text: x.message });
    }
  }
  const open = e.quotes.find((q) => q.status === "sent");
  return (
    <div>
      <Link href="/brand/enquiries" className="text-sm text-muted hover:text-ink">← All enquiries</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[34px]">{e.title}</h1>
        <StatusPill tone={tone(e.status)}>{e.status}</StatusPill>
      </div>
      <p className="mt-1 text-muted">{e.reference} · {e.project_type} · sent {date(e.created_at)}</p>
      {msg && <div className="mt-4"><Alert tone={msg.tone}>{msg.text}</Alert></div>}

      {open && (
        <Card className="mt-6 border-2 border-gold">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl">Quotation {open.reference}</h2>
            {open.valid_until && <span className="text-sm text-muted">Valid until {date(open.valid_until)}</span>}
          </div>
          {open.message && <p className="mt-2 whitespace-pre-line text-[15px]">{open.message}</p>}
          <QuoteTable q={open} />
          {open.terms && <p className="mt-3 whitespace-pre-line text-[13.5px] text-muted">{open.terms}</p>}
          {declining === open.id ? (
            <div className="mt-4 space-y-3">
              <Textarea rows={2} placeholder="Optional: tell us why (budget, dates, talent…)" value={reason} onChange={(x) => setReason(x.target.value)} aria-label="Reason for declining" />
              <div className="flex gap-2"><Button variant="dark" onClick={() => respond(open.id, "decline")}>Confirm decline</Button><Button variant="ghost" onClick={() => setDeclining(null)}>Cancel</Button></div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={() => respond(open.id, "accept")}>Accept quotation</Button>
              <Button variant="outline" onClick={() => setDeclining(open.id)}>Decline</Button>
            </div>
          )}
        </Card>
      )}

      {e.bookings.length > 0 && (
        <section className="mt-6 space-y-4">
          {e.bookings.map((b) => (
            <Card key={b.reference}>
              <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl">Booking {b.reference}</h2><StatusPill tone={b.status === "Confirmed" ? "good" : "neutral"}>{b.status}</StatusPill></div>
              <p className="mt-1 text-[14.5px] text-muted">{date(b.starts_at, true)} – {date(b.ends_at, true)} · {b.location} · {b.models.join(", ")}</p>
              {b.payments.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold">Payments</p>
                  <ul className="mt-1 text-[14.5px]">{b.payments.map((p, i) => (
                    <li key={i} className="flex flex-wrap justify-between gap-2 border-b border-line py-2">
                      <span>{p.kind} · {inr(p.amount_paise)}</span>
                      <span>{p.status}{p.paid_at ? ` · ${date(p.paid_at)}` : ""}{p.payment_link && <> · <a href={p.payment_link} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Pay now</a></>}</span>
                    </li>
                  ))}</ul>
                </div>
              )}
              {b.contracts.length > 0 && <div className="mt-4"><p className="text-sm font-semibold">Contracts</p><ul className="mt-1 text-[14.5px]">{b.contracts.map((c) => <li key={c.id}><a href={c.download} className="font-semibold underline">{c.title}</a> <span className="text-muted">({c.status})</span></li>)}</ul></div>}
              <p className="mt-4 text-[13px] text-muted">The agency coordinates with the talent on your behalf. Contact our team for any changes.</p>
            </Card>
          ))}
        </section>
      )}

      <Card className="mt-6">
        <h2 className="text-xl">Your brief</h2>
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-[15px] sm:grid-cols-2">
          <div><dt className="text-muted">Dates</dt><dd>{e.dates_tbd ? "To be decided" : `${date(e.date_from)}${e.date_to ? ` – ${date(e.date_to)}` : ""}`}</dd></div>
          <div><dt className="text-muted">Location</dt><dd>{e.location}</dd></div>
          <div><dt className="text-muted">Duration</dt><dd>{e.duration || "TBD"}{e.working_hours ? ` · ${e.working_hours}` : ""}</dd></div>
          <div><dt className="text-muted">Models needed</dt><dd>{e.number_of_models}{e.models.length ? ` · requested ${e.models.join(", ")}` : ""}</dd></div>
          <div><dt className="text-muted">Budget</dt><dd>{e.budget_paise ? `${inr(e.budget_paise)} (${e.budget_type.toLowerCase()})` : e.budget_type}</dd></div>
          <div><dt className="text-muted">Usage</dt><dd>{e.usage_channels || "—"}</dd></div>
        </dl>
        <p className="mt-4 whitespace-pre-line text-[15px]">{e.brief}</p>
        {e.selected_models.length > 0 && <p className="mt-4 text-[15px]"><span className="text-muted">Selected by the agency:</span> {e.selected_models.map((m) => <Link key={m} href={`/talent/${m}`} className="mr-2 font-semibold underline">{m}</Link>)}</p>}
      </Card>

      {e.quotes.filter((q) => q.status !== "sent").length > 0 && (
        <Card className="mt-6">
          <h2 className="text-xl">Quotation history</h2>
          <ul className="mt-3 divide-y divide-line">{e.quotes.filter((q) => q.status !== "sent").map((q) => (
            <li key={q.id} className="py-3">
              <details>
                <summary className="flex cursor-pointer justify-between gap-2 text-[15px]"><span>{q.reference} · {inr(q.total_paise)}</span><StatusPill tone={q.status === "accepted" ? "good" : "neutral"}>{q.status}</StatusPill></summary>
                <QuoteTable q={q} />
              </details>
            </li>
          ))}</ul>
        </Card>
      )}
    </div>
  );
}

function QuoteTable({ q }: { q: Q }) {
  return (
    <table className="mt-4 w-full text-[14.5px]">
      <tbody>
        {q.lines.map((l, i) => (
          <tr key={i} className="border-b border-line">
            <td className="py-2">{l.description}{l.model ? <span className="text-muted"> · {l.model}</span> : ""}{l.quantity > 1 ? <span className="text-muted"> × {l.quantity}</span> : ""}</td>
            <td className="py-2 text-right">{inr(l.amount_paise)}</td>
          </tr>
        ))}
        {q.tax_paise > 0 && <tr className="border-b border-line"><td className="py-2 text-muted">Tax</td><td className="py-2 text-right">{inr(q.tax_paise)}</td></tr>}
        <tr><td className="py-2 font-semibold">Total</td><td className="py-2 text-right font-display text-lg font-bold">{inr(q.total_paise)}</td></tr>
      </tbody>
    </table>
  );
}
