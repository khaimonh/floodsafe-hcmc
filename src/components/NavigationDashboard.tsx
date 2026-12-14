"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  Building2,
  Bus,
  Car,
  CheckCircle2,
  Clock,
  Droplets,
  MapPin,
  Megaphone,
  Navigation,
  RotateCcw,
  Route,
  ShieldAlert,
  ShieldCheck,
  Waves,
  X,
} from "lucide-react";
import { HCMC_STREETS, type HcmcStreetHotspot } from "@/data/hcmcFloodData";
import {
  COMMUTE_PRESETS,
  SAFE_PARKING_LOTS,
  type CommutePreset,
  type FloodCondition,
  type RouteOptionId,
  type TravelMode,
} from "@/data/hcmcRoutes";

const NavigationMap = dynamic(
  () => import("./NavigationMap").then((m) => m.NavigationMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full min-h-[420px] lg:min-h-[540px] w-full bg-[var(--bg-subtle)] flex flex-col items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
        <Navigation
          className="h-5 w-5 text-[var(--brand-primary)] animate-pulse"
          aria-hidden="true"
        />
        <span>Loading HCMC flood-aware map...</span>
      </div>
    ),
  }
);

const ROUTE_ORDER: RouteOptionId[] = ["safe", "direct", "shuttle"];

const FALLBACK_PRESET_BY_STREET: Record<string, string> = {
  "le-van-luong": "d7-to-campus",
  "nguyen-van-linh-d7": "d7-to-campus",
  "quoc-huong": "d1-to-landmark",
  "phan-xich-long-nhieu-loc": "d1-to-landmark",
};

interface AvoidMatch {
  kind: "street" | "preset";
  street: HcmcStreetHotspot | null;
  presetId: string;
  bannerTitle: string;
}

function resolveAvoidMatch(avoidParam: string | null): AvoidMatch | null {
  if (!avoidParam) return null;

  const matchedStreet = HCMC_STREETS.find((street) => street.id === avoidParam);
  if (matchedStreet) {
    let bestPresetId =
      FALLBACK_PRESET_BY_STREET[matchedStreet.id] ?? COMMUTE_PRESETS[0].id;
    let bestScore = 0;

    for (const preset of COMMUTE_PRESETS) {
      const crossedScore = preset.options.direct.crossedFloodStreetIds.includes(
        matchedStreet.id
      )
        ? 2
        : 0;
      const avoidedScore = preset.options.safe.avoidedStreetIds.includes(
        matchedStreet.id
      )
        ? 1
        : 0;
      const totalScore = crossedScore + avoidedScore;
      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestPresetId = preset.id;
      }
    }

    return {
      kind: "street",
      street: matchedStreet,
      presetId: bestPresetId,
      bannerTitle: `Routing around ${matchedStreet.name} flood hazard`,
    };
  }

  const matchedPreset = COMMUTE_PRESETS.find((p) => p.id === avoidParam);
  if (matchedPreset) {
    return {
      kind: "preset",
      street: null,
      presetId: matchedPreset.id,
      bannerTitle: `Routing around ${matchedPreset.label} flood hazards`,
    };
  }

  return null;
}

function formatDurationHelper(minutes: number): string | null {
  if (minutes < 60) return null;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours} hr` : `${hours} hr ${rem} min`;
}

function getPassabilityStatus(
  optionId: RouteOptionId,
  maxDepthCm: number,
  travelMode: TravelMode,
  floodCondition: FloodCondition
): {
  passable: boolean;
  label: string;
} {
  if (optionId === "shuttle") {
    if (floodCondition === "dry") {
      return {
        passable: true,
        label: "Passable (dry bike leg + civic shuttle)",
      };
    }
    return {
      passable: true,
      label: `Passable (bike leg ${maxDepthCm} cm, shuttle clears 45 cm)`,
    };
  }

  if (travelMode === "car") {
    const passable = maxDepthCm <= 35;
    return {
      passable,
      label: passable
        ? "Passable for Car (35 cm max)"
        : `Impassable for Car (${maxDepthCm} cm exceeds 35 cm limit)`,
    };
  }

  const passable = maxDepthCm < 20;
  return {
    passable,
    label: passable
      ? "Passable for Motorbike (20 cm max)"
      : `Stall risk for Motorbike (${maxDepthCm} cm exceeds 20 cm limit)`,
  };
}

function getStreetNames(streetIds: string[]): HcmcStreetHotspot[] {
  return streetIds
    .map((id) => HCMC_STREETS.find((s) => s.id === id))
    .filter((s): s is HcmcStreetHotspot => Boolean(s));
}

export function NavigationDashboard() {
  const searchParams = useSearchParams();
  const avoidParam = searchParams.get("avoid");

  const avoidMatch = useMemo(() => resolveAvoidMatch(avoidParam), [avoidParam]);

  const [dismissedAvoidParam, setDismissedAvoidParam] = useState<string | null>(
    null
  );
  const [presetOverride, setPresetOverride] = useState<{
    forAvoidParam: string | null;
    presetId: string;
  } | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<RouteOptionId>("safe");
  const [travelMode, setTravelMode] = useState<TravelMode>("motorbike");
  const [floodCondition, setFloodCondition] =
    useState<FloodCondition>("active");
  const [floodReported, setFloodReported] = useState(false);
  const [selectedParkingLotId, setSelectedParkingLotId] = useState<
    string | null
  >(null);
  const [parkingFocusSeq, setParkingFocusSeq] = useState(0);

  const activeAvoidMatch =
    dismissedAvoidParam === avoidParam ? null : avoidMatch;

  const activePresetId =
    presetOverride && presetOverride.forAvoidParam === avoidParam
      ? presetOverride.presetId
      : (activeAvoidMatch?.presetId ?? "d7-to-campus");

  const preset: CommutePreset =
    COMMUTE_PRESETS.find((item) => item.id === activePresetId) ??
    COMMUTE_PRESETS[0];

  const avoidStreetId = activeAvoidMatch?.street?.id ?? null;

  function handlePresetChange(nextPresetId: string) {
    setPresetOverride({ forAvoidParam: avoidParam, presetId: nextPresetId });
    setFloodReported(false);
    setSelectedParkingLotId(null);
  }

  function handleTravelModeChange(nextMode: TravelMode) {
    setTravelMode(nextMode);
    if (nextMode === "shuttle") {
      setSelectedRouteId("shuttle");
    }
  }

  function handleSelectRoute(routeId: RouteOptionId) {
    setSelectedRouteId(routeId);
    if (routeId === "shuttle") {
      setTravelMode("shuttle");
    } else if (travelMode === "shuttle") {
      setTravelMode("motorbike");
    }
  }

  function handleReportFlood() {
    setFloodReported(true);
    setSelectedRouteId("safe");
    if (travelMode === "shuttle") {
      setTravelMode("motorbike");
    }
  }

  function handleClearFloodReport() {
    setFloodReported(false);
  }

  function handleFocusParkingLot(lotId: string) {
    setSelectedParkingLotId(lotId);
    setParkingFocusSeq((seq) => seq + 1);
  }

  const dryDirectEta = preset.options.direct.metricsByCondition.dry.etaMin;
  const activeDirectEta =
    preset.options.direct.metricsByCondition[floodCondition].etaMin;
  const safeBaseEta =
    preset.options.safe.metricsByCondition[floodCondition].etaMin;
  const activeSafeEta = floodReported
    ? safeBaseEta + preset.secondaryDetour.addedMinutes
    : safeBaseEta;
  const timeSavedMin = Math.max(0, activeDirectEta - activeSafeEta);

  // Active route details for summary strip and Turn-by-Turn Advisories
  const activeOption = preset.options[selectedRouteId];
  const isDetourActiveOnSelected = floodReported && selectedRouteId === "safe";
  const activeMetricsBase = activeOption.metricsByCondition[floodCondition];
  const activeDisplayTitle = isDetourActiveOnSelected
    ? preset.secondaryDetour.title
    : activeOption.title;
  const activeDisplayAdvisories = isDetourActiveOnSelected
    ? preset.secondaryDetour.advisories
    : activeOption.advisories;
  const activeDisplaySummary = isDetourActiveOnSelected
    ? `Bypassing 28 cm crowd-reported ponding at ${preset.secondaryDetour.reportedStreetName} (+${preset.secondaryDetour.addedMinutes} min).`
    : activeMetricsBase.summaryNote;
  const avoidedStreets = getStreetNames(activeOption.avoidedStreetIds);
  const crossedStreets = getStreetNames(activeOption.crossedFloodStreetIds);

  const conditionLabel =
    floodCondition === "dry"
      ? "Dry Baseline"
      : floodCondition === "active"
        ? "Active Flood"
        : "Peak Tide (+2h)";

  const shuttleHubLot = SAFE_PARKING_LOTS.find(
    (lot) => lot.id === preset.options.shuttle.parkingLotId
  );

  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-5 py-4 sm:py-5 flex-1 flex flex-col gap-4">
      {activeAvoidMatch ? (
        <div
          role="status"
          className="rounded-xl border border-[var(--risk-warning-border)] bg-[var(--risk-warning-bg)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <ShieldAlert
              className="h-5 w-5 text-[var(--risk-warning)] shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {activeAvoidMatch.bannerTitle}
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {activeAvoidMatch.street
                  ? `${activeAvoidMatch.street.district}, elevation ${activeAvoidMatch.street.elevationM.toFixed(1)} m, typical delay ${activeAvoidMatch.street.commuteDelayRange}. Selected the matching corridor below.`
                  : "Corridor pre-selected from flood advisory link."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissedAvoidParam(avoidParam)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150 cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dismiss highlight</span>
          </button>
        </div>
      ) : null}

      <div className="flex flex-col lg:flex-row items-start gap-4">
        {/* Left Route Planner Column */}
        <aside className="w-full lg:w-[440px] shrink-0 flex flex-col gap-3.5">
          {/* Controls Card */}
          <section
            aria-label="Route planner controls"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4"
          >
            <div>
              <h1 className="text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Flood-Aware Commute Planner
              </h1>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Compare dry-weather routes against tidal and monsoon flood detours across Ho Chi Minh City.
              </p>
            </div>

            {/* Commute Preset Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="commute-preset-select"
                className="block text-xs font-semibold text-[var(--text-primary)]"
              >
                Commute corridor
              </label>
              <div className="relative">
                <select
                  id="commute-preset-select"
                  value={preset.id}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-[13.5px] font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)] cursor-pointer"
                >
                  {COMMUTE_PRESETS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)] space-y-1">
                <div className="flex items-center gap-1.5 text-[var(--text-primary)] font-medium">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--risk-safe)] text-[10px] font-bold text-white shrink-0">
                    A
                  </span>
                  <span className="truncate">{preset.originLabel}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--text-primary)] text-[10px] font-bold text-white shrink-0">
                    B
                  </span>
                  <span className="truncate">{preset.destinationLabel}</span>
                </div>
                <p className="text-[11.5px] text-[var(--text-muted)]">
                  {preset.corridorSummary}
                </p>
              </div>
            </div>

            {/* Travel Mode Toggle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Travel mode
                </span>
                <span className="text-[11.5px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {travelMode === "motorbike"
                    ? "20 cm exhaust clearance"
                    : travelMode === "car"
                      ? "35 cm sedan intake limit"
                      : "Elevated parking + shuttle"}
                </span>
              </div>
              <div
                role="group"
                aria-label="Travel mode"
                className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--bg-subtle)] p-1"
              >
                <button
                  type="button"
                  onClick={() => handleTravelModeChange("motorbike")}
                  aria-pressed={travelMode === "motorbike"}
                  className={`inline-flex flex-col items-center justify-center gap-0.5 rounded-md px-2 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    travelMode === "motorbike"
                      ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Bike className="h-4 w-4" aria-hidden="true" />
                  <span>Motorbike</span>
                  <span className="text-[10.5px] font-normal text-[var(--text-muted)] tabular-nums">
                    20 cm max
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTravelModeChange("car")}
                  aria-pressed={travelMode === "car"}
                  className={`inline-flex flex-col items-center justify-center gap-0.5 rounded-md px-2 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    travelMode === "car"
                      ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Car className="h-4 w-4" aria-hidden="true" />
                  <span>Car</span>
                  <span className="text-[10.5px] font-normal text-[var(--text-muted)] tabular-nums">
                    35 cm max
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTravelModeChange("shuttle")}
                  aria-pressed={travelMode === "shuttle"}
                  className={`inline-flex flex-col items-center justify-center gap-0.5 rounded-md px-2 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    travelMode === "shuttle"
                      ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Bus className="h-4 w-4" aria-hidden="true" />
                  <span>Park + Shuttle</span>
                  <span className="text-[10.5px] font-normal text-[var(--text-muted)]">
                    High clearance
                  </span>
                </button>
              </div>
            </div>

            {/* Flood Condition Switcher */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Flood condition
                </span>
                <span className="text-[11.5px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {floodCondition === "dry"
                    ? "0 cm pockets"
                    : floodCondition === "active"
                      ? "Monsoon + high tide"
                      : "Extreme +2h tide surge"}
                </span>
              </div>
              <div
                role="group"
                aria-label="Flood condition"
                className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--bg-subtle)] p-1"
              >
                {(
                  [
                    { id: "dry", label: "Dry Baseline" },
                    { id: "active", label: "Active Flood" },
                    { id: "peak", label: "Peak Tide (+2h)" },
                  ] as const
                ).map((item) => {
                  const isActive = floodCondition === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFloodCondition(item.id)}
                      aria-pressed={isActive}
                      className={`rounded-md px-2 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer text-center ${
                        isActive
                          ? item.id === "dry"
                            ? "bg-[var(--bg-surface)] text-[var(--risk-safe)] font-semibold shadow-sm"
                            : item.id === "active"
                              ? "bg-[var(--bg-surface)] text-[var(--risk-warning)] font-semibold shadow-sm"
                              : "bg-[var(--bg-surface)] text-[var(--risk-critical)] font-semibold shadow-sm"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Impact contrast bar */}
              <div className="rounded-lg bg-[var(--brand-tint)] px-3 py-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="text-[var(--text-secondary)]">
                  Dry direct:{" "}
                  <strong className="text-[var(--text-primary)]">
                    {dryDirectEta} min
                  </strong>
                </span>
                <span className="text-[var(--text-secondary)]">
                  {floodCondition === "dry"
                    ? "No active flood delay"
                    : `Direct ${activeDirectEta} min vs AI ${activeSafeEta} min`}
                </span>
                {floodCondition !== "dry" && timeSavedMin > 0 ? (
                  <span className="font-semibold text-[var(--risk-safe)]">
                    Saves {timeSavedMin} min
                  </span>
                ) : null}
              </div>
            </div>
          </section>

          {/* Live Demo Action: Report Flooded Street */}
          <section
            aria-label="Live crowd flood report"
            className={`rounded-xl border p-3.5 space-y-2.5 ${
              floodReported
                ? "border-[var(--risk-warning-border)] bg-[var(--risk-warning-bg)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            }`}
          >
            {floodReported ? (
              <>
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="h-4 w-4 text-[var(--risk-warning)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Crowd report verified: 28 cm ponding at{" "}
                      {preset.secondaryDetour.reportedStreetName}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                      Activated {preset.secondaryDetour.title} (+
                      {preset.secondaryDetour.addedMinutes} min, max{" "}
                      {
                        preset.secondaryDetour.maxDepthCmByCondition[
                          floodCondition
                        ]
                      }{" "}
                      cm depth).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearFloodReport}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Flood Report</span>
                </button>
              </>
            ) : (
              <>
                <div className="flex items-start gap-2.5">
                  <Megaphone
                    className="h-4 w-4 text-[var(--brand-primary)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Live Demo: Simulate Resident Flood Report
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Trigger 28 cm ponding at{" "}
                      {preset.secondaryDetour.reportedStreetName} to watch AI reroute dynamically.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReportFlood}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] transition-colors duration-150 cursor-pointer"
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Report Flood on Active Route</span>
                </button>
              </>
            )}
          </section>

          {/* Route Comparison Cards */}
          <section aria-label="Route comparison" className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Route comparison
              </h2>
              <span className="text-xs text-[var(--text-secondary)]">
                Select route to inspect
              </span>
            </div>

            {ROUTE_ORDER.map((routeId) => {
              const option = preset.options[routeId];
              const baseMetrics = option.metricsByCondition[floodCondition];
              const isDetour = floodReported && routeId === "safe";

              const title = isDetour
                ? preset.secondaryDetour.title
                : option.title;
              const subtitle = isDetour
                ? preset.secondaryDetour.subtitle
                : option.subtitle;
              const etaMin = isDetour
                ? baseMetrics.etaMin + preset.secondaryDetour.addedMinutes
                : baseMetrics.etaMin;
              const distanceKm = baseMetrics.distanceKm;
              const maxDepthCm = isDetour
                ? preset.secondaryDetour.maxDepthCmByCondition[floodCondition]
                : baseMetrics.maxDepthCm;

              const passability = getPassabilityStatus(
                routeId,
                maxDepthCm,
                travelMode,
                floodCondition
              );
              const durationHelper = formatDurationHelper(etaMin);
              const isSelected = selectedRouteId === routeId;

              const repairRiskText =
                floodCondition === "dry"
                  ? routeId === "shuttle"
                    ? option.repairRiskTag
                    : "Dry roadbed, normal clearance"
                  : option.repairRiskTag;

              const badgeText =
                routeId === "safe"
                  ? isDetour
                    ? "Live Detour"
                    : floodCondition === "dry"
                      ? "Safe Alternate"
                      : "Recommended"
                  : routeId === "direct"
                    ? floodCondition === "dry"
                      ? "Fastest Dry"
                      : passability.passable
                        ? "High Risk"
                        : "Impassable"
                    : "Dry Bike Hub";

              const badgeClasses =
                routeId === "safe"
                  ? isDetour
                    ? "bg-[var(--brand-tint)] text-[var(--brand-primary)]"
                    : "bg-[var(--risk-safe-bg)] text-[var(--risk-safe)]"
                  : routeId === "direct"
                    ? floodCondition === "dry"
                      ? "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      : "bg-[var(--risk-critical-bg)] text-[var(--risk-critical)]"
                    : "bg-[var(--risk-watch-bg)] text-[var(--risk-watch)]";

              const selectedRing =
                routeId === "direct" && floodCondition !== "dry"
                  ? "border-[var(--risk-critical)] ring-2 ring-[var(--risk-critical)]/20"
                  : routeId === "safe"
                    ? isDetour
                      ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/20"
                      : "border-[var(--risk-safe)] ring-2 ring-[var(--risk-safe)]/20"
                    : "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/20";

              return (
                <button
                  key={routeId}
                  type="button"
                  onClick={() => handleSelectRoute(routeId)}
                  aria-pressed={isSelected}
                  className={`w-full text-left rounded-xl border bg-[var(--bg-surface)] p-3.5 space-y-2.5 transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? selectedRing
                      : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                          {title}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                        {subtitle}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${badgeClasses}`}
                    >
                      {badgeText}
                    </span>
                  </div>

                  {/* Key metrics grid */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)] tabular-nums">
                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        ETA
                      </span>
                      <span className="text-[15px] font-bold text-[var(--text-primary)]">
                        {etaMin} min
                      </span>
                      {durationHelper ? (
                        <span className="block text-[11px] text-[var(--text-secondary)]">
                          {durationHelper}
                        </span>
                      ) : null}
                    </div>

                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Distance
                      </span>
                      <span className="text-[15px] font-bold text-[var(--text-primary)]">
                        {distanceKm.toFixed(1)} km
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Max depth
                      </span>
                      <span
                        className={`text-[15px] font-bold ${
                          maxDepthCm >= 35
                            ? "text-[var(--risk-critical)]"
                            : maxDepthCm >= 20
                              ? "text-[var(--risk-warning)]"
                              : "text-[var(--risk-safe)]"
                        }`}
                      >
                        {maxDepthCm} cm
                      </span>
                    </div>
                  </div>

                  {/* Passability + repair risk flat tinted sub-panel (no nested border) */}
                  <div
                    className={`rounded-lg px-2.5 py-2 space-y-1 text-xs ${
                      passability.passable
                        ? routeId === "shuttle"
                          ? "bg-[var(--brand-tint)]"
                          : "bg-[var(--risk-safe-bg)]"
                        : "bg-[var(--risk-critical-bg)]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {passability.passable ? (
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            routeId === "shuttle"
                              ? "text-[var(--brand-primary)]"
                              : "text-[var(--risk-safe)]"
                          }`}
                          aria-hidden="true"
                        />
                      ) : (
                        <ShieldAlert
                          className="h-3.5 w-3.5 text-[var(--risk-critical)] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={
                          passability.passable
                            ? routeId === "shuttle"
                              ? "text-[var(--brand-primary)]"
                              : "text-[var(--risk-safe)]"
                            : "text-[var(--risk-critical)]"
                        }
                      >
                        {passability.label}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      {repairRiskText}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>
        </aside>

        {/* Right Map & Operational Details Column */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-3.5">
          {/* Interactive Map Card */}
          <section
            aria-label="Interactive flood routing map"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Route
                  className="h-4 w-4 text-[var(--brand-primary)] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {activeDisplayTitle}
                </span>
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    floodCondition === "dry"
                      ? "bg-[var(--risk-safe-bg)] text-[var(--risk-safe)]"
                      : floodCondition === "active"
                        ? "bg-[var(--risk-warning-bg)] text-[var(--risk-warning)]"
                        : "bg-[var(--risk-critical-bg)] text-[var(--risk-critical)]"
                  }`}
                >
                  {conditionLabel}
                </span>
              </div>

              {/* Crisp map legend */}
              <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-1.5 w-4 rounded-full bg-[#0f766e]"
                    aria-hidden="true"
                  />
                  <span>AI Safe</span>
                </span>
                {floodReported ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-1.5 w-4 rounded-full bg-[#0b4f8c]"
                      aria-hidden="true"
                    />
                    <span>Live Detour</span>
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#be123c]"
                    aria-hidden="true"
                  />
                  <span>Flooded Direct</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-1.5 w-4 rounded-full bg-[#b45309]"
                    aria-hidden="true"
                  />
                  <span>Bike + Shuttle</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0b4f8c] text-[9px] font-bold text-white">
                    P
                  </span>
                  <span>Elevated Parking</span>
                </span>
              </div>
            </div>

            <div className="relative h-[420px] sm:h-[500px] lg:h-[540px] w-full">
              <NavigationMap
                preset={preset}
                selectedRouteId={selectedRouteId}
                floodCondition={floodCondition}
                floodReported={floodReported}
                avoidStreetId={avoidStreetId}
                selectedParkingLotId={selectedParkingLotId}
                parkingFocusSeq={parkingFocusSeq}
                onSelectRoute={handleSelectRoute}
                onSelectParkingLot={handleFocusParkingLot}
              />
            </div>

            <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[var(--text-primary)] min-w-0">
                <Droplets
                  className="h-4 w-4 text-[var(--brand-primary)] shrink-0"
                  aria-hidden="true"
                />
                <span>{activeDisplaySummary}</span>
              </div>
              {shuttleHubLot && selectedRouteId === "shuttle" ? (
                <button
                  type="button"
                  onClick={() => handleFocusParkingLot(shuttleHubLot.id)}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer shrink-0"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Focus {shuttleHubLot.name}</span>
                </button>
              ) : null}
            </div>
          </section>

          {/* Bottom Grid: Turn-by-Turn Advisories + Elevated Safe Motorbike Parking */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
            {/* Turn-by-Turn Advisories Card */}
            <section
              aria-label="Turn-by-turn advisories"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-[var(--risk-safe)] shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Turn-by-turn advisories
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isDetourActiveOnSelected
                      ? `${activeMetricsBase.etaMin + preset.secondaryDetour.addedMinutes} min`
                      : `${activeMetricsBase.etaMin} min`}
                  </span>
                </span>
              </div>

              <ol className="space-y-2">
                {activeDisplayAdvisories.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[11px] font-bold text-white shrink-0 tabular-nums">
                      {index + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>

              {(avoidedStreets.length > 0 || crossedStreets.length > 0) && (
                <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                  {avoidedStreets.length > 0 ? (
                    <div className="space-y-1">
                      <span className="block text-[11.5px] font-medium text-[var(--text-secondary)]">
                        Flood hotspots bypassed
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {avoidedStreets.map((street) => (
                          <span
                            key={street.id}
                            className="inline-flex items-center gap-1 rounded-md bg-[var(--risk-safe-bg)] px-2 py-1 text-[11.5px] font-medium text-[var(--risk-safe)]"
                          >
                            <Waves className="h-3 w-3" aria-hidden="true" />
                            <span>{street.shortName}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {crossedStreets.length > 0 ? (
                    <div className="space-y-1">
                      <span className="block text-[11.5px] font-medium text-[var(--text-secondary)]">
                        Flooded corridors crossed
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {crossedStreets.map((street) => (
                          <span
                            key={street.id}
                            className="inline-flex items-center gap-1 rounded-md bg-[var(--risk-critical-bg)] px-2 py-1 text-[11.5px] font-medium text-[var(--risk-critical)]"
                          >
                            <AlertTriangle
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>{street.shortName}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </section>

            {/* Elevated Safe Motorbike Parking Card */}
            <section
              aria-label="Elevated safe motorbike parking"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2
                    className="h-4 w-4 text-[var(--brand-primary)] shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Elevated safe motorbike parking
                  </h2>
                </div>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {SAFE_PARKING_LOTS.length} elevated decks
                </span>
              </div>

              <div className="space-y-1">
                {SAFE_PARKING_LOTS.map((lot) => {
                  const isFocused = selectedParkingLotId === lot.id;
                  const isShuttleHub =
                    preset.options.shuttle.parkingLotId === lot.id;

                  return (
                    <button
                      key={lot.id}
                      type="button"
                      onClick={() => handleFocusParkingLot(lot.id)}
                      className={`w-full text-left py-2.5 px-2.5 rounded-lg transition-colors duration-150 cursor-pointer flex items-start justify-between gap-3 ${
                        isFocused
                          ? "bg-[var(--brand-tint)]"
                          : "hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0 mt-0.5 ${
                            isFocused || isShuttleHub
                              ? "bg-[var(--brand-primary)] text-white"
                              : "bg-[var(--bg-subtle)] text-[var(--brand-primary)]"
                          }`}
                        >
                          P
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                              {lot.name}
                            </span>
                            {lot.covered ? (
                              <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10.5px] font-semibold bg-[var(--risk-safe-bg)] text-[var(--risk-safe)]">
                                Covered
                              </span>
                            ) : null}
                            {isShuttleHub ? (
                              <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10.5px] font-semibold bg-[var(--risk-watch-bg)] text-[var(--risk-watch)]">
                                Shuttle hub
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                            {lot.district}, {lot.nearCorridor}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <span className="block text-xs font-bold text-[var(--brand-primary)]">
                          +{lot.elevationAboveStreetM.toFixed(1)} m
                        </span>
                        <span className="block text-[11.5px] font-semibold text-[var(--risk-safe)]">
                          {lot.availableSlots}/{lot.totalSlots} open
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          {lot.rateVnd}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
