import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Outfit, Vazirmatn } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { sessionSecret } from "@/lib/session-secret";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-outfit",
  display: "swap",
});

const vazir = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-vazir",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HELPY",
  description: "Report a need, claim a load, and deliver aid once. A crowdsourced disaster-aid coordination prototype.",
  applicationName: "HELPY",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "HELPY",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#e30613",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  sessionSecret();
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning className={`${outfit.variable} ${vazir.variable} h-full antialiased`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var l=localStorage.getItem("helpy-lang");if(l==="fa"){document.documentElement.lang="fa";document.documentElement.dir="rtl";}}catch(e){}',
          }}
        />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
