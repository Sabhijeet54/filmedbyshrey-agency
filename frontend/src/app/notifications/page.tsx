"use client";
import Link from "next/link";
import { useEffect } from "react";
import { api } from "@/lib/api";
import { useApi, useSession } from "@/lib/session";
import { date } from "@/lib/format";
import RoleGate from "@/components/RoleGate";
import { Empty, PageTitle, Spinner } from "@/components/ui";

type N = { id: number; title: string; body: string; link: string; is_read: boolean; created_at: string };

function List() {
  const { data, loading } = useApi<N[]>("/notifications");
  const { refresh } = useSession();
  useEffect(() => {
    if (data?.some((n) => !n.is_read)) api("/notifications", { method: "POST" }).then(refresh);
  }, [data, refresh]);
  if (loading) return <Spinner />;
  if (!data?.length) return <Empty title="No notifications yet">Updates about your profile, enquiries and bookings will appear here.</Empty>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {data.map((n) => (
        <li key={n.id} className="py-4">
          <div className="flex justify-between gap-4">
            <p className="font-semibold">{!n.is_read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-studio" />}{n.link ? <Link href={n.link} className="hover:underline">{n.title}</Link> : n.title}</p>
            <span className="shrink-0 text-[13px] text-muted">{date(n.created_at, true)}</span>
          </div>
          {n.body && <p className="mt-1 text-[15px] text-muted">{n.body}</p>}
        </li>
      ))}
    </ul>
  );
}
export default function Page() {
  return (
    <div className="mx-auto max-w-[860px] px-5 pt-12">
      <PageTitle title="Notifications" />
      <RoleGate role="any"><List /></RoleGate>
    </div>
  );
}
