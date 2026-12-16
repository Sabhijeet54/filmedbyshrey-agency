"use client";
import { Catalog } from "@/lib/session";
import { Select } from "./ui";

/** State → city → area cascading selects (IDs). */
export function LocationSelect({ catalog, value, onChange, withArea = true, required, ids }: {
  catalog: Catalog | null;
  value: { state?: number | null; city?: number | null; area?: number | null };
  onChange: (v: { state: number | null; city: number | null; area: number | null }) => void;
  withArea?: boolean;
  required?: boolean;
  ids?: { state?: string; city?: string; area?: string };
}) {
  const cities = catalog?.cities.filter((c) => c.parent_id === value.state) || [];
  const areas = catalog?.areas.filter((a) => a.parent_id === value.city) || [];
  return (
    <div className={`grid gap-3 ${withArea ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      <Select id={ids?.state} aria-label="State" required={required} value={value.state ?? ""} onChange={(e) => onChange({ state: e.target.value ? +e.target.value : null, city: null, area: null })}>
        <option value="">State / UT</option>
        {catalog?.states.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </Select>
      <Select id={ids?.city} aria-label="City" required={required} disabled={!value.state} value={value.city ?? ""} onChange={(e) => onChange({ state: value.state ?? null, city: e.target.value ? +e.target.value : null, area: null })}>
        <option value="">City</option>
        {cities.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </Select>
      {withArea && (
        <Select id={ids?.area} aria-label="Area (optional)" disabled={!value.city || areas.length === 0} value={value.area ?? ""} onChange={(e) => onChange({ state: value.state ?? null, city: value.city ?? null, area: e.target.value ? +e.target.value : null })}>
          <option value="">{areas.length ? "Area (optional)" : "No areas listed"}</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </Select>
      )}
    </div>
  );
}
