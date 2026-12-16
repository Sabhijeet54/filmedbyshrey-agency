"use client";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/lib/session";
import { Spinner, LinkButton, Empty } from "./ui";

export default function RoleGate({ role, children }: { role: "model" | "client" | "any"; children: React.ReactNode }) {
  const { me } = useSession();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (me && !me.authenticated) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [me, router, path]);
  if (!me || !me.authenticated) return <Spinner />;
  if (role !== "any" && me.role !== role) {
    return (
      <Empty title={role === "model" ? "This area is for models" : "This area is for brand accounts"} action={<LinkButton href="/" variant="outline">Go to home page</LinkButton>}>
        You're signed in as {me.email}. {role === "client" ? "Create a brand account to shortlist talent and send enquiries." : "Register as a model to manage a profile."}
      </Empty>
    );
  }
  return <>{children}</>;
}
