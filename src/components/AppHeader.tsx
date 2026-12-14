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
    <header className="sticky top-0 z-[1100] bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
      <div className="mx-auto max-w-[1600px] px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 rounded-lg py-1 pr-2 transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-primary)] text-white">
              <Waves className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-semibold text-[15px] tracking-[-0.015em] text-[var(--text-primary)] whitespace-nowrap">
              FloodSafe HCMC
            </span>
          </Link>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-1"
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
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13.5px] font-medium transition-colors duration-150 whitespace-nowrap ${
                    isActive
                      ? "bg-[var(--brand-tint)] text-[var(--brand-primary)] font-semibold"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
            Simulated HCMC Prototype
          </span>

          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-haspopup="dialog"
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs sm:text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] transition-colors duration-150 cursor-pointer"
            >
              <UserCheck
                className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate max-w-[140px] sm:max-w-none">
                {RESIDENT_PROFILE.name} (D7 Ground-Floor)
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150 ${
                  profileOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {profileOpen ? (
              <div
                role="dialog"
                aria-label="Resident alert profile"
                className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-[calc(100vw-24px)] max-w-[360px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl p-4 z-[1200]"
              >
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {RESIDENT_PROFILE.name}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {RESIDENT_PROFILE.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    aria-label="Close resident profile"
                    className="p-1 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="py-3 space-y-2.5 text-xs">
                  <div className="flex items-start gap-2">
                    <MapPin
                      className="h-4 w-4 text-[var(--brand-primary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">
                        {RESIDENT_PROFILE.homeLabel}
                      </p>
                      <p className="text-[var(--text-secondary)]">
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
                      <p className="font-medium text-[var(--text-primary)]">
                        Daily Commute ({RESIDENT_PROFILE.commuteDistanceKm} km)
                      </p>
                      <p className="text-[var(--text-secondary)]">
                        {RESIDENT_PROFILE.campusAddress}. {RESIDENT_PROFILE.metroNote}.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg bg-[var(--risk-warning-bg)] border border-[var(--risk-warning-border)] p-2.5">
                    <ShieldAlert
                      className="h-4 w-4 text-[var(--risk-warning)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="text-[var(--text-primary)]">
                      <p className="font-semibold">Alert thresholds</p>
                      <p className="text-[var(--text-secondary)] mt-0.5 tabular-nums">
                        Motorbike exhaust limit: {RESIDENT_PROFILE.motorbikeSafeDepthCm} cm (avoids {RESIDENT_PROFILE.repairCostRangeVnd} repair). Ground-floor doorway threshold: {RESIDENT_PROFILE.homeEntryDepthCm} cm.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-2">
                  <Link
                    href="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex-1 text-center px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-subtle)] transition-colors duration-150"
                  >
                    Home Forecast
                  </Link>
                  <Link
                    href="/navigate"
                    onClick={() => setProfileOpen(false)}
                    className="flex-1 text-center px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] transition-colors duration-150"
                  >
                    Safe Commute
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mobile navigation tabs */}
      <nav
        aria-label="Mobile sections"
        className="flex md:hidden items-center border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 gap-1 overflow-x-auto"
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
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 whitespace-nowrap ${
                isActive
                  ? "bg-[var(--brand-tint)] text-[var(--brand-primary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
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
