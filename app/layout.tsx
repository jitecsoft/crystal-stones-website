import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./redesign.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AgentTools } from "@/components/AgentTools";
import { siteUrl } from "@/lib/site";

// Fonts are committed with the site so a production build never depends on
// reaching Google Fonts. The files are the same Latin subsets the site served
// before, so rendering is unchanged.
const display = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-latin.woff2", weight: "300 600", style: "normal" },
    { path: "./fonts/cormorant-garamond-italic-latin.woff2", weight: "300 600", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
});

const sans = localFont({
  src: [{ path: "./fonts/manrope-latin.woff2", weight: "200 800", style: "normal" }],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Crystal Stones | Natural Stone & Architectural Surfaces", template: "%s | Crystal Stones" },
  description: "Explore natural stone and architectural surfaces for residential, commercial and trade projects. Build a material requirement for a tailored quotation.",
  openGraph: {
    type: "website",
    siteName: "Crystal Stones",
    title: "Crystal Stones | Natural Stone & Architectural Surfaces",
    description: "Discover stone materials and build a requirement for your next project."
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: "#243129",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <AgentTools />
        <a className="skip-link" href="#page-content">Skip to content</a>
        <Header />
        <div id="page-content" tabIndex={-1}>{children}</div>
        <Footer />
      </body>
    </html>
  );
}
