export function FeaturedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[12px] font-semibold text-white" title="Featured: agency-approved Filmed by Shrey portfolio shoot">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" />
      </svg>
      {!compact && "Featured"}
      {compact && <span className="sr-only">Featured</span>}
    </span>
  );
}

export function VerifiedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#1d6fd6] px-2 py-0.5 text-[12px] font-semibold text-white" title="Verified: identity/profile checked by the agency">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" aria-hidden>
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      {!compact && "Verified"}
      {compact && <span className="sr-only">Verified</span>}
    </span>
  );
}
