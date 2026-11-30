import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSnapshot } from "@/lib/dataset";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = SITE_URL;
// The file stays at /og.png. The version query only busts crawler caches when
// the card or the snapshot changes; static hosts ignore it when resolving.
const OG_UI_VERSION = "20261130";
const ogVersion = `${OG_UI_VERSION}-${getSnapshot().updatedAt.replace(/\D/g, "")}`;
const ogImage = `/og.png?v=${ogVersion}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Heretic Directory — every Heretic model, ranked",
    template: "%s · Heretic Directory",
  },
  description:
    "Find the cleanest Heretic version of any open-weight model. Ranked by KL divergence and refusal rate, filtered by family, size and format.",
  applicationName: "Heretic Directory",
  // The generated icon file is emitted at a hashed path, so it is declared by
  // its stable path. The social card has a real file at /og.png plus our own
  // version query, which a static host ignores when resolving the request.
  openGraph: {
    type: "website",
    siteName: "Heretic Directory",
    url: siteUrl,
    title: "Every Heretic model, ranked",
    description:
      "By how little the weights drifted, and how few refusals remain. Metrics are self-reported by each publisher and never re-measured.",
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: "Heretic Directory: every Heretic model on Hugging Face, ranked by KL divergence and refusal rate.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Every Heretic model, ranked",
    description: "By how little the weights drifted, and how few refusals remain.",
    images: [ogImage],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "192x192" }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#07111f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${geistSans.variable} ${geistMono.variable} h-full`}
    >
      {/*
        GitHub Pages cannot send response headers, so the only hardening
        available is a meta CSP. It is deliberately conservative: `'self'` for
        everything, `'unsafe-inline'` only where Next's own hydration scripts
        and Tailwind's inline styles need it, and no `'unsafe-eval'`. That still
        blocks external script injection, which is the attack that matters on a
        static site with no accounts or server-side form handling.

        `frame-ancestors` is ignored in a meta CSP (browsers require the header
        for it), so clickjacking protection is the one thing we cannot add here.
      */}
      <meta
        httpEquiv="Content-Security-Policy"
        content={
          "default-src 'self'; " +
          "script-src 'self' 'unsafe-inline'; " +
          "style-src 'self' 'unsafe-inline'; " +
          "img-src 'self' data:; " +
          "font-src 'self' data:; " +
          "connect-src 'self'; " +
          "object-src 'none'; " +
          "base-uri 'self'; " +
          "form-action 'self'"
        }
      />
      <meta name="referrer" content="strict-origin-when-cross-origin" />
      <body className="flex min-h-full flex-col">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteHeader />
        <aside className="site-notice" aria-label="Heretic project notice">
          <div className="site-shell site-notice__inner">
            <strong>With gratitude to p-e-w.</strong>
            <span>
              Heretic has been archived, and its future is in the community&apos;s hands.{" "}
              <a
                href="https://github.com/p-e-w/heretic/issues/601"
                target="_blank"
                rel="noreferrer"
              >
                Read his farewell
              </a>
              . Thank you, Philipp, for giving us the freedom to shape the models we use.
            </span>
          </div>
        </aside>
        <main className="site-shell" id="main-content" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
