import { CookieBanner } from "@/components/cookie-banner";
import { DemoBar, Footer, Header } from "@/components/shell";
import { DemoProvider } from "@/lib/demo-store";
import { loadSnapshot } from "@/server/snapshot";
import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "SkillKonnect", template: "%s · SkillKonnect" },
  description: "Learn. Build. Grow. Practical technology courses from Leenkonnect Solutions.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#142C46",
};

export const dynamic = "force-dynamic";

async function SnapshotApp({ children }: { children: ReactNode }) {
  const snapshot = await loadSnapshot();
  return (
    <DemoProvider snapshot={snapshot}>
      <div className="flex min-h-screen flex-col">
        <div className="no-print sticky top-0 z-40">
          <DemoBar />
          <Header />
        </div>
        <div id="content" className="flex flex-1 flex-col">
          {children}
        </div>
        <Footer />
        <CookieBanner />
      </div>
    </DemoProvider>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={`${inter.variable} ${manrope.variable}`}>
      <body>
        <a className="skip" href="#content">
          Skip to content
        </a>
        <Suspense fallback={<div className="wrap py-8"><div className="card" role="status">Loading SkillKonnect…</div></div>}>
          <SnapshotApp>{children}</SnapshotApp>
        </Suspense>
      </body>
    </html>
  );
}
