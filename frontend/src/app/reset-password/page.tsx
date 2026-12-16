"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Alert, Button, ErrorList, Field, Input, LinkButton } from "@/components/ui";

function Reset() {
  const sp = useSearchParams();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<any>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-5 pt-14">
      <h1 className="text-[40px]">Choose a new password</h1>
      {done ? (
        <div className="mt-6 space-y-4"><Alert tone="success">Password updated.</Alert><LinkButton href="/login">Sign in</LinkButton></div>
      ) : (
        <form className="mt-8 space-y-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(null); try { await api("/auth/password-reset/confirm", { body: { uid: sp.get("uid"), token: sp.get("token"), password: pw } }); setDone(true); } catch (x) { setErr(x); } finally { setBusy(false); } }}>
          <ErrorList error={err} />
          <Field label="New password" id="pw" required><Input id="pw" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Button type="submit" size="lg" busy={busy} className="w-full">Save new password</Button>
        </form>
      )}
    </div>
  );
}
export default function Page() {
  return <Suspense><Reset /></Suspense>;
}
