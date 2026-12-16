"use client";
import { useState } from "react";
import { api } from "@/lib/api";

export default function ShortlistButton({ publicId, initial = false, compact = false }: { publicId: string; initial?: boolean; compact?: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (on) await api(`/client/shortlist/${publicId}`, { method: "DELETE" });
      else await api("/client/shortlist", { body: { public_id: publicId } });
      setOn(!on);
    } finally {
      setBusy(false);
    }
  }
  if (compact)
    return (
      <button onClick={toggle} disabled={busy} aria-pressed={on} aria-label={on ? "Remove from shortlist" : "Add to shortlist"} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm hover:scale-105">
        <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? "#c22c36" : "none"} stroke="#c22c36" strokeWidth="2"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.4 1.1 4.2 2.4C11.8 6.1 13.2 5 15.2 5c3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" /></svg>
      </button>
    );
  return (
    <button onClick={toggle} disabled={busy} aria-pressed={on} className={`inline-flex h-12 items-center justify-center gap-2 rounded-full border px-6 text-[15px] font-semibold ${on ? "border-studio bg-blush text-studio-dark" : "border-ink/20 hover:border-ink"}`}>
      {on ? "Shortlisted" : "Add to shortlist"}
    </button>
  );
}
