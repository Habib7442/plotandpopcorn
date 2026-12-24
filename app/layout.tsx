import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { cacheLife } from "next/cache";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getSettings } from "@/lib/site/queries/settings";
import { IS_PRODUCTION, SITE_URL } from "@/lib/site/env";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ThemeScript } from "@/components/site/ThemeScript";
import "./globals.css";

// Two font files (public prd 16): Inter (variable) for UI and body,
// Bricolage Grotesque 700 for headings and the wordmark.
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["700"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${s.site_name}: what to watch tonight`, template: `%s` },
    description: s.tagline ?? undefined,
    applicationName: s.site_name,
    openGraph: { siteName: s.site_name, locale: "en_IN", type: "website", images: [{ url: "/og_image.png", width: 1200, height: 630, alt: s.site_name }] },
    twitter: { card: "summary_large_image" },
    robots: IS_PRODUCTION
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } }
      : { index: false, follow: false },
    icons: {
      icon: [
        { url: "/favicons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      ],
      apple: "/favicons/apple-touch-icon.png",
    },
    manifest: "/favicons/site.webmanifest",
    alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: `${s.site_name} news` }] } },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f2" },
    { media: "(prefers-color-scheme: dark)", color: "#14120f" },
  ],
};

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [settings, year] = await Promise.all([getSettings(), currentYear()]);
  return (
    <html lang="en-IN" className={`${bricolage.variable} ${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a href="#content" className="sr-only z-50 rounded-full bg-accent px-4 py-2 font-semibold text-accent-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        <Header siteName={settings.site_name} />
        <main id="content" className="flex-1">
          {children}
        </main>
        <Footer settings={settings} year={year} />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
