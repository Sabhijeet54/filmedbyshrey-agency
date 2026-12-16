export const metadata = { title: "FAQ" };

const FAQ: [string, string][] = [
  ["Can I contact a model directly?", "No. We're a managed agency: all enquiries, negotiation, payments and contracts go through our team. Model contact details and social accounts are never shared publicly."],
  ["How do I book a model?", "Create a brand account, shortlist models and send an enquiry with your dates, location, usage and budget. Our team checks availability and sends you a quotation to accept online."],
  ["Can I send a brief without choosing models?", "Yes. Send a general campaign enquiry and our casting team will recommend suitable talent."],
  ["Is model registration free?", "Creating a profile is free. Portfolio shoots with Filmed by Shrey are optional paid packages."],
  ["Who can register as a model?", "Model registration is currently open to adults aged 18 and over."],
  ["How long does profile review take?", "Our team reviews profiles as they come in. You'll get an email when your profile is approved or if we need changes."],
  ["What does the gold star mean?", "Featured. It's given by the agency to models who completed an approved professional portfolio shoot with Filmed by Shrey."],
  ["What does the blue check mean?", "Verified. The agency has checked the model's identity or profile details under its verification policy. It's separate from Featured."],
  ["How are follower counts checked?", "Models enter their own count. Our team reviews it, and counts marked 'agency checked' were confirmed by staff on the date shown. We don't scrape Instagram or claim live verification."],
  ["Can I hide or delete my profile?", "Yes. You can unpublish your profile at any time from account settings, and request account deletion."],
];

export default function Page() {
  return (
    <div className="mx-auto max-w-[860px] px-5 pt-12">
      <h1 className="text-[42px] sm:text-[56px]">Questions, answered</h1>
      <div className="mt-10 divide-y divide-line border-y border-line">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold">
              {q}
              <span className="text-studio transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="mt-3 text-[15.5px] text-muted">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
