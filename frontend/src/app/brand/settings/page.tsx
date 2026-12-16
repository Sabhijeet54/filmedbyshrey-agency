"use client";
import AccountSettings from "@/components/AccountSettings";

export default function Settings() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-[36px]">Account settings</h1>
      <AccountSettings deletionCopy="The agency will close your account. Records needed for completed bookings, payments and contracts are kept as required." />
    </div>
  );
}
