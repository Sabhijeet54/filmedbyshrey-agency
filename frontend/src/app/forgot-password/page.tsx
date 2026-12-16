"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Alert, Button, Field, Input } from "@/components/ui";

export default function Page() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-5 pt-14">
      <h1 className="text-[40px]">Reset your password</h1>
      {done ? (
        <div className="mt-6"><Alert tone="success">If an account exists for {email}, we've emailed a reset link.</Alert></div>
      ) : (
        <form className="mt-8 space-y-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await api("/auth/password-reset", { body: { email } }); } finally { setBusy(false); setDone(true); } }}>
          <Field label="Email" id="em" required><Input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Button type="submit" size="lg" busy={busy} className="w-full">Email me a reset link</Button>
        </form>
      )}
    </div>
  );
}
