"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useCatalog, useSession } from "@/lib/session";
import { Button, Checkbox, ErrorList, Field, Input, Select } from "@/components/ui";

export default function RegisterForm({ role }: { role: "model" | "client" }) {
  const router = useRouter();
  const { refresh, site } = useSession();
  const catalog = useCatalog();
  const [f, setF] = useState({ email: "", phone: "", password: "", display_name: "", organization_name: "", org_type: "brand", contact_person: "", city: "", website: "", industry: "" });
  const [consent, setConsent] = useState(false);
  const [adult, setAdult] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const fe = (k: string) => err?.field(k);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api("/auth/register", { body: { ...f, city: f.city ? +f.city : null, role, consent, confirm_adult: adult } });
      await refresh();
      router.replace(role === "model" ? "/model/profile?welcome=1" : "/talent");
    } catch (e: any) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
      {err && !Object.keys(err.data || {}).some((k) => ["email", "phone", "password", "organization_name", "contact_person"].includes(k)) && <ErrorList error={err} />}
      {role === "client" && (
        <>
          <Field label="Company / brand name" id="org" required error={fe("organization_name")}><Input id="org" required value={f.organization_name} onChange={set("organization_name")} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Type" id="ot">
              <Select id="ot" value={f.org_type} onChange={set("org_type")}>
                <option value="brand">Brand / company</option>
                <option value="ad_agency">Advertising agency</option>
                <option value="production">Production house</option>
                <option value="casting">Casting team</option>
                <option value="independent">Independent client</option>
              </Select>
            </Field>
            <Field label="Contact person" id="cp" required error={fe("contact_person")}><Input id="cp" required value={f.contact_person} onChange={set("contact_person")} /></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="City" id="city">
              <Select id="city" value={f.city} onChange={set("city")}>
                <option value="">Choose a city</option>
                {catalog?.cities.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Website (optional)" id="web" error={fe("website")}><Input id="web" type="url" placeholder="https://" value={f.website} onChange={set("website")} /></Field>
          </div>
        </>
      )}
      {role === "model" && (
        <Field label="Display name" id="dn" hint="A first name or alias shown to brands. Don't use your full legal name or social handle." error={fe("display_name")}>
          <Input id="dn" maxLength={40} value={f.display_name} onChange={set("display_name")} />
        </Field>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" id="em" required error={fe("email")}><Input id="em" type="email" autoComplete="email" required value={f.email} onChange={set("email")} /></Field>
        <Field label="Mobile number" id="ph" required error={fe("phone")} hint="Private — only the agency sees this."><Input id="ph" type="tel" autoComplete="tel" required value={f.phone} onChange={set("phone")} placeholder="98765 43210" /></Field>
      </div>
      <Field label="Password" id="pw" required error={fe("password")} hint="At least 8 characters; avoid common passwords."><Input id="pw" type="password" autoComplete="new-password" required value={f.password} onChange={set("password")} /></Field>
      <div className="space-y-3">
        {role === "model" && <Checkbox checked={adult} onChange={setAdult} label={`I confirm I am ${site?.min_model_age || 18} or older.`} />}
        {fe("confirm_adult") && <p className="text-[13px] text-studio">{fe("confirm_adult")}</p>}
        <Checkbox checked={consent} onChange={setConsent} label={<>I agree to the <Link href="/terms" className="underline" target="_blank">terms</Link> and <Link href="/privacy" className="underline" target="_blank">privacy policy</Link>{role === "model" ? ", and consent to the agency processing my details and showing my approved profile and photos to authorised viewers." : ", including that all bookings are managed by the agency."}</>} />
        {fe("consent") && <p className="text-[13px] text-studio">{fe("consent")}</p>}
      </div>
      <Button type="submit" size="lg" busy={busy} className="w-full">Create account</Button>
    </form>
  );
}
