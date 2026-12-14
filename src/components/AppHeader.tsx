"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Box,
  ChevronDown,
  CloudRain,
  MapPin,
  Navigation,
  ShieldAlert,
  UserCheck,
  Waves,
  X,
} from "lucide-react";
import { RESIDENT_PROFILE } from "@/data/hcmcFloodData";

const NAV_ITEMS = [
  {
    href: "/",
    label: "AI Flood Forecast",
    shortLabel: "Forecast",
    icon: CloudRain,
  },
  {
    href: "/hotspots",
    label: "3D Hotspot Map",
    shortLabel: "3D Hotspots",
    icon: Box,
  },
  {
    href: "/navigate",
    label: "Flood-Aware Navigation",
    shortLabel: "Navigate",
    icon: Navigation,
  },
] as const;

export function AppHeader() {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [profileOpen]);

  return (
    <header className="sticky top-0 z-[1100] bg-[var(--shell-indigo)] text-[var(--shell-ink)] border-b border-[#081726] md:h-12 box-border">
      <div className="px-2.5 sm:px-4 h-12 md:h-full flex items-end justify-between gap-2 sm:gap-3">
        <div className="flex items-end gap-3 xl:gap-5 min-w-0 h-full">
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 self-center py-1 pr-1 sm:pr-2 rounded-[3px] transition-colors duration-150 hover:bg-[var(--shell-indigo-hover)] focus-visible:outline-[var(--shell-ink)]"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] bg-[var(--paper-sheet)] text-[var(--shell-indigo)] border border-[var(--rule-strong)]">
              <Waves className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-semibold text-[14px] sm:text-[15px] tracking-[-0.015em] text-[var(--shell-ink)] whitespace-nowrap">
              FloodSafe HCMC
            </span>
          </Link>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-end gap-1 h-full pt-2 min-w-0"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 lg:gap-2 px-2.5 lg:px-3 xl:px-3.5 h-10 text-[13px] lg:text-[13.5px] whitespace-nowrap transition-colors duration-150 focus-visible:outline-[var(--shell-ink)] ${
                    isActive
                      ? "bg-[var(--paper-ground)] text-[var(--ink-primary)] font-semibold rounded-t-[4px] border-t border-x border-[var(--rule-strong)] -mb-px"
                      : "text-[#d5e0eb] hover:bg-[var(--shell-indigo-hover)] hover:text-white rounded-t-[3px] font-medium"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="lg:hidden">{item.shortLabel}</span>
                  <span className="hidden lg:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 self-center shrink-0">
          <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-[2px] text-[10.5px] sm:text-[11.5px] font-mono tabular-nums bg-[var(--shell-indigo-hover)] text-[#d5e0eb] border border-[var(--shell-indigo-subtle)] whitespace-nowrap">
            <span className="lg:hidden">Simulated</span>
            <span className="hidden lg:inline">Simulated Prototype</span>
          </span>

          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-haspopup="dialog"
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-[3px] border border-[var(--shell-indigo-subtle)] bg-[var(--shell-indigo-hover)] text-xs font-medium text-[var(--shell-ink)] hover:bg-[var(--shell-indigo-subtle)] transition-colors duration-150 cursor-pointer focus-visible:outline-[var(--shell-ink)]"
            >
              <UserCheck
                className="h-3.5 w-3.5 text-[#86cfc5] shrink-0"
                aria-hidden="true"
              />
              <span className="sm:hidden whitespace-nowrap">Minh (D7)</span>
              <span className="hidden sm:inline whitespace-nowrap">
                {RESIDENT_PROFILE.name} (D7)
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[var(--shell-muted)] transition-transform duration-150 ${
                  profileOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {profileOpen ? (
              <div
                role="dialog"
                aria-label="Resident alert profile"
                className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-full sm:mt-2 w-[calc(100vw-24px)] max-w-[360px] rounded-[4px] bg-[var(--paper-sheet)] text-[var(--ink-primary)] border border-[var(--rule-strong)] shadow-lg z-[1200]"
              >
                <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-[var(--rule-hairline)] bg-[var(--paper-ground)]">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      {RESIDENT_PROFILE.name}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                      {RESIDENT_PROFILE.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    aria-label="Close resident profile"
                    className="p-1 rounded-[2px] text-[var(--ink-muted)] hover:bg-[var(--paper-recessed)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="px-4 py-3 space-y-2.5 text-xs">
                  <div className="flex items-start gap-2">
                    <MapPin
                      className="h-4 w-4 text-[var(--shell-indigo)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-[var(--ink-primary)]">
                        {RESIDENT_PROFILE.homeLabel}
                      </p>
                      <p className="text-[var(--ink-secondary)]">
                        {RESIDENT_PROFILE.homeAddress}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Navigation
                      className="h-4 w-4 text-[var(--risk-safe)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-[var(--ink-primary)]">
                        Daily Commute ({RESIDENT_PROFILE.commuteDistanceKm} km)
                      </p>
                      <p className="text-[var(--ink-secondary)]">
                        {RESIDENT_PROFILE.campusAddress}. {RESIDENT_PROFILE.metroNote}.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-[2px] bg-[var(--risk-warning-bg)] border border-[var(--risk-warning-border)] p-2.5">
                    <ShieldAlert
                      className="h-4 w-4 text-[var(--risk-warning)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="text-[var(--ink-primary)]">
                      <p className="font-semibold">Alert thresholds</p>
                      <p className="text-[var(--ink-secondary)] mt-0.5 font-mono text-[11px] tabular-nums">
                        Bike exhaust limit: {RESIDENT_PROFILE.motorbikeSafeDepthCm} cm ({RESIDENT_PROFILE.repairCostRangeVnd} repair risk). Doorway limit: {RESIDENT_PROFILE.homeEntryDepthCm} cm.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-2.5 border-t border-[var(--rule-hairline)] bg-[var(--paper-ground)] flex items-center gap-2">
                  <Link
                    href="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex-1 text-center px-3 py-1.5 rounded-[3px] text-xs font-medium bg-[var(--paper-sheet)] border border-[var(--rule-strong)] text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] transition-colors duration-150"
                  >
                    Home Forecast
                  </Link>
                  <Link
                    href="/navigate"
                    onClick={() => setProfileOpen(false)}
                    className="flex-1 text-center px-3 py-1.5 rounded-[3px] text-xs font-semibold bg-[var(--shell-indigo)] text-[var(--shell-ink)] hover:bg-[var(--shell-indigo-hover)] transition-colors duration-150"
                  >
                    Safe Commute
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mobile folio tabs */}
      <nav
        aria-label="Mobile sections"
        className="flex md:hidden items-center border-t border-[#081726] bg-[#163654] px-2 py-1 gap-1 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-[3px] text-xs whitespace-nowrap transition-colors duration-150 focus-visible:outline-[var(--shell-ink)] ${
                isActive
                  ? "bg-[var(--paper-ground)] text-[var(--ink-primary)] font-semibold"
                  : "text-[#d5e0eb] hover:bg-[var(--shell-indigo-hover)] font-medium"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
