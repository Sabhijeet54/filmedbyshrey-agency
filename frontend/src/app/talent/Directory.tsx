"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useCatalog, useSession } from "@/lib/session";
import ModelCard, { TalentCard } from "@/components/ModelCard";
import { Alert, Button, Chips, Empty, Input, LinkButton, Select, Spinner } from "@/components/ui";
import ShortlistButton from "@/components/ShortlistButton";

type Result = { count: number; page: number; pages: number; preview: boolean; pricing_filter: boolean; appearance_filter: boolean; results: TalentCard[] };

const FOLLOWERS = [["", "Any"], ["10k", "10K+"], ["20k", "20K+"], ["50k", "50K+"], ["100k", "100K+"], ["500k", "500K+"], ["1m", "1M+"]];
const GENDERS = [["female", "Female"], ["male", "Male"], ["non_binary", "Non-binary"]];
const SORTS = [["featured", "Featured first"], ["followers_desc", "Followers: high to low"], ["followers_asc", "Followers: low to high"], ["newest", "Recently added"]];
const APPEARANCE = [["fair", "Fair"], ["wheatish", "Wheatish"], ["medium", "Medium"], ["dusky", "Dusky"], ["dark", "Dark"]];
const MULTI = ["gender", "language", "category", "appearance"];

export default function Directory() {
  const sp = useSearchParams();
  const router = useRouter();
  const catalog = useCatalog();
  const { me } = useSession();
  const [data, setData] = useState<Result | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [q, setQ] = useState(sp.get("q") || "");
  const qs = sp.toString();
  const isClient = me?.role === "client";

  useEffect(() => {
    let live = true;
    setLoading(true);
    api<Result>(`/talent?${qs}`)
      .then((d) => live && (setData(d), setErr(null)))
      .catch((e) => live && setErr(e))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [qs]);

  const get = (k: string) => sp.get(k) || "";
  const getAll = (k: string) => sp.getAll(k);
  function update(changes: Record<string, string | string[] | null>) {
    const n = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) {
      n.delete(k);
      if (Array.isArray(v)) v.forEach((x) => n.append(k, x));
      else if (v) n.set(k, v);
    }
    if (!("page" in changes)) n.delete("page");
    router.replace(`/talent?${n.toString()}`, { scroll: false });
  }

  const preview = data?.preview ?? false;
  const cities = useMemo(() => catalog?.cities.filter((c) => !get("work_state") || c.parent_id === catalog.states.find((s) => s.slug === get("work_state"))?.id) || [], [catalog, sp]); // eslint-disable-line react-hooks/exhaustive-deps
  const areas = useMemo(() => {
    const city = catalog?.cities.find((c) => c.slug === get("work_city"));
    return city ? catalog!.areas.filter((a) => a.parent_id === city.id) : [];
  }, [catalog, sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = (k: string, v: string) => {
    if (k === "language") return catalog?.languages.find((l) => l.code === v)?.name || v;
    if (k === "category") return catalog?.categories.find((c) => c.slug === v)?.name || v;
    if (k === "work_state") return catalog?.states.find((s) => s.slug === v)?.name || v;
    if (k === "work_city") return `Works in ${catalog?.cities.find((c) => c.slug === v)?.name || v}`;
    if (k === "work_area") return catalog?.areas.find((c) => c.slug === v)?.name || v;
    if (k === "min_followers") return `${FOLLOWERS.find((f) => f[0] === v)?.[1] || v} followers`;
    if (k === "gender") return GENDERS.find((g) => g[0] === v)?.[1] || v;
    if (k === "age_min") return `Age ≥ ${v}`;
    if (k === "age_max") return `Age ≤ ${v}`;
    if (k === "height_min") return `Height ≥ ${v} cm`;
    if (k === "height_max") return `Height ≤ ${v} cm`;
    if (k === "featured") return "Featured only";
    if (k === "verified") return "Verified only";
    if (k === "available") return "Available now";
    if (k === "experience") return v === "fresher" ? "Freshers" : "Experienced";
    if (k === "budget_max") return `Budget ≤ ₹${Number(v).toLocaleString("en-IN")}`;
    if (k === "language_match") return v === "all" ? "Must speak all languages" : "";
    if (k === "q") return `“${v}”`;
    if (k === "appearance") return APPEARANCE.find((a) => a[0] === v)?.[1] || v;
    return v;
  };
  const chips: [string, string][] = [];
  sp.forEach((v, k) => {
    if (k !== "page" && k !== "sort" && label(k, v)) chips.push([k, v]);
  });

  const filters = (
    <div className="space-y-6">
      <FilterGroup title="Works in">
        <div className="space-y-2">
          <Select aria-label="State" value={get("work_state")} onChange={(e) => update({ work_state: e.target.value, work_city: null, work_area: null })}>
            <option value="">Any state</option>
            {catalog?.states.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </Select>
          <Select aria-label="City" value={get("work_city")} onChange={(e) => update({ work_city: e.target.value, work_area: null })}>
            <option value="">Any city</option>
            {cities.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </Select>
          {!preview && areas.length > 0 && (
            <Select aria-label="Area" value={get("work_area")} onChange={(e) => update({ work_area: e.target.value })}>
              <option value="">Any area</option>
              {areas.map((a) => <option key={a.id} value={a.slug}>{a.name}</option>)}
            </Select>
          )}
          <p className="text-[12.5px] text-muted">Includes models based there and those willing to travel there.</p>
        </div>
      </FilterGroup>
      <FilterGroup title="Category">
        <Chips label="Category" options={(catalog?.categories || []).map((c) => ({ value: c.slug, label: c.name }))} value={getAll("category")} onChange={(v) => update({ category: v })} />
      </FilterGroup>
      <FilterGroup title="Gender">
        <Chips label="Gender" options={GENDERS.map(([v, l]) => ({ value: v, label: l }))} value={getAll("gender")} onChange={(v) => update({ gender: v })} />
      </FilterGroup>
      {!preview && (
        <>
          <FilterGroup title="Age">
            <div className="flex items-center gap-2">
              <Input type="number" min={18} max={80} placeholder="Min" aria-label="Minimum age" defaultValue={get("age_min")} onBlur={(e) => update({ age_min: e.target.value })} />
              <span className="text-muted">to</span>
              <Input type="number" min={18} max={80} placeholder="Max" aria-label="Maximum age" defaultValue={get("age_max")} onBlur={(e) => update({ age_max: e.target.value })} />
            </div>
          </FilterGroup>
          <FilterGroup title="Languages">
            <Chips label="Languages" options={(catalog?.languages || []).slice(0, 14).map((l) => ({ value: l.code, label: l.name }))} value={getAll("language")} onChange={(v) => update({ language: v })} />
            {getAll("language").length > 1 && (
              <label className="mt-3 flex items-center gap-2 text-[13.5px]">
                <input type="checkbox" className="accent-studio" checked={get("language_match") === "all"} onChange={(e) => update({ language_match: e.target.checked ? "all" : null })} />
                Must speak all selected languages
              </label>
            )}
          </FilterGroup>
          <FilterGroup title="Minimum Instagram followers">
            <div className="flex flex-wrap gap-2">
              {FOLLOWERS.map(([v, l]) => (
                <button key={v} type="button" aria-pressed={get("min_followers") === v} onClick={() => update({ min_followers: v })} className={`rounded-full border px-3 py-1.5 text-[13px] font-medium ${get("min_followers") === v ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40"}`}>{l}</button>
              ))}
            </div>
          </FilterGroup>
          <FilterGroup title="Experience">
            <Select aria-label="Experience" value={get("experience")} onChange={(e) => update({ experience: e.target.value })}>
              <option value="">Any</option>
              <option value="fresher">Fresher</option>
              <option value="experienced">Experienced</option>
            </Select>
          </FilterGroup>
          <FilterGroup title="Height (cm)">
            <div className="flex items-center gap-2">
              <Input type="number" placeholder="Min" aria-label="Minimum height" defaultValue={get("height_min")} onBlur={(e) => update({ height_min: e.target.value })} />
              <span className="text-muted">to</span>
              <Input type="number" placeholder="Max" aria-label="Maximum height" defaultValue={get("height_max")} onBlur={(e) => update({ height_max: e.target.value })} />
            </div>
          </FilterGroup>
          {data?.pricing_filter && (
            <FilterGroup title="Budget per session (₹)">
              <Input type="number" min={0} placeholder="Maximum" aria-label="Maximum budget" defaultValue={get("budget_max")} onBlur={(e) => update({ budget_max: e.target.value })} />
            </FilterGroup>
          )}
          {data?.appearance_filter && (
            <FilterGroup title="Appearance (self-described)">
              <Chips label="Appearance" options={APPEARANCE.map(([v, l]) => ({ value: v, label: l }))} value={getAll("appearance")} onChange={(v) => update({ appearance: v })} />
              <p className="mt-2 text-[12.5px] text-muted">Optional and consent-based. Use only for genuine creative casting requirements.</p>
            </FilterGroup>
          )}
        </>
      )}
      <FilterGroup title="Profile">
        <div className="space-y-2.5 text-[14px]">
          {[["featured", "Featured only"], ["verified", "Verified only"], ...(!preview ? [["available", "Available now"]] : [])].map(([k, l]) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" className="accent-studio" checked={get(k) === "1"} onChange={(e) => update({ [k]: e.target.checked ? "1" : null })} />
              {l}
            </label>
          ))}
        </div>
      </FilterGroup>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[38px] sm:text-[48px]">Find models</h1>
          <p className="mt-2 text-muted">Every profile is reviewed by our team. Enquiries and bookings go through the agency.</p>
        </div>
        <form className="flex w-full max-w-sm gap-2" onSubmit={(e) => { e.preventDefault(); update({ q }); }} role="search">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by model ID or name" aria-label="Search by model ID or name" />
          <Button type="submit" variant="dark">Search</Button>
        </form>
      </div>

      {preview && (
        <div className="mt-6">
          <Alert>
            You're seeing a preview. <Link href="/register/brand" className="font-semibold underline">Create a brand account</Link> or <Link href="/login?next=/talent" className="font-semibold underline">sign in</Link> to see ages, languages, follower counts and full profiles.
          </Alert>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[270px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">{filters}</aside>
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[15px]" aria-live="polite">{loading ? "Searching…" : data ? `${data.count.toLocaleString("en-IN")} ${data.count === 1 ? "model" : "models"}` : ""}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setDrawer(true)}>Filters{chips.length ? ` (${chips.length})` : ""}</Button>
              <Select aria-label="Sort" className="!w-auto !py-2 text-sm" value={get("sort") || "featured"} onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })}>
                {SORTS.filter(([v]) => !preview || !v.startsWith("followers")).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                {data?.pricing_filter && <><option value="budget_asc">Rate: low to high</option><option value="budget_desc">Rate: high to low</option></>}
              </Select>
            </div>
          </div>
          {chips.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {chips.map(([k, v]) => (
                <button key={k + v} onClick={() => update({ [k]: MULTI.includes(k) ? getAll(k).filter((x) => x !== v) : null })} className="inline-flex items-center gap-1.5 rounded-full bg-blush px-3 py-1 text-[13px] font-medium text-studio-dark hover:bg-blush-deep" aria-label={`Remove filter ${label(k, v)}`}>
                  {label(k, v)} <span aria-hidden>×</span>
                </button>
              ))}
              <button onClick={() => router.replace("/talent")} className="text-[13px] font-semibold underline">Clear all</button>
            </div>
          )}
          {err ? (
            err.status === 401 ? (
              <Empty title="Sign in to browse talent" action={<div className="flex justify-center gap-2"><LinkButton href="/login?next=/talent">Sign in</LinkButton><LinkButton href="/register/brand" variant="outline">Create a brand account</LinkButton></div>}>
                The directory is available to registered brand accounts.
              </Empty>
            ) : <Alert tone="error">{err.message}</Alert>
          ) : loading && !data ? (
            <Spinner label="Loading models" />
          ) : data && data.results.length === 0 ? (
            <Empty title="No models match these filters" action={<Button variant="outline" onClick={() => router.replace("/talent")}>Clear filters</Button>}>
              Try a nearby city, fewer languages or a lower follower threshold. You can also <Link href="/brand/enquiry/new" className="font-semibold underline">send a general brief</Link> and we'll suggest talent.
            </Empty>
          ) : (
            <div className={`grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 ${loading ? "opacity-60" : ""}`}>
              {data?.results.map((m) => <ModelCard key={m.public_id} m={m} action={isClient ? <ShortlistButton publicId={m.public_id} compact /> : undefined} />)}
            </div>
          )}
          {data && data.pages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Pagination">
              <Button variant="outline" size="sm" disabled={data.page <= 1} onClick={() => update({ page: String(data.page - 1) })}>Previous</Button>
              <span className="text-sm text-muted">Page {data.page} of {data.pages}</span>
              <Button variant="outline" size="sm" disabled={data.page >= data.pages} onClick={() => update({ page: String(data.page + 1) })}>Next</Button>
            </nav>
          )}
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-white">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-display text-xl font-bold">Filters</p>
              <button onClick={() => setDrawer(false)} className="rounded-full px-3 py-1 text-sm font-semibold hover:bg-cloud">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{filters}</div>
            <div className="flex gap-2 border-t border-line p-4">
              <Button variant="outline" className="flex-1" onClick={() => router.replace("/talent")}>Clear all</Button>
              <Button className="flex-1" onClick={() => setDrawer(false)}>Show {data?.count ?? ""} results</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-[14px] font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}
