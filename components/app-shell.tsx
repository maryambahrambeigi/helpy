"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";
import { DemoBanner, EmergencyFab, Header, MenuDrawer, SearchPanel, StatusBanners } from "@/components/chrome";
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
  const fill = pathname === "/map";
  return (
    <div className="app-frame">
      <Header />
      <DemoBanner />
      <StatusBanners />
      <main className={fill ? "app-fill" : "app-scroll"}>{children}</main>
      <SearchPanel />
      <EmergencyFab />
      <MenuDrawer />
      <Toaster />
    </div>
  );
}
