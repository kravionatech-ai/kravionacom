import "./globals.css";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-heading",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

import { Suspense } from "react";
import parse from "html-react-parser";
import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import SearchProvider from "@/components/Search/SearchProvider";
import CookieConsentBanner from "@/components/Cookies/CookieConsentBanner";
import GAPageTracker from "@/components/GAPageTracker";
import { JsonLd } from "@/components/JsonLd";
import ThirdPartyScripts from "@/components/ThirdPartyScripts";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import KravionaAIAssistant from "@/components/AIAssistant/KravionaAIAssistant";
import SiteEventPopup from "@/components/Events/SiteEventPopup";
import { rootGraphSchema } from "@/lib/schema";
import { getPublicSiteSeoSettings } from "@/lib/siteSettings";

import {
  SITE_URL,
  SITE_NAME,
  SITE_TWITTER,
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  defaultRobots,
} from "@/app/seoConfig.js";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f5960" },
    { media: "(prefers-color-scheme: dark)", color: "#0a454b" },
  ],
};

export async function generateMetadata() {
  const settings = await getPublicSiteSeoSettings();
  const seo = settings?.seoSettings || {};
  const integrations = settings?.analyticsIntegrations || {};

  const titleDefault =
    seo.siteTitleDefault || "Kraviona — AI-First Technology & Digital Solutions Company";
  const titleTemplate = seo.titleTemplate || "%s | Kraviona";
  const metaDescription =
    seo.metaDescription ||
    "Kraviona is an AI-first technology company building intelligent software, AI agents, SaaS products, and automated digital solutions that help businesses scale.";
  const ogTitle = seo.ogTitle || titleDefault;
  const ogDescription =
    seo.ogDescription ||
    "Building Intelligent Businesses Through AI, Technology & Automation. Kraviona builds intelligent software, AI agents, SaaS products, and automated digital systems.";
  const ogImage = seo.ogImage || DEFAULT_OG_IMAGE;
  const twitterHandle = seo.twitterHandle || SITE_TWITTER;
  const siteBrandName = seo.siteName || "Kraviona";
  const allowIndex = seo.defaultRobotsIndex !== false;
  const allowFollow = seo.defaultRobotsFollow !== false;

  const verification = {};
  if (integrations.googleSearchConsoleVerification?.trim()) {
    verification.google = integrations.googleSearchConsoleVerification.trim();
  }
  if (integrations.yandexVerification?.trim()) {
    verification.yandex = integrations.yandexVerification.trim();
  }
  if (integrations.bingSiteVerification?.trim()) {
    verification.other = {
      "msvalidate.01": integrations.bingSiteVerification.trim(),
    };
  }

  const other = {};
  if (integrations.googleAdsenseEnabled !== false && integrations.googleAdsenseAccount?.trim()) {
    other["google-adsense-account"] = integrations.googleAdsenseAccount.trim();
  }

  return {
    metadataBase: new URL(SITE_URL),

    title: {
      default: titleDefault,
      template: titleTemplate,
    },

    description: metaDescription,

    authors: [
      {
        name: siteBrandName,
        url: SITE_URL,
      },
    ],

    creator: siteBrandName,

    publisher: siteBrandName,

    robots: {
      ...defaultRobots,
      index: allowIndex,
      follow: allowFollow,
      googleBot: {
        ...defaultRobots.googleBot,
        index: allowIndex,
        follow: allowFollow,
      },
    },

    openGraph: {
      type: "website",
      locale: "en_IN",
      url: SITE_URL,
      title: ogTitle,
      description: ogDescription,
      siteName: siteBrandName || SITE_NAME,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: DEFAULT_OG_IMAGE_ALT,
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      site: twitterHandle,
      creator: twitterHandle,
      title: ogTitle,
      description: ogDescription,
      images: [ogImage],
    },

    alternates: {
      languages: {
        "en-IN": SITE_URL,
      },
      types: {
        "application/rss+xml": `${SITE_URL}/rss.xml`,
        "text/plain": `${SITE_URL}/llms.txt`,
      },
    },

    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [
        {
          url: "/apple-touch-icon.png",
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },

    manifest: "/site.webmanifest",

    verification,

    other,

    category: "technology",
    classification: "AI-First Technology & Digital Solutions",
  };
}

const ALLOWED_HEAD_TAGS = new Set(["meta", "link", "script", "style", "base", "noscript"]);

function renderHeadInjection(headerCode = "") {
  if (typeof headerCode !== "string" || !headerCode.trim()) return null;
  try {
    return parse(headerCode, {
      replace: (domNode) => {
        if (!domNode || domNode.type === "comment" || domNode.type === "text") {
          return null;
        }
        if (domNode.type === "tag" || domNode.type === "script" || domNode.type === "style") {
          const tag = String(domNode.name || "").toLowerCase();
          if (!ALLOWED_HEAD_TAGS.has(tag)) {
            return null;
          }
        }
        return undefined;
      },
    });
  } catch {
    return null;
  }
}

export default async function RootLayout({ children }) {
  const settings = await getPublicSiteSeoSettings();
  const integrations = settings?.analyticsIntegrations || {};
  const gtmId = (
    typeof integrations.googleTagManagerId === "string"
      ? integrations.googleTagManagerId
      : "GTM-5LX2JWGD"
  ).trim();
  const gtmEnabled = integrations.googleTagManagerEnabled !== false && Boolean(gtmId);
  const gaMeasurementId = (
    typeof integrations.googleAnalyticsId === "string"
      ? integrations.googleAnalyticsId
      : "G-WKDGR26N2Q"
  ).trim();
  const bodyCode = settings?.bodyCode || "";
  const footerCode = settings?.footerCode || "";
  const headerCode = settings?.headerCode || "";
  const headInjectedNodes = renderHeadInjection(headerCode);

  return (
    <html
      lang="en"
      dir="ltr"
      className={`${plusJakartaSans.variable} ${inter.variable}`}
    >
      <head>
        <link rel="dns-prefetch" href="https://api.kraviona.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link
          rel="dns-prefetch"
          href="https://pagead2.googlesyndication.com"
        />
        {headInjectedNodes}
      </head>

      <body className="font-sans antialiased bg-[#F7F5F1] text-[#5A7A82]">
        <Suspense fallback={null}>
          <GAPageTracker measurementId={gaMeasurementId} />
        </Suspense>
        <a
          href="#main-content"
          className="sr-only fixed left-4 top-4 z-[100] rounded-lg bg-primary px-4 py-3 font-bold text-white focus:not-sr-only focus:outline-none focus:ring-4 focus:ring-accent/40"
        >
          Skip to main content
        </a>
        <JsonLd data={rootGraphSchema} />

        {gtmEnabled && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
              height="0"
              width="0"
              style={{
                display: "none",
                visibility: "hidden",
              }}
            />
          </noscript>
        )}

        {bodyCode.trim() ? (
          <div
            data-kraviona-body-injection=""
            dangerouslySetInnerHTML={{ __html: bodyCode }}
          />
        ) : null}

        <SearchProvider>
          <Header />

          <main id="main-content">{children}</main>

          <Footer />
        </SearchProvider>

        <CookieConsentBanner />
        <SiteEventPopup />
        <WhatsAppFloat />
        <KravionaAIAssistant />
        <ThirdPartyScripts analyticsConfig={integrations} />

        {footerCode.trim() ? (
          <div
            data-kraviona-footer-injection=""
            dangerouslySetInnerHTML={{ __html: footerCode }}
          />
        ) : null}
      </body>
    </html>
  );
}