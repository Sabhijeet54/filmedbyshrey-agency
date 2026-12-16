"use client";
import { useApi } from "@/lib/session";
import { date } from "@/lib/format";
import { Card, Empty, Spinner, StatusPill } from "@/components/ui";

type B = { reference: string; status: string; starts_at: string; ends_at: string; location: string; project: string; contracts: { id: string; title: string; status: string; download: string }[] };

export default function Bookings() {
  const { data, loading } = useApi<B[]>("/model/bookings");
  return (
    <div>
      <h1 className="text-[36px]">Bookings</h1>
      <p className="mt-1 text-muted">Confirmed work arranged by the agency. Our team shares shoot details with you directly.</p>
      <div className="mt-6">
        {loading ? <Spinner /> : !data?.length ? <Empty title="No bookings yet">When the agency confirms a booking for you, it'll appear here.</Empty> : (
          <ul className="space-y-4">
            {data.map((b) => (
              <li key={b.reference}><Card>
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-display text-lg font-bold">{b.project}</p><StatusPill tone={b.status === "Confirmed" ? "good" : b.status === "Cancelled" ? "bad" : "neutral"}>{b.status}</StatusPill></div>
                <p className="mt-1 text-[14.5px] text-muted">{b.reference} · {date(b.starts_at, true)} – {date(b.ends_at, true)} · {b.location}</p>
                {b.contracts.length > 0 && <ul className="mt-3 text-[14px]">{b.contracts.map((c) => <li key={c.id}><a className="font-semibold underline" href={c.download}>{c.title}</a> <span className="text-muted">({c.status})</span></li>)}</ul>}
              </Card></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
