import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import ToastProvider from "./ToastProvider";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import PersistentShell from "@/components/admin/Frame/PersistentShell";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

export const metadata = {
  robots: { index: false, follow: false },
  title: "Kraviona Admin",
  description: "Kraviona CMS Admin Panel",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${ibmPlexSans.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#F7F8F7] font-sans text-[14px] leading-5 text-[#17211F]"
      >
        <PersistentShell>{children}</PersistentShell>
        <ToastProvider />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}