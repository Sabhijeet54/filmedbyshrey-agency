"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useApi, useCatalog, useSession } from "@/lib/session";
import type { TalentCard } from "@/components/ModelCard";
import { LocationSelect } from "@/components/LocationSelect";
import { Alert, Button, Card, Checkbox, Chips, ErrorList, Field, Input, Select, Textarea } from "@/components/ui";

const TYPES = [["print", "Print / catalogue"], ["ecommerce", "E-commerce"], ["tvc", "TV / digital commercial"], ["fashion", "Fashion shoot"], ["runway", "Runway / show"], ["event", "Event"], ["ugc", "UGC / social content"], ["influencer", "Influencer campaign"], ["film", "Film / web series"], ["other", "Other"]];

function NewEnquiry() {
  const sp = useSearchParams();
  const router = useRouter();
  const catalog = useCatalog();
  const { site } = useSession();
  const { data: shortlist } = useApi<(TalentCard & { available: boolean })[]>("/client/shortlist");
  const [models, setModels] = useState<string[]>([]);
  const [f, setF] = useState<any>({
    title: "", project_type: "", brief: "", date_from: "", date_to: "", dates_tbd: false, duration: "", working_hours: "", duration_tbd: false,
    state: null, city: null, area: null, venue: "", number_of_models: 1, gender_requirement: "", age_min: "", age_max: "", language_ids: [], category_ids: [],
    min_followers: "", other_requirements: "", budget_type: "quote", budget: "", usage_channels: "", paid_usage: false, usage_territory: "", usage_duration: "",
    exclusivity: "", logistics_travel: "", logistics_accommodation: "", logistics_makeup: "", logistics_costumes: "", logistics_overtime: "", notes: "", consent: false,
  });
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState<ApiError | null>(null);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<any>(null);

  useEffect(() => {
    const m = sp.get("models");
    if (m) setModels(m.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean));
  }, [sp]);
  useEffect(() => {
    if (models.length > f.number_of_models) setF((v: any) => ({ ...v, number_of_models: models.length }));
  }, [models]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: string) => (e: any) => setF({ ...f, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e });
  const fe = (k: string) => err?.field(k);
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: React.FormEvent, confirmWithout = false) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const n = (v: any) => (v === "" || v == null ? null : Number(v));
    const body = { ...f, model_ids: models, age_min: n(f.age_min), age_max: n(f.age_max), min_followers: n(f.min_followers), budget: n(f.budget), number_of_models: Number(f.number_of_models),
      date_from: f.dates_tbd ? null : f.date_from || null, date_to: f.dates_tbd ? null : f.date_to || null, confirm_without_unavailable: confirmWithout };
    try {
      let res;
      if (files.length) {
        const fd = new FormData();
        for (const [k, v] of Object.entries(body)) {
          if (v === null || v === "") continue;
          if (Array.isArray(v)) v.forEach((x) => fd.append(k, String(x)));
          else fd.append(k, String(v));
        }
        files.slice(0, 8).forEach((x) => fd.append("references", x));
        res = await api("/client/enquiries", { form: fd });
      } else res = await api("/client/enquiries", { body });
      setDone(res);
      window.scrollTo({ top: 0 });
    } catch (x: any) {
      if (x.status === 409) setUnavailable(x.data.unavailable || []);
      setErr(x);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className="max-w-2xl">
        <h1 className="text-[36px]">Enquiry sent</h1>
        <div className="mt-5"><Alert tone="success"><strong>Reference {done.reference}.</strong> {done.ack}</Alert></div>
        {done.unavailable?.length > 0 && <p className="mt-3 text-sm text-muted">Not included (no longer available): {done.unavailable.join(", ")}.</p>}
        <div className="mt-6 flex gap-3"><Button onClick={() => router.push(`/brand/enquiries/${done.reference}`)}>View enquiry</Button><Button variant="outline" onClick={() => router.push("/talent")}>Keep browsing</Button></div>
      </div>
    );

  const avail = shortlist?.filter((s) => s.available) || [];
  return (
    <form onSubmit={(e) => submit(e)} className="max-w-3xl" noValidate>
      <h1 className="text-[36px]">New campaign enquiry</h1>
      <p className="mt-2 text-muted">Tell us about the job. Our casting team reviews every enquiry and contacts you privately — {site?.agency_name || "the agency"} manages availability, quotes, payments and contracts.</p>

      {err && (
        <div className="mt-5 space-y-3">
          {unavailable.length > 0 ? (
            <Alert tone="warn">
              {unavailable.join(", ")} {unavailable.length > 1 ? "are" : "is"} no longer available.{" "}
              <button type="button" className="font-semibold underline" onClick={() => { setModels(models.filter((m) => !unavailable.includes(m))); setUnavailable([]); setErr(null); }}>Remove and continue</button>{" "}or{" "}
              <Link href="/talent" className="font-semibold underline">choose alternatives</Link>.
            </Alert>
          ) : <ErrorList error={err} />}
        </div>
      )}

      <Card className="mt-6">
        <h2 className="text-xl">Models</h2>
        <p className="mt-1 text-[14px] text-muted">Optional. Leave empty to send a general brief and we'll recommend talent.</p>
        {models.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">{models.map((m) => (
            <span key={m} className="inline-flex items-center gap-1.5 rounded-full bg-blush px-3 py-1 text-[13.5px] font-medium text-studio-dark">{m}<button type="button" aria-label={`Remove ${m}`} onClick={() => setModels(models.filter((x) => x !== m))}>×</button></span>
          ))}</div>
        )}
        {avail.filter((s) => !models.includes(s.public_id)).length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold">Add from your shortlist</p>
            <div className="mt-2 flex flex-wrap gap-2">{avail.filter((s) => !models.includes(s.public_id)).map((s) => (
              <button type="button" key={s.public_id} onClick={() => setModels([...models, s.public_id])} className="rounded-full border border-line px-3 py-1 text-[13.5px] hover:border-ink">+ {s.display_name} ({s.public_id})</button>
            ))}</div>
          </div>
        )}
      </Card>

      <Card className="mt-5">
        <h2 className="text-xl">The job</h2>
        <div className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
            <Field label="Campaign title" id="t" required error={fe("title")}><Input id="t" maxLength={160} value={f.title} onChange={set("title")} placeholder="e.g. Festive saree catalogue" /></Field>
            <Field label="Project type" id="pt" required error={fe("project_type")}>
              <Select id="pt" value={f.project_type} onChange={set("project_type")}><option value="">Choose</option>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
            </Field>
          </div>
          <Field label="Brief / role description" id="b" required error={fe("brief")} hint="What's the shoot, the look and the role?"><Textarea id="b" rows={5} maxLength={5000} value={f.brief} onChange={set("brief")} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Shoot date" id="df" required={!f.dates_tbd} error={fe("date_from")}><Input id="df" type="date" min={today} disabled={f.dates_tbd} value={f.date_from} onChange={set("date_from")} /></Field>
            <Field label="End date (if more than one day)" id="dt" error={fe("date_to")}><Input id="dt" type="date" min={f.date_from || today} disabled={f.dates_tbd} value={f.date_to} onChange={set("date_to")} /></Field>
          </div>
          <Checkbox checked={f.dates_tbd} onChange={set("dates_tbd")} label="Dates to be decided" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Duration" id="du" required={!f.duration_tbd} error={fe("duration")}><Input id="du" disabled={f.duration_tbd} placeholder="e.g. 1 day" value={f.duration} onChange={set("duration")} /></Field>
            <Field label="Working hours" id="wh"><Input id="wh" disabled={f.duration_tbd} placeholder="e.g. 9 am – 6 pm" value={f.working_hours} onChange={set("working_hours")} /></Field>
          </div>
          <Checkbox checked={f.duration_tbd} onChange={set("duration_tbd")} label="Duration to be decided" />
          <Field label="Shoot location" id="ls" required error={fe("state") || fe("city") || fe("area")}>
            <LocationSelect catalog={catalog} value={{ state: f.state, city: f.city, area: f.area }} onChange={(v) => setF({ ...f, ...v })} ids={{ state: "ls" }} />
          </Field>
          <Field label="Venue (optional)" id="vn" hint="Only our staff see this."><Input id="vn" maxLength={200} value={f.venue} onChange={set("venue")} /></Field>
          <Field label="Number of models" id="nm" required error={fe("number_of_models")}><Input id="nm" type="number" min={1} max={500} className="!w-32" value={f.number_of_models} onChange={set("number_of_models")} /></Field>
        </div>
      </Card>

      <Card className="mt-5">
        <h2 className="text-xl">Casting requirements <span className="text-base font-normal text-muted">(optional)</span></h2>
        <div className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Gender" id="g"><Input id="g" maxLength={60} placeholder="e.g. Female" value={f.gender_requirement} onChange={set("gender_requirement")} /></Field>
            <Field label="Age from" id="a1" error={fe("age_min")}><Input id="a1" type="number" min={18} value={f.age_min} onChange={set("age_min")} /></Field>
            <Field label="Age to" id="a2" error={fe("age_max")}><Input id="a2" type="number" min={18} value={f.age_max} onChange={set("age_max")} /></Field>
          </div>
          <Field label="Languages" id="lg"><Chips label="Languages" options={(catalog?.languages || []).slice(0, 14).map((l) => ({ value: l.id, label: l.name }))} value={f.language_ids} onChange={set("language_ids")} /></Field>
          <Field label="Work category" id="wc"><Chips label="Categories" options={(catalog?.categories || []).map((c) => ({ value: c.id, label: c.name }))} value={f.category_ids} onChange={set("category_ids")} /></Field>
          <Field label="Minimum Instagram followers" id="mf">
            <Select id="mf" value={f.min_followers} onChange={set("min_followers")} className="!w-48">
              <option value="">Any</option><option value="10000">10K+</option><option value="20000">20K+</option><option value="50000">50K+</option><option value="100000">100K+</option><option value="500000">500K+</option><option value="1000000">1M+</option>
            </Select>
          </Field>
          <Field label="Other requirements" id="or"><Textarea id="or" rows={2} maxLength={2000} value={f.other_requirements} onChange={set("other_requirements")} /></Field>
        </div>
      </Card>

      <Card className="mt-5">
        <h2 className="text-xl">Budget and usage</h2>
        <div className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Budget" id="bt" required>
              <Select id="bt" value={f.budget_type} onChange={set("budget_type")}><option value="quote">Request a quotation</option><option value="total">Total budget</option><option value="per_model">Budget per model</option></Select>
            </Field>
            {f.budget_type !== "quote" && <Field label="Amount (₹)" id="ba" required error={fe("budget")}><Input id="ba" type="number" min={0} step={500} value={f.budget} onChange={set("budget")} /></Field>}
          </div>
          <Field label="Where will the content be used?" id="uc" hint="e.g. Instagram, website, print, TV"><Input id="uc" maxLength={300} value={f.usage_channels} onChange={set("usage_channels")} /></Field>
          <Checkbox checked={f.paid_usage} onChange={set("paid_usage")} label="Includes paid media / ads" />
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Territory" id="ut"><Input id="ut" placeholder="e.g. India" value={f.usage_territory} onChange={set("usage_territory")} /></Field>
            <Field label="Usage duration" id="ud"><Input id="ud" placeholder="e.g. 12 months" value={f.usage_duration} onChange={set("usage_duration")} /></Field>
            <Field label="Exclusivity" id="ex"><Input id="ex" placeholder="e.g. None" value={f.exclusivity} onChange={set("exclusivity")} /></Field>
          </div>
        </div>
      </Card>

      <Card className="mt-5">
        <h2 className="text-xl">Logistics <span className="text-base font-normal text-muted">(optional)</span></h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Travel" id="l1"><Input id="l1" value={f.logistics_travel} onChange={set("logistics_travel")} /></Field>
          <Field label="Accommodation" id="l2"><Input id="l2" value={f.logistics_accommodation} onChange={set("logistics_accommodation")} /></Field>
          <Field label="Makeup / hair" id="l3"><Input id="l3" value={f.logistics_makeup} onChange={set("logistics_makeup")} /></Field>
          <Field label="Costumes" id="l4"><Input id="l4" value={f.logistics_costumes} onChange={set("logistics_costumes")} /></Field>
          <Field label="Overtime" id="l5"><Input id="l5" value={f.logistics_overtime} onChange={set("logistics_overtime")} /></Field>
          <Field label="Mood board / references" id="mb" hint="JPEG, PNG, WebP or PDF, up to 8 files"><Input id="mb" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setFiles(Array.from(e.target.files || []))} /></Field>
        </div>
        <div className="mt-5"><Field label="Anything else?" id="n"><Textarea id="n" rows={3} maxLength={3000} value={f.notes} onChange={set("notes")} /></Field></div>
      </Card>

      <div className="mt-6 space-y-4">
        <Checkbox checked={f.consent} onChange={set("consent")} label="I understand that the agency manages this booking — including talent communication, quotation, payment and contract — and that model contact details are not shared." />
        {fe("consent") && <p className="text-[13px] text-studio">{fe("consent")}</p>}
        <Button type="submit" size="lg" busy={busy}>Send enquiry</Button>
      </div>
    </form>
  );
}

export default function Page() {
  return <Suspense><NewEnquiry /></Suspense>;
}
