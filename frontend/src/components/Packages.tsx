import Link from "next/link";
import { inr } from "@/lib/format";

export type Package = {
  id: number; number: string; name: string; slug: string; price_paise: number; edited_photos: number; reels: number;
  makeup: string; makeup_label: string; dress_jewellery: boolean; summary: string; inclusions: string[]; exclusions: string[];
  terms: string; featured_eligible: boolean; is_highlighted: boolean; images: { url: string; alt: string }[];
};

export function PackageGrid({ packages, tone = "light", cta = true }: { packages: Package[]; tone?: "light" | "dark"; cta?: boolean }) {
  const dark = tone === "dark";
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {packages.map((p) => (
        <div key={p.id} className={`relative flex flex-col rounded-[var(--radius-card)] p-6 ${dark ? "bg-white/[.06] ring-1 ring-white/15" : "border border-line bg-white"} ${p.is_highlighted ? (dark ? "ring-2 ring-gold" : "border-2 border-gold") : ""}`}>
          <div className="flex items-baseline justify-between">
            <span className={`font-display text-[15px] font-bold ${dark ? "text-gold" : "text-studio"}`}>{p.number}</span>
            {p.is_highlighted && <span className="rounded-full bg-gold px-2.5 py-0.5 text-[12px] font-semibold text-white">Popular</span>}
          </div>
          <h3 className="mt-3 text-[22px]">{p.name}</h3>
          <p className="mt-1 font-display text-[34px] font-bold tracking-[-0.04em]">{inr(p.price_paise)}</p>
          <ul className={`mt-4 space-y-2 text-[14.5px] ${dark ? "text-white/90" : ""}`}>
            {p.inclusions.map((x) => (
              <li key={x} className="flex gap-2"><span aria-hidden className={dark ? "text-gold" : "text-forest"}>✓</span>{x}</li>
            ))}
            {p.exclusions.map((x) => (
              <li key={x} className={`flex gap-2 ${dark ? "text-white/50" : "text-muted"}`}><span aria-hidden>–</span><span><span className="sr-only">Not included: </span>{x}</span></li>
            ))}
          </ul>
          {cta && (
            <Link href={`/model/requests?package=${p.slug}`} className={`mt-6 inline-flex h-11 items-center justify-center rounded-full text-sm font-semibold ${dark ? "bg-white text-forest hover:bg-blush" : "bg-studio text-white hover:bg-studio-dark"}`}>
              Book portfolio shoot
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
