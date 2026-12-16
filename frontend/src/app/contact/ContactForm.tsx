"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Alert, Button, ErrorList, Field, Input, Select, Textarea } from "@/components/ui";

export default function ContactForm() {
  const sp = useSearchParams();
  const { site } = useSession();
  const isReport = sp.get("topic") === "report";
  const [f, setF] = useState({ name: "", email: "", phone: "", topic: "other", message: "", model_public_id: sp.get("model") || "", reason: "other" });
  const [err, setErr] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      if (isReport) await api("/reports", { body: { model_public_id: f.model_public_id, reason: f.reason, details: f.message, reporter_email: f.email } });
      else await api("/contact", { body: { name: f.name, email: f.email, phone: f.phone, topic: f.topic, message: f.message } });
      setDone(true);
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-[1100px] gap-12 px-5 pt-12 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <h1 className="text-[42px] sm:text-[52px]">{isReport ? "Report a profile or photo" : "Talk to the agency"}</h1>
        <p className="mt-4 text-[17px] text-muted">{isReport ? "Tell us what's wrong. Reports go straight to our staff and we act on takedown requests promptly." : "Questions about casting, registering as a model or a portfolio shoot? Send a message and our team will reply."}</p>
        {!isReport && (site?.support_email || site?.support_phone) && (
          <dl className="mt-8 space-y-3 text-[15px]">
            {site?.support_email && <div><dt className="text-muted">Email</dt><dd><a className="font-semibold underline" href={`mailto:${site.support_email}`}>{site.support_email}</a></dd></div>}
            {site?.support_phone && <div><dt className="text-muted">Phone</dt><dd><a className="font-semibold" href={`tel:${site.support_phone}`}>{site.support_phone}</a></dd></div>}
            {site?.office_city && <div><dt className="text-muted">Office</dt><dd>{site.office_city}</dd></div>}
          </dl>
        )}
      </div>
      {done ? (
        <Alert tone="success">Thanks — your {isReport ? "report" : "message"} has reached our team.</Alert>
      ) : (
        <form onSubmit={submit} className="space-y-5 rounded-[var(--radius-card)] border border-line p-7">
          <ErrorList error={err} />
          {isReport ? (
            <>
              <Field label="Model ID" id="mid" hint="Shown on the profile, e.g. MD-1024"><Input id="mid" value={f.model_public_id} onChange={set("model_public_id")} /></Field>
              <Field label="Reason" id="reason" required>
                <Select id="reason" value={f.reason} onChange={set("reason")}>
                  <option value="impersonation">Impersonation / this is me without my consent</option>
                  <option value="consent">Photo published without consent</option>
                  <option value="contact_info">Contains contact details</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
              <Field label="Your email (optional)" id="em" hint="So we can follow up"><Input id="em" type="email" value={f.email} onChange={set("email")} /></Field>
            </>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" id="nm" required><Input id="nm" required value={f.name} onChange={set("name")} /></Field>
                <Field label="Email" id="em" required><Input id="em" type="email" required value={f.email} onChange={set("email")} /></Field>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Phone (optional)" id="ph"><Input id="ph" type="tel" value={f.phone} onChange={set("phone")} /></Field>
                <Field label="I'm writing about" id="tp">
                  <Select id="tp" value={f.topic} onChange={set("topic")}>
                    <option value="brand">Casting / I'm a brand</option>
                    <option value="model">I'm a model</option>
                    <option value="portfolio">A portfolio shoot</option>
                    <option value="other">Something else</option>
                  </Select>
                </Field>
              </div>
            </>
          )}
          <Field label={isReport ? "Details" : "Message"} id="msg" required><Textarea id="msg" required={!isReport} rows={6} value={f.message} onChange={set("message")} /></Field>
          <Button type="submit" busy={busy} size="lg">{isReport ? "Send report" : "Send message"}</Button>
        </form>
      )}
    </div>
  );
}
