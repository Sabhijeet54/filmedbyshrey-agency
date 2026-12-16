"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Alert, LinkButton, Spinner } from "@/components/ui";

function Verify() {
  const sp = useSearchParams();
  const [state, setState] = useState<"busy" | "ok" | "bad">("busy");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    api("/auth/verify-email", { body: { uid: sp.get("uid"), token: sp.get("token") } })
      .then(() => setState("ok"))
      .catch((e) => (setState("bad"), setMsg(e.message)));
  }, [sp]);
  return (
    <div className="mx-auto max-w-md px-5 pt-16">
      <h1 className="text-[36px]">Email verification</h1>
      <div className="mt-6">
        {state === "busy" ? <Spinner label="Verifying" /> : state === "ok" ? <Alert tone="success">Your email is verified.</Alert> : <Alert tone="error">{msg} Sign in and request a new link from account settings.</Alert>}
      </div>
      <div className="mt-6"><LinkButton href="/" variant="outline">Go to home page</LinkButton></div>
    </div>
  );
}
export default function Page() {
  return <Suspense><Verify /></Suspense>;
}
