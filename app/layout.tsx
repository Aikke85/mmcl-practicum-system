import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Suspense } from "react";
import { NavProgress } from "@/components/layout/NavProgress";
import { FileSizeGuard } from "@/components/ui/FileSizeGuard";
import "./globals.css";

// The school website's typeface. next/font serves it from this app, so the CSP needs no change.
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  // The system serves the whole school (aike, 2026-12-13: "MMCL practicum system").
  title: "MMCL Practicum System",
  description:
    "Web-Based Practicum Information System of CCIS with Assessment-Based Industry Recommendation",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body className="font-sans antialiased">
        {children}
        {/* It reads the address, so Next.js asks for a Suspense boundary; it wraps only the bar, not the pages. */}
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <FileSizeGuard />
        {/* Real users' page speed (Core Web Vitals) on the Vercel site. Turn it on in the Vercel
            dashboard (Speed Insights tab). Runs only in production on Vercel; it loads and reports
            to the site's own /_vercel/... path, so the CSP needs no change. */}
        {process.env.VERCEL && <SpeedInsights />}
      </body>
    </html>
  );
}
