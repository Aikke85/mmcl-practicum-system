import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

// The school website's typeface. next/font serves it from this app, so the CSP needs no change.
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  title: "CCIS Practicum Information System",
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
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
