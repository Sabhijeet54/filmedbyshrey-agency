"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button, ErrorList, Field, Input } from "@/components/ui";

export function safeNext(n: string | null, fallback: string) {
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/staff") ? n : fallback;
}

export default function LoginForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const { refresh } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const me = await api("/auth/login", { body: { email, password } });
      await refresh();
      router.replace(safeNext(sp.get("next"), me.role === "model" ? "/model/dashboard" : "/talent"));
    } catch (e: any) {
      if (e?.data?.staff_portal) window.location.href = "/staff/";
      setErr(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 pt-14">
      <h1 className="text-[40px]">Sign in</h1>
      <p className="mt-2 text-muted">New here? <Link href="/register" className="font-semibold text-ink underline">Create an account</Link></p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <ErrorList error={err} />
        <Field label="Email or mobile number" id="em" required><Input id="em" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password" id="pw" required><Input id="pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Button type="submit" size="lg" busy={busy} className="w-full">Sign in</Button>
        <p className="text-center text-sm"><Link href="/forgot-password" className="underline">Forgot your password?</Link></p>
      </form>
    </div>
  );
}
