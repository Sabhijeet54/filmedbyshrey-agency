import Link from "next/link";
import { serverGet } from "@/lib/api";
import type { Site } from "@/lib/session";
import ModelCard, { TalentCard } from "@/components/ModelCard";
import BackdropRolls from "@/components/home/BackdropRolls";
import { PackageGrid, Package } from "@/components/Packages";

export const revalidate = 60;

const TRUST = [
  ["Contact details stay private", "Brands never see a model's phone, email or social handles."],
  ["One team runs every booking", "Enquiries, negotiation, payments and contracts go through the agency."],
  ["Profiles reviewed before going live", "Each profile and photo is checked by our staff."],
  ["Search by real reach", "Filter by work city, language, category and Instagram followers."],
];

const STEPS = [
  ["Shortlist", "Browse approved profiles and save the models that fit your brief."],
  ["Send one enquiry", "Share dates, location, usage and budget for one or many models."],
  ["We check and negotiate", "Our casting team confirms availability and consent, then agrees terms."],
  ["Accept the quotation", "Review line items in your account and accept when you're ready."],
  ["Shoot day, handled", "We manage the advance, contract and coordination through to completion."],
];

export default async function Home() {
  const [site, featured, pkgs] = await Promise.all([
    serverGet<Site>("/site"),
    serverGet<{ results: TalentCard[] }>("/talent/featured"),
    serverGet<{ results: Package[]; featured_policy_text: string }>("/packages"),
  ]);
  const models = featured?.results || [];
  return (
    <>
      <section className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-16 pt-12 md:grid-cols-[1.1fr_1fr] md:pt-16">
        <div>
          <p className="text-[14px] font-semibold text-studio">Managed modeling &amp; casting across India</p>
          <h1 className="mt-4 text-[44px] leading-[1.02] sm:text-[64px]">Find the right face for your brief. We handle the booking.</h1>
          <p className="mt-6 max-w-xl text-[18px] text-muted">
            Browse agency-reviewed models by city, language, category and reach. Send one enquiry and our team takes care of availability, quotes, payments and contracts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/talent" className="inline-flex h-12 items-center rounded-full bg-studio px-7 text-[15px] font-semibold text-white hover:bg-studio-dark">Find talent</Link>
            <Link href="/register/model" className="inline-flex h-12 items-center rounded-full border border-ink/20 px-7 text-[15px] font-semibold hover:border-ink">Register as a model</Link>
          </div>
        </div>
        <BackdropRolls image={site?.hero_image} alt={site?.hero_image_alt} />
      </section>

      <section className="border-y border-line bg-white">
        <ul className="mx-auto grid max-w-[1240px] gap-6 px-5 py-7 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map(([t, d]) => (
            <li key={t} className="flex gap-3">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-studio" aria-hidden />
              <div>
                <p className="text-[15px] font-semibold">{t}</p>
                <p className="text-[13.5px] text-muted">{d}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[34px] sm:text-[42px]">Featured models</h2>
            <p className="mt-2 max-w-xl text-muted">Models with an agency-approved professional portfolio shoot by {site?.photography_partner || "Filmed by Shrey"}.</p>
          </div>
          <Link href="/talent?featured=1" className="text-[15px] font-semibold underline decoration-studio decoration-2 underline-offset-4">See all featured</Link>
        </div>
        {models.length ? (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
            {models.map((m) => <ModelCard key={m.public_id} m={m} />)}
          </div>
        ) : (
          <div className="backdrop-sweep mt-8 grid items-center gap-6 rounded-[var(--radius-card)] p-8 md:grid-cols-[1fr_auto]">
            <div>
              <p className="font-display text-2xl font-bold tracking-[-0.03em]">Our first featured faces are being shot now.</p>
              <p className="mt-2 max-w-xl text-muted">Book a portfolio shoot to become eligible for a Featured profile and the gold star in search.</p>
            </div>
            <Link href="/packages" className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white">View shoot packages</Link>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pt-24">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="text-[34px] sm:text-[42px]">How booking works for brands</h2>
            <p className="mt-4 max-w-md text-muted">You never have to chase talent directly. Everything happens through your account and our casting team.</p>
            <Link href="/register/brand" className="mt-6 inline-flex h-11 items-center rounded-full bg-studio px-6 text-sm font-semibold text-white hover:bg-studio-dark">Create a brand account</Link>
          </div>
          <ol className="divide-y divide-line border-y border-line">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[48px_1fr] gap-4 py-5">
                <span className="font-display text-[28px] font-bold leading-none text-studio">{i + 1}</span>
                <div>
                  <p className="text-[17px] font-semibold">{t}</p>
                  <p className="text-[15px] text-muted">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {pkgs && pkgs.results.length > 0 && (
        <section className="mt-24 bg-forest text-white">
          <div className="mx-auto max-w-[1240px] px-5 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-[14px] font-semibold text-gold">For models · {site?.photography_partner || "Filmed by Shrey"}</p>
                <h2 className="mt-3 text-[34px] sm:text-[42px]">Professional portfolio shoots</h2>
                <p className="mt-3 text-white/75">{pkgs.featured_policy_text}</p>
              </div>
              <Link href="/packages" className="inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-forest">Compare packages</Link>
            </div>
            <div className="mt-10">
              <PackageGrid packages={pkgs.results} tone="dark" />
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-[1240px] gap-5 px-5 pt-24 md:grid-cols-2">
        <div className="rounded-[var(--radius-card)] bg-blush p-9">
          <h2 className="text-[30px]">Casting for a campaign?</h2>
          <p className="mt-3 max-w-md text-ink/75">Tell us the brief even if you haven't picked anyone. Our team will recommend models who fit.</p>
          <Link href="/brand/enquiry/new" className="mt-6 inline-flex h-11 items-center rounded-full bg-studio px-6 text-sm font-semibold text-white">Send an enquiry</Link>
        </div>
        <div className="rounded-[var(--radius-card)] bg-cloud p-9">
          <h2 className="text-[30px]">Want to model?</h2>
          <p className="mt-3 max-w-md text-ink/75">Create a free profile, upload your photos and set your rate privately. We review every profile before it goes live.</p>
          <Link href="/register/model" className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white">Register as a model</Link>
        </div>
      </section>
    </>
  );
}
