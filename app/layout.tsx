import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
