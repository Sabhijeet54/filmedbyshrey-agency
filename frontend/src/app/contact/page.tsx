import { Suspense } from "react";
import ContactForm from "./ContactForm";

export const metadata = { title: "Contact" };

export default function Page() {
  return (
    <Suspense>
      <ContactForm />
    </Suspense>
  );
}
