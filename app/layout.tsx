import "./globals.css";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import type { Metadata, Viewport } from "next";
import Providers from "@/components/Providers";
import { SITE, SITE_URL } from "@/lib/site";

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const sans = Space_Grotesk({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: SITE.title,
    description: SITE.description,
    url: "/",
    siteName: SITE.name,
    type: "website",
    locale: "en_PH",
    images: [{ url: SITE.ogImage, width: 1200, height: 630, alt: `${SITE.name} – ${SITE.jobTitle}` }],
  },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description, images: [SITE.ogImage] },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: SITE.name,
  url: SITE_URL,
  image: `${SITE_URL}${SITE.image}`,
  jobTitle: SITE.jobTitle,
  email: `mailto:${SITE.email}`,
  description: SITE.description,
  address: { "@type": "PostalAddress", addressRegion: "Laguna", addressCountry: "PH" },
  alumniOf: { "@type": "CollegeOrUniversity", name: SITE.school.name },
  sameAs: SITE.links,
};
export const viewport: Viewport = { themeColor: "#000000" };

/* Runs before the first paint: decides whether the startup screen plays.
   It is skipped for reduced motion, for crawlers/headless browsers, and for anyone who saw it in the last 7 days. "?intro" in the URL forces it. */
const introGate = `(function(){var d=document.documentElement;try{var r=matchMedia("(prefers-reduced-motion: reduce)").matches,f=/[?&]intro(=|&|$)/.test(location.search),b=/bot|crawl|spider|slurp|lighthouse|headless|prerender/i.test(navigator.userAgent),t=+localStorage.getItem("intro-seen")||0,s=t&&Date.now()-t<6048e5;d.dataset.intro=(!f&&(r||b||s))?"off":"on"}catch(e){d.dataset.intro="off"}})();`;
/* The page is only hidden while the gate script has marked the intro "on", so with no JavaScript nothing is hidden. */
const introCss = `html[data-intro="on"] #app-root{visibility:hidden}html[data-intro="on"],html[data-intro="reveal"]{overflow:hidden}html[data-intro="off"] .intro-root{display:none}`;
const noscriptCss = `<style>#app-root{visibility:visible!important}.intro-root{display:none!important}html{overflow:auto!important}</style>`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introGate }} />
        <style dangerouslySetInnerHTML={{ __html: introCss }} />
        <noscript dangerouslySetInnerHTML={{ __html: noscriptCss }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }} />
      </head>
      <body>
        <a href="#experiences" className="sr-only z-[80] rounded-lg bg-white px-4 py-2 text-sm text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}