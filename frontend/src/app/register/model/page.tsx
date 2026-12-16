import Link from "next/link";
import RegisterForm from "../RegisterForm";
export const metadata = { title: "Register as a model" };
export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-14">
      <h1 className="text-[40px]">Register as a model</h1>
      <p className="mt-2 text-muted">Free to join. Your contact details stay private and brands book you through the agency. Already have an account? <Link href="/login" className="font-semibold text-ink underline">Sign in</Link></p>
      <RegisterForm role="model" />
    </div>
  );
}
