import Link from "next/link";
import RegisterForm from "../RegisterForm";
export const metadata = { title: "Create a brand account" };
export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-14">
      <h1 className="text-[40px]">Create a brand account</h1>
      <p className="mt-2 text-muted">See full model profiles, build shortlists and send campaign enquiries. Already registered? <Link href="/login" className="font-semibold text-ink underline">Sign in</Link></p>
      <RegisterForm role="client" />
    </div>
  );
}
