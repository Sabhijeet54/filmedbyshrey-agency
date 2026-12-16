import Link from "next/link";
export const metadata = { title: "Create an account" };
export default function Register() {
  return (
    <div className="mx-auto max-w-[980px] px-5 pt-14">
      <h1 className="text-[42px] sm:text-[52px]">Create an account</h1>
      <p className="mt-2 text-muted">Already registered? <Link href="/login" className="font-semibold text-ink underline">Sign in</Link></p>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Link href="/register/brand" className="group rounded-[var(--radius-card)] border border-line p-8 transition hover:border-ink">
          <p className="text-[14px] font-semibold text-studio">For brands, agencies &amp; production houses</p>
          <h2 className="mt-3 text-[28px]">I want to book talent</h2>
          <p className="mt-2 text-muted">Browse full profiles, shortlist models and send campaign enquiries. Our team manages every booking.</p>
          <span className="mt-6 inline-flex h-11 items-center rounded-full bg-studio px-6 text-sm font-semibold text-white">Register as a brand</span>
        </Link>
        <Link href="/register/model" className="group rounded-[var(--radius-card)] bg-blush p-8 transition hover:bg-blush-deep">
          <p className="text-[14px] font-semibold text-studio">For models (18+)</p>
          <h2 className="mt-3 text-[28px]">I want to model</h2>
          <p className="mt-2 text-ink/75">Create a free profile, upload your photos and set your rate privately. We review every profile before it goes live.</p>
          <span className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white">Register as a model</span>
        </Link>
      </div>
    </div>
  );
}
