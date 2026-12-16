"use client";
import Link from "next/link";
import { useApi } from "@/lib/session";
import { date } from "@/lib/format";
import { Empty, LinkButton, Spinner, StatusPill } from "@/components/ui";
import { enquiryTone as tone } from "@/lib/brand";

type E = { reference: string; title: string; project_type: string; status: string; created_at: string; date_from: string | null; dates_tbd: boolean; location: string; number_of_models: number; models: string[] };


export default function Enquiries() {
  const { data, loading } = useApi<E[]>("/client/enquiries");
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[36px]">My enquiries</h1>
        <LinkButton href="/brand/enquiry/new">New enquiry</LinkButton>
      </div>
      <div className="mt-6">
        {loading ? <Spinner /> : !data?.length ? (
          <Empty title="No enquiries yet" action={<LinkButton href="/talent">Find models</LinkButton>}>Shortlist models and send an enquiry, or send a general brief and we'll recommend talent.</Empty>
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line">
            <table className="w-full min-w-[640px] text-left text-[14.5px]">
              <thead className="bg-cloud text-muted"><tr><th className="px-4 py-3 font-medium">Enquiry</th><th className="px-4 py-3 font-medium">Shoot</th><th className="px-4 py-3 font-medium">Models</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Sent</th></tr></thead>
              <tbody>
                {data.map((e) => (
                  <tr key={e.reference} className="border-t border-line">
                    <td className="px-4 py-3"><Link href={`/brand/enquiries/${e.reference}`} className="font-semibold hover:underline">{e.title}</Link><div className="text-[13px] text-muted">{e.reference} · {e.project_type}</div></td>
                    <td className="px-4 py-3">{e.dates_tbd ? "Dates TBD" : date(e.date_from)}<div className="text-[13px] text-muted">{e.location}</div></td>
                    <td className="px-4 py-3">{e.models.length ? e.models.join(", ") : `${e.number_of_models} needed`}</td>
                    <td className="px-4 py-3"><StatusPill tone={tone(e.status)}>{e.status}</StatusPill></td>
                    <td className="px-4 py-3 text-muted">{date(e.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
