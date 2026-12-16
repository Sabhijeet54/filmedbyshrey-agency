"use client";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useApi, useCatalog, useSession } from "@/lib/session";
import { Alert, Button, Card, ErrorList, Field, Input, Select, Spinner, StatusPill } from "@/components/ui";

export default function Company() {
  const { data, loading } = useApi<any>("/client/organization");
  const catalog = useCatalog();
  const { refresh } = useSession();
  const [f, setF] = useState<any>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [ok, setOk] = useState(false);
  useEffect(() => { if (data && !f) setF(data); }, [data, f]);
  if (loading || !f) return <Spinner />;
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3"><h1 className="text-[36px]">Company profile</h1>{f.verified && <StatusPill tone="good">Verified by agency</StatusPill>}</div>
      <p className="mt-1 text-muted">Only our staff see these details. They're never shared with models automatically.</p>
      <form className="mt-6" onSubmit={async (e) => { e.preventDefault(); setErr(null); setOk(false); try { setF(await api("/client/organization", { method: "PATCH", body: { ...f, city: f.city || null } })); setOk(true); refresh(); } catch (x: any) { setErr(x); } }}>
        <Card>
          <div className="space-y-5">
            <ErrorList error={err} />
            {ok && <Alert tone="success">Saved.</Alert>}
            <Field label="Company / brand name" id="n" required><Input id="n" value={f.name} onChange={set("name")} /></Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Type" id="t"><Select id="t" value={f.org_type} onChange={set("org_type")}><option value="brand">Brand / company</option><option value="ad_agency">Advertising agency</option><option value="production">Production house</option><option value="casting">Casting team</option><option value="independent">Independent client</option></Select></Field>
              <Field label="Contact person" id="cp"><Input id="cp" value={f.contact_person} onChange={set("contact_person")} /></Field>
              <Field label="Email" id="em"><Input id="em" type="email" value={f.email} onChange={set("email")} /></Field>
              <Field label="Phone" id="ph" error={err?.field("phone")}><Input id="ph" value={f.phone} onChange={set("phone")} /></Field>
              <Field label="City" id="c"><Select id="c" value={f.city || ""} onChange={set("city")}><option value="">Choose</option>{catalog?.cities.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
              <Field label="Website" id="w" error={err?.field("website")}><Input id="w" type="url" value={f.website} onChange={set("website")} /></Field>
              <Field label="Industry" id="i"><Input id="i" value={f.industry} onChange={set("industry")} /></Field>
              <Field label="GST number (optional)" id="g"><Input id="g" value={f.gst_number} onChange={set("gst_number")} /></Field>
            </div>
            <Button type="submit">Save company profile</Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
