import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SessionProvider, Site } from "@/lib/session";
import { serverGet } from "@/lib/api";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const site = await serverGet<Site>("/site", 300);
  const name = site?.agency_name || "Talent agency";
  return {
    title: { default: `${name} — Models for brands across India`, template: `%s · ${name}` },
    description: "Discover and book models across India through a managed agency. Professional portfolio shoots by Filmed by Shrey.",
    robots: process.env.NEXT_PUBLIC_NOINDEX === "1" ? { index: false, follow: false } : undefined,
  };
}

// Render per request so site settings edited in the staff portal show up (data fetches are still cached briefly).
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await serverGet<Site>("/site", 60);
  return (
    <html lang="en-IN">
      <body className="min-h-screen bg-white">
        <SessionProvider site={site}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </SessionProvider>
      </body>
    </html>
  );
}
