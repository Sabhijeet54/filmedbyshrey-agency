import { Suspense } from "react";
import Directory from "./Directory";
import { Spinner } from "@/components/ui";

export const metadata = { title: "Find models", description: "Search agency-reviewed models across India by city, language, category and Instagram reach." };

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1240px] px-5"><Spinner /></div>}>
      <Directory />
    </Suspense>
  );
}
