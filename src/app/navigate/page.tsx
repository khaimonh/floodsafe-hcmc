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
    <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-5 py-4 sm:py-5 flex-1 flex flex-col lg:flex-row gap-4">
      <div className="w-full lg:w-[440px] shrink-0 space-y-3.5">
        <div className="h-[340px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        <div className="h-[110px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        <div className="h-[170px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        <div className="h-[170px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
      </div>
      <div className="flex-1 min-w-0 space-y-3.5">
        <div className="h-[580px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
          <div className="h-[240px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
          <div className="h-[240px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        </div>
      </div>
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
