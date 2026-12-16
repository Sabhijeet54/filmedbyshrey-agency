import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-24 text-center">
      <h1 className="text-[44px]">Page not found</h1>
      <p className="mt-3 text-muted">The page you're looking for doesn't exist or has moved.</p>
      <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-studio px-6 text-sm font-semibold text-white">Go to home page</Link>
    </div>
  );
}
