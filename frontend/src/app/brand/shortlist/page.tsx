"use client";
import { api } from "@/lib/api";
import { useApi } from "@/lib/session";
import ModelCard, { TalentCard } from "@/components/ModelCard";
import { Empty, LinkButton, Spinner } from "@/components/ui";

type S = TalentCard & { available: boolean };

export default function Shortlist() {
  const { data, loading, setData } = useApi<S[]>("/client/shortlist");
  async function remove(id: string) {
    await api(`/client/shortlist/${id}`, { method: "DELETE" });
    setData((data || []).filter((x) => x.public_id !== id));
  }
  const avail = (data || []).filter((x) => x.available);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[36px]">Shortlist</h1>
          <p className="mt-1 text-muted">Saved models. Send one enquiry for all of them, or pick a few.</p>
        </div>
        {avail.length > 0 && <LinkButton href={`/brand/enquiry/new?models=${avail.map((x) => x.public_id).join(",")}`}>Enquire about {avail.length} model{avail.length > 1 ? "s" : ""}</LinkButton>}
      </div>
      <div className="mt-8">
        {loading ? <Spinner /> : !data?.length ? (
          <Empty title="Your shortlist is empty" action={<LinkButton href="/talent">Find models</LinkButton>}>Tap the heart on any model card to save them here.</Empty>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3">
            {data.map((m) => m.available ? (
              <ModelCard key={m.public_id} m={m} action={<button onClick={() => remove(m.public_id)} className="rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-semibold shadow-sm">Remove</button>} />
            ) : (
              <div key={m.public_id} className="flex aspect-[4/5] flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-line p-4 text-center">
                <p className="font-semibold">{m.public_id}</p>
                <p className="mt-1 text-sm text-muted">No longer available</p>
                <button onClick={() => remove(m.public_id)} className="mt-3 text-sm font-semibold underline">Remove</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
