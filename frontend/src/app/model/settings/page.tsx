"use client";
import AccountSettings from "@/components/AccountSettings";
import { api } from "@/lib/api";
import { useApi } from "@/lib/session";
import { MyProfile } from "@/lib/model";
import { Alert, Button, Card } from "@/components/ui";
import { useState } from "react";

export default function Settings() {
  const { data: p, setData } = useApi<MyProfile>("/model/me");
  const [err, setErr] = useState("");
  async function vis(action: "hide" | "show") {
    setErr("");
    try { setData(await api<MyProfile>("/model/me/visibility", { body: { action } })); } catch (e: any) { setErr(e.message); }
  }
  return (
    <div>
      <h1 className="text-[36px]">Account settings</h1>
      {p && (p.status === "approved" || p.status === "hidden") && (
        <Card className="mt-6">
          <h2 className="text-xl">Profile visibility</h2>
          <p className="mt-2 text-[15px] text-muted">{p.status === "approved" ? "Your profile is live. Unpublish it to hide it from brands right away." : "Your profile is hidden from brands."}</p>
          {err && <div className="mt-3"><Alert tone="error">{err}</Alert></div>}
          <div className="mt-4">{p.status === "approved" ? <Button variant="outline" onClick={() => vis("hide")}>Unpublish my profile</Button> : <Button onClick={() => vis("show")}>Publish my profile again</Button>}</div>
        </Card>
      )}
      <AccountSettings deletionCopy="Your profile is hidden immediately and the agency will process deletion of your account and photos." />
    </div>
  );
}
