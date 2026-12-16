import Link from "next/link";
import { FeaturedBadge, VerifiedBadge } from "./Badges";
import { inr } from "@/lib/format";

export type TalentCard = {
  public_id: string;
  display_name: string;
  base_city: string | null;
  base_state?: string | null;
  categories: string[];
  verified: boolean;
  featured: boolean;
  cover_url: string | null;
  cover_thumb_url: string | null;
  preview?: boolean;
  age?: number | null;
  languages?: string[];
  followers_display?: string | null;
  followers_status?: string | null;
  pricing?: { mode: string; amount_paise?: number; unit?: string };
};

export function Portrait({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  return (
    <div className={`backdrop-sweep relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] ${className}`}>
      <div className="halo" aria-hidden />
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className="relative h-full w-full object-cover" />
      ) : (
        <div className="relative flex h-full items-end p-4 text-sm text-muted">Photo coming soon</div>
      )}
    </div>
  );
}

export default function ModelCard({ m, action }: { m: TalentCard; action?: React.ReactNode }) {
  return (
    <article className="group relative">
      <Link href={`/talent/${m.public_id}`} className="block rounded-[var(--radius-card)]">
        <div className="relative">
          <Portrait src={m.cover_thumb_url || m.cover_url} alt={`${m.display_name}, ${m.public_id}`} />
          <div className="absolute left-3 right-14 top-3 flex flex-wrap gap-1.5">
            {m.featured && <FeaturedBadge />}
            {m.verified && <VerifiedBadge compact />}
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <h3 className="truncate text-[17px] tracking-[-0.02em] group-hover:underline">{m.display_name}</h3>
          <span className="shrink-0 text-[12.5px] text-muted">{m.public_id}</span>
        </div>
        <p className="text-[13.5px] text-muted">
          {[m.age ? `${m.age} yrs` : null, m.base_city].filter(Boolean).join(", ")}
          {m.followers_display && (
            <>
              {" "}
              <span className="text-ink">· {m.followers_display} followers</span>
              {m.followers_status === "unverified" && <span> (unverified)</span>}
            </>
          )}
        </p>
        {m.categories?.length > 0 && <p className="mt-0.5 truncate text-[13px] text-muted">{m.categories.slice(0, 3).join(", ")}</p>}
        {m.pricing?.mode === "rate" && m.pricing.amount_paise && (
          <p className="mt-0.5 text-[13px] font-semibold">From {inr(m.pricing.amount_paise)} / session</p>
        )}
      </Link>
      {action && <div className="absolute right-3 top-3">{action}</div>}
    </article>
  );
}
