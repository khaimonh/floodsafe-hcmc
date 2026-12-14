import type { Metadata } from "next";
import { Suspense } from "react";
import { NavigationDashboard } from "@/components/NavigationDashboard";

export const metadata: Metadata = {
  title: "Flood-Aware Navigation | FloodSafe HCMC",
  description:
    "Compare dry-weather commutes against flood-safe motorbike detours, live crowd-reported road ponding, and elevated safe parking + emergency shuttle hubs in Ho Chi Minh City.",
};

function NavigationPageFallback() {
  return (
    <div className="flex-1 flex flex-col lg:h-[calc(100vh-48px)] lg:grid lg:grid-cols-[460px_minmax(0,1fr)] lg:overflow-hidden bg-[var(--paper-ground)]">
      <div className="border-b lg:border-b-0 lg:border-r border-[var(--rule-strong)] bg-[var(--paper-ground)] p-4 space-y-4">
        <div className="h-[220px] rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] animate-pulse" />
        <div className="h-[340px] rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] animate-pulse" />
        <div className="h-[110px] rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-recessed)] animate-pulse" />
        <div className="h-[210px] rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] animate-pulse" />
      </div>
      <div className="h-[420px] sm:h-[480px] lg:h-full w-full bg-[var(--paper-recessed)] animate-pulse" />
    </div>
  );
}

export default function NavigatePage() {
  return (
    <Suspense fallback={<NavigationPageFallback />}>
      <NavigationDashboard />
    </Suspense>
  );
}
