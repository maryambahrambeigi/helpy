"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";
import { DemoBanner, EmergencyFab, Header, MenuDrawer, SafetyBanner, SearchPanel, StatusBanners } from "@/components/chrome";
import { HelpyProvider } from "@/components/helpy-context";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <HelpyProvider>
      <Suspense fallback={null}>
        <Frame>{children}</Frame>
      </Suspense>
    </HelpyProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const fill = pathname === "/" || pathname === "/map";
  const hideFab =
    fill ||
    ["/report", "/sos", "/account", "/profile", "/privacy", "/terms", "/moderate", "/pledge"].includes(pathname) ||
    pathname.startsWith("/needs/");
  return (
    <div className="app-frame">
      <a href="#helpy-main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-2">
        Skip
      </a>
      <Header />
      <SafetyBanner />
      <DemoBanner />
      <StatusBanners />
      <main id="helpy-main" className={fill ? "app-fill" : "app-scroll"}>{children}</main>
      <SearchPanel />
      {hideFab ? null : <EmergencyFab />}
      <MenuDrawer />
      <Toaster />
    </div>
  );
}
