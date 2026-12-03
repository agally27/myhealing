import type { Metadata, Viewport } from "next";
import { Caveat, Nunito_Sans, Young_Serif } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { publicEnv } from "@/lib/env";
import "./globals.css";

const display = Young_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400" });
const body = Nunito_Sans({ variable: "--font-body", subsets: ["latin"] });
const hand = Caveat({ variable: "--font-hand-script", subsets: ["latin"], weight: ["500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: { default: "myhealing — Your personal healing journey", template: "%s · myhealing" },
  description:
    "A calm, personal space for your wellbeing — daily check-ins, gentle routines, reflection and guidance on your own healing journey.",
  applicationName: "myhealing",
  appleWebApp: { capable: true, title: "myhealing", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f5ef" },
    { media: "(prefers-color-scheme: dark)", color: "#141a17" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} ${hand.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
