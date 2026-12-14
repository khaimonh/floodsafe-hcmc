"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  Bus,
  Car,
  CheckCircle2,
  MapPin,
  Navigation,
  RotateCcw,
  ShieldAlert,
  Waves,
  X,
} from "lucide-react";
import { FloodDepthGauge } from "@/components/FloodDepthGauge";
import { FloodChatWidget } from "@/components/FloodChatWidget";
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
      <div className="h-full min-h-[420px] lg:min-h-0 w-full bg-[var(--paper-recessed)] flex flex-col items-center justify-center gap-2 text-sm text-[var(--ink-secondary)]">
        <Navigation
          className="h-5 w-5 text-[var(--shell-indigo)] animate-pulse"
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
  badge: string;
  label: string;
} {
  if (optionId === "shuttle") {
    if (floodCondition === "dry") {
      return {
        passable: true,
        badge: "Passable",
        label: "Dry bike leg + high-clearance shuttle",
      };
    }
    return {
      passable: true,
      badge: "Passable",
      label: `Bike leg ${maxDepthCm} cm, shuttle clears 45 cm`,
    };
  }

  if (travelMode === "car") {
    const passable = maxDepthCm <= 35;
    return {
      passable,
      badge: passable ? "Passable" : "Stall Risk",
      label: passable
        ? "Passable for Car (35 cm max)"
        : `Impassable for Car (${maxDepthCm} cm exceeds 35 cm limit)`,
    };
  }

  const passable = maxDepthCm < 20;
  return {
    passable,
    badge: passable ? "Passable" : "Stall Risk",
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

  const directMetrics = preset.options.direct.metricsByCondition[floodCondition];
  const activeOption = preset.options[selectedRouteId];
  const isDetourActiveOnSelected = floodReported && selectedRouteId === "safe";
  const activeMetricsBase = activeOption.metricsByCondition[floodCondition];
  const activeEtaMin = isDetourActiveOnSelected
    ? activeMetricsBase.etaMin + preset.secondaryDetour.addedMinutes
    : activeMetricsBase.etaMin;
  const activeMaxDepthCm = isDetourActiveOnSelected
    ? preset.secondaryDetour.maxDepthCmByCondition[floodCondition]
    : activeMetricsBase.maxDepthCm;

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

  const timeDeltaSavedMin = Math.max(0, directMetrics.etaMin - activeEtaMin);

  const modeClearanceSummary =
    travelMode === "motorbike"
      ? "20 cm bike exhaust limit"
      : travelMode === "car"
        ? "35 cm sedan intake limit"
        : "45 cm shuttle clearance";

  const modeRiskSummary =
    floodCondition === "dry"
      ? "Dry roadbed baseline"
      : selectedRouteId === "direct"
        ? "1-3M VND repair risk exposed"
        : "1-3M VND repair risk avoided";

  const shuttleHubLot = SAFE_PARKING_LOTS.find(
    (lot) => lot.id === preset.options.shuttle.parkingLotId
  );

  return (
    <div className="w-full flex-1 flex flex-col lg:h-[calc(100vh-48px)] lg:grid lg:grid-cols-[460px_minmax(0,1fr)] lg:overflow-hidden bg-[var(--paper-ground)]">
      {/* Left Docked Route Planner */}
      <aside
        aria-label="Flood-aware route planner"
        className="border-b lg:border-b-0 lg:border-r border-[var(--rule-strong)] bg-[var(--paper-ground)] lg:h-full lg:overflow-y-auto panel-scroll flex flex-col"
      >
        {activeAvoidMatch ? (
          <div
            role="status"
            className="border-b border-[var(--risk-warning-border)] bg-[var(--risk-warning-bg)] px-4 py-3 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <ShieldAlert
                className="h-4 w-4 text-[var(--risk-warning)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                  {activeAvoidMatch.bannerTitle}
                </p>
                <p className="text-[11.5px] text-[var(--ink-secondary)] mt-0.5 leading-snug">
                  {activeAvoidMatch.street
                    ? `${activeAvoidMatch.street.district}, elevation ${activeAvoidMatch.street.elevationM.toFixed(1)} m, delay ${activeAvoidMatch.street.commuteDelayRange}`
                    : "Corridor pre-selected from flood advisory link."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissedAvoidParam(avoidParam)}
              aria-label="Dismiss flood hazard highlight"
              className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--risk-warning-border)] bg-[var(--paper-sheet)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] transition-colors duration-150 cursor-pointer shrink-0"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        ) : null}

        {/* Band 1: Corridor, Vehicle Mode & Flood Condition */}
        <section
          aria-label="Corridor, vehicle mode, and flood condition"
          className="bg-[var(--paper-sheet)] border-b border-[var(--rule-hairline)] p-4 space-y-3.5"
        >
          <div>
            <h1 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Flood-Aware Navigation
            </h1>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Compare dry commutes against tidal detours and elevated shuttle hubs across HCMC.
            </p>
          </div>

          {/* Commute Preset Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="commute-preset-select"
              className="block text-xs font-semibold text-[var(--ink-primary)]"
            >
              Commute Corridor
            </label>
            <select
              id="commute-preset-select"
              value={preset.id}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full rounded-[3px] border border-[var(--rule-strong)] bg-[var(--paper-ground)] px-2.5 py-2 text-[13px] font-medium text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-[var(--shell-indigo)] cursor-pointer"
            >
              {COMMUTE_PRESETS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <div className="rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-ground)] px-2.5 py-2 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--ink-primary)] font-medium">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-[#102a43] font-mono text-[10px] font-bold text-[#fcfaf5] shrink-0">
                  A
                </span>
                <span className="truncate">{preset.originLabel}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-[var(--ink-secondary)] shrink-0"
                  aria-hidden="true"
                />
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-[#0b5e57] font-mono text-[10px] font-bold text-[#fcfaf5] shrink-0">
                  B
                </span>
                <span className="truncate">{preset.destinationLabel}</span>
              </div>
              <p className="text-[11.5px] text-[var(--ink-secondary)] mt-1">
                {preset.corridorSummary}
              </p>
            </div>
          </div>

          {/* Segmented Travel Mode */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                Travel Mode
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                {modeClearanceSummary}
              </span>
            </div>
            <div
              role="group"
              aria-label="Travel mode"
              className="grid grid-cols-3 gap-0.5 rounded-[3px] border border-[var(--rule-strong)] bg-[var(--paper-recessed)] p-0.5"
            >
              <button
                type="button"
                onClick={() => handleTravelModeChange("motorbike")}
                aria-pressed={travelMode === "motorbike"}
                className={`inline-flex flex-col items-center justify-center gap-0.5 rounded-[2px] px-2 py-1.5 text-xs transition-colors duration-150 cursor-pointer ${
                  travelMode === "motorbike"
                    ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                    : "text-[var(--ink-primary)] hover:bg-[var(--paper-sheet)]"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Bike className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Motorbike</span>
                </span>
                <span
                  className={`font-mono text-[10.5px] tabular-nums ${
                    travelMode === "motorbike"
                      ? "text-[var(--shell-muted)]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  20 cm
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleTravelModeChange("car")}
                aria-pressed={travelMode === "car"}
                className={`inline-flex flex-col items-center justify-center gap-0.5 rounded-[2px] px-2 py-1.5 text-xs transition-colors duration-150 cursor-pointer ${
                  travelMode === "car"
                    ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                    : "text-[var(--ink-primary)] hover:bg-[var(--paper-sheet)]"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Car className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Car</span>
                </span>
                <span
                  className={`font-mono text-[10.5px] tabular-nums ${
                    travelMode === "car"
                      ? "text-[var(--shell-muted)]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  35 cm
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleTravelModeChange("shuttle")}
                aria-pressed={travelMode === "shuttle"}
                className={`inline-flex flex-col items-center justify-center gap-0.5 rounded-[2px] px-2 py-1.5 text-xs transition-colors duration-150 cursor-pointer ${
                  travelMode === "shuttle"
                    ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                    : "text-[var(--ink-primary)] hover:bg-[var(--paper-sheet)]"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Bus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Park + Shuttle</span>
                </span>
                <span
                  className={`font-mono text-[10.5px] tabular-nums ${
                    travelMode === "shuttle"
                      ? "text-[var(--shell-muted)]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  45 cm
                </span>
              </button>
            </div>
          </div>

          {/* Segmented Flood Condition */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                Flood Condition
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                {floodCondition === "dry"
                  ? "0 cm pockets"
                  : floodCondition === "active"
                    ? "Monsoon + high tide"
                    : "Extreme +2h surge"}
              </span>
            </div>
            <div
              role="group"
              aria-label="Flood condition"
              className="grid grid-cols-3 gap-0.5 rounded-[3px] border border-[var(--rule-strong)] bg-[var(--paper-recessed)] p-0.5"
            >
              {(
                [
                  { id: "dry", label: "Dry Baseline" },
                  { id: "active", label: "Active Flood" },
                  { id: "peak", label: "Peak Tide +2h" },
                ] as const
              ).map((item) => {
                const isActive = floodCondition === item.id;
                const activeClasses =
                  item.id === "dry"
                    ? "bg-[var(--risk-safe)] text-[var(--paper-sheet)] font-semibold"
                    : item.id === "active"
                      ? "bg-[var(--risk-warning)] text-[var(--paper-sheet)] font-semibold"
                      : "bg-[var(--risk-critical)] text-[var(--paper-sheet)] font-semibold";

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFloodCondition(item.id)}
                    aria-pressed={isActive}
                    className={`rounded-[2px] px-1.5 py-2 text-[11.5px] transition-colors duration-150 cursor-pointer text-center whitespace-nowrap ${
                      isActive
                        ? activeClasses
                        : "text-[var(--ink-primary)] hover:bg-[var(--paper-sheet)]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 2: Route Comparison Ledger + Comparative FloodDepthGauge */}
        <section
          aria-label="Route comparison ledger"
          className="border-b border-[var(--rule-hairline)] p-4 space-y-3 bg-[var(--paper-ground)]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              Route Comparison
            </h2>
            <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
              Direct dry {preset.options.direct.metricsByCondition.dry.etaMin} min
            </span>
          </div>

          {/* Comparative FloodDepthGauge + Mode-Clearance Summary */}
          <div className="rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <FloodDepthGauge
              depthCm={activeMaxDepthCm}
              secondaryDepthCm={
                selectedRouteId === "direct"
                  ? undefined
                  : directMetrics.maxDepthCm
              }
              primaryLabel={selectedRouteId === "direct" ? "Direct" : "Selected"}
              secondaryLabel="Direct"
              compact
            />

            <div className="flex-1 min-w-0 space-y-2 text-xs">
              <div>
                <p className="font-semibold text-[var(--ink-primary)] leading-snug">
                  {modeClearanceSummary}
                </p>
                <p
                  className={`mt-0.5 text-[11.5px] font-medium leading-snug ${
                    floodCondition !== "dry" && selectedRouteId === "direct"
                      ? "text-[var(--risk-critical)]"
                      : "text-[var(--risk-safe)]"
                  }`}
                >
                  {modeRiskSummary}
                </p>
              </div>

              {floodCondition !== "dry" ? (
                <div className="pt-2 border-t border-[var(--rule-hairline)] font-mono text-[11px] tabular-nums space-y-0.5 text-[var(--ink-secondary)]">
                  <div>
                    Active depth:{" "}
                    <strong className="text-[var(--ink-primary)]">
                      {activeMaxDepthCm} cm
                    </strong>
                  </div>
                  {selectedRouteId !== "direct" && timeDeltaSavedMin > 0 ? (
                    <div className="text-[var(--risk-safe)] font-semibold">
                      Saves {timeDeltaSavedMin} min vs Direct
                    </div>
                  ) : (
                    <div>Direct ETA: {directMetrics.etaMin} min</div>
                  )}
                </div>
              ) : (
                <div className="pt-2 border-t border-[var(--rule-hairline)] font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                  0 cm flood depth on all corridors
                </div>
              )}
            </div>
          </div>

          {/* 3 Hairline-Divided Selectable Route Rows */}
          <div className="space-y-2">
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

              const depthTextClass =
                maxDepthCm >= 35
                  ? "text-[var(--risk-critical)]"
                  : maxDepthCm >= 20
                    ? "text-[var(--risk-warning)]"
                    : maxDepthCm >= 10
                      ? "text-[var(--risk-watch)]"
                      : "text-[var(--risk-safe)]";

              const selectedRowStyle =
                routeId === "direct" && floodCondition !== "dry"
                  ? "border-[var(--risk-critical)] bg-[var(--risk-critical-bg)]"
                  : routeId === "safe"
                    ? isDetour
                      ? "border-[var(--tide-blue)] bg-[var(--tide-blue-bg)]"
                      : "border-[var(--risk-safe)] bg-[var(--risk-safe-bg)]"
                    : "border-[var(--tide-blue)] bg-[var(--tide-blue-bg)]";

              const badgeStyle = !passability.passable
                ? "border-[var(--risk-critical-border)] bg-[var(--paper-sheet)] text-[var(--risk-critical)]"
                : routeId === "shuttle" || isDetour
                  ? "border-[var(--tide-blue-border)] bg-[var(--paper-sheet)] text-[var(--tide-blue)]"
                  : "border-[var(--risk-safe-border)] bg-[var(--paper-sheet)] text-[var(--risk-safe)]";

              return (
                <button
                  key={routeId}
                  type="button"
                  onClick={() => handleSelectRoute(routeId)}
                  aria-pressed={isSelected}
                  className={`w-full text-left rounded-[3px] border p-3 transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? selectedRowStyle
                      : "border-[var(--rule-hairline)] bg-[var(--paper-sheet)] hover:border-[var(--rule-strong)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                        {title}
                      </span>
                      <span className="block text-[11.5px] text-[var(--ink-secondary)] mt-0.5 line-clamp-2">
                        {subtitle}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${badgeStyle}`}
                    >
                      {passability.passable ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span>{passability.badge}</span>
                    </span>
                  </div>

                  {/* Monumental ETA + Distance + Max Depth ledger line */}
                  <div className="mt-2.5 pt-2 border-t border-[var(--rule-hairline)] flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-[22px] font-bold leading-none tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums">
                        {etaMin} min
                      </span>
                      {durationHelper ? (
                        <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                          ({durationHelper})
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-baseline gap-3 font-mono text-xs tabular-nums shrink-0">
                      <span className="text-[var(--ink-secondary)]">
                        {distanceKm.toFixed(1)} km
                      </span>
                      <span className={`font-semibold ${depthTextClass}`}>
                        {maxDepthCm} cm
                      </span>
                    </div>
                  </div>

                  {/* Flat inline passability & repair risk line (zero nested boxes) */}
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11.5px]">
                    <span className="text-[var(--ink-secondary)]">
                      {passability.label}
                    </span>
                    <span
                      className={`font-medium ${
                        passability.passable
                          ? "text-[var(--ink-primary)]"
                          : "text-[var(--risk-critical)]"
                      }`}
                    >
                      {repairRiskText}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Band 3: Live Crowd Flood Report */}
        <section
          aria-label="Live crowd flood report"
          className="border-b border-[var(--rule-hairline)] bg-[var(--paper-recessed)] px-4 py-5"
        >
          {floodReported ? (
            <div className="space-y-3">
              <div
                role="status"
                className="rounded-[3px] border border-[var(--tide-blue-border)] bg-[var(--paper-sheet)] px-3 py-2.5 text-xs space-y-1"
              >
                <div className="flex items-center gap-1.5 font-semibold text-[var(--risk-critical)]">
                  <AlertTriangle
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    28 cm ponding reported at{" "}
                    {preset.secondaryDetour.reportedStreetName}
                  </span>
                </div>
                <p className="text-[var(--ink-secondary)] font-mono text-[11px] tabular-nums">
                  {preset.secondaryDetour.title} active (+
                  {preset.secondaryDetour.addedMinutes} min, max{" "}
                  {preset.secondaryDetour.maxDepthCmByCondition[floodCondition]}{" "}
                  cm depth)
                </p>
              </div>

              <button
                type="button"
                onClick={handleClearFloodReport}
                className="w-full inline-flex items-center justify-center gap-2 rounded-[3px] border border-[var(--rule-strong)] bg-[var(--paper-sheet)] px-4 py-2.5 text-[13px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--paper-ground)] transition-colors duration-150 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Live Flood Report</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                Simulate a live 28 cm resident ponding report at{" "}
                <strong className="font-semibold text-[var(--ink-primary)]">
                  {preset.secondaryDetour.reportedStreetName}
                </strong>{" "}
                to activate the elevated bypass detour.
              </p>

              <button
                type="button"
                onClick={handleReportFlood}
                className="w-full inline-flex items-center justify-center gap-2 rounded-[3px] border border-[#081726] bg-[var(--shell-indigo)] px-4 py-3 text-[13px] font-semibold text-[var(--shell-ink)] hover:bg-[var(--shell-indigo-hover)] transition-colors duration-150 cursor-pointer"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Report Flood on Active Route</span>
              </button>
            </div>
          )}
        </section>

        {/* Band 4: Turn-by-Turn Advisories & Elevated Safe Motorbike Parking Index */}
        <section
          aria-label="Turn-by-turn advisories and elevated parking index"
          className="p-4 space-y-5 bg-[var(--paper-ground)]"
        >
          {/* Advisories */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                Turn-by-Turn Advisories
              </h2>
              <span className="font-mono text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
                {activeEtaMin} min
              </span>
            </div>

            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              <strong className="font-semibold text-[var(--ink-primary)]">
                {activeDisplayTitle}:
              </strong>{" "}
              {activeDisplaySummary}
            </p>

            <ol className="rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] divide-y divide-[var(--rule-hairline)]">
              {activeDisplayAdvisories.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 px-3 py-2.5 text-xs text-[var(--ink-primary)]"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-[2px] bg-[var(--shell-indigo)] font-mono text-[11px] font-bold text-[var(--shell-ink)] shrink-0 tabular-nums">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>

            {(avoidedStreets.length > 0 || crossedStreets.length > 0) && (
              <div className="space-y-1.5 pt-1">
                {avoidedStreets.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      Bypassed:
                    </span>
                    {avoidedStreets.map((street) => (
                      <span
                        key={street.id}
                        className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--risk-safe-border)] bg-[var(--risk-safe-bg)] px-1.5 py-0.5 font-medium text-[var(--risk-safe)]"
                      >
                        <Waves className="h-3 w-3" aria-hidden="true" />
                        <span>{street.shortName}</span>
                      </span>
                    ))}
                  </div>
                ) : null}

                {crossedStreets.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      Flooded crossings:
                    </span>
                    {crossedStreets.map((street) => (
                      <span
                        key={street.id}
                        className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--risk-critical-border)] bg-[var(--risk-critical-bg)] px-1.5 py-0.5 font-medium text-[var(--risk-critical)]"
                      >
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        <span>{street.shortName}</span>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            )}

            {shuttleHubLot && selectedRouteId === "shuttle" ? (
              <button
                type="button"
                onClick={() => handleFocusParkingLot(shuttleHubLot.id)}
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--tide-blue-border)] bg-[var(--tide-blue-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--tide-blue)] hover:bg-[var(--paper-sheet)] transition-colors duration-150 cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Focus {shuttleHubLot.name}</span>
              </button>
            ) : null}
          </div>

          <hr className="border-0 border-t border-[var(--rule-hairline)]" />

          {/* Elevated Safe Motorbike Parking Index */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                Elevated Safe Motorbike Parking
              </h2>
              <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                {SAFE_PARKING_LOTS.length} decks
              </span>
            </div>

            <div className="rounded-[3px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] divide-y divide-[var(--rule-hairline)] overflow-hidden">
              {SAFE_PARKING_LOTS.map((lot) => {
                const isFocused = selectedParkingLotId === lot.id;
                const isShuttleHub =
                  preset.options.shuttle.parkingLotId === lot.id;

                return (
                  <button
                    key={lot.id}
                    type="button"
                    onClick={() => handleFocusParkingLot(lot.id)}
                    className={`w-full text-left px-3 py-2.5 transition-colors duration-150 cursor-pointer flex items-start justify-between gap-3 ${
                      isFocused
                        ? "bg-[var(--tide-blue-bg)]"
                        : "hover:bg-[var(--paper-recessed)]"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-[2px] font-mono text-[11px] font-bold shrink-0 mt-0.5 ${
                          isFocused || isShuttleHub
                            ? "bg-[#102a43] text-[#fcfaf5]"
                            : "border border-[var(--rule-strong)] bg-[var(--paper-recessed)] text-[#102a43]"
                        }`}
                      >
                        P
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                            {lot.name}
                          </span>
                          {isShuttleHub ? (
                            <span className="inline-flex items-center rounded-[2px] border border-[var(--risk-watch-border)] bg-[var(--risk-watch-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--risk-watch)]">
                              Shuttle hub
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
                          {lot.district}, {lot.nearCorridor}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <span className="block text-xs font-bold text-[var(--tide-blue)]">
                        +{lot.elevationAboveStreetM.toFixed(1)} m
                      </span>
                      <span className="block text-[11px] font-semibold text-[var(--risk-safe)]">
                        {lot.availableSlots}/{lot.totalSlots}
                      </span>
                      <span className="block text-[10.5px] text-[var(--ink-secondary)]">
                        {lot.rateVnd}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </aside>

      {/* Right Edge-to-Edge Interactive HCMC Route Map */}
      <section
        aria-label="Interactive flood routing map"
        className="relative h-[420px] sm:h-[480px] lg:h-full w-full min-w-0 bg-[var(--paper-recessed)]"
      >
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

        {/* Compact Floating Bottom-Left Daylight Legend */}
        <div
          aria-label="Map route and flood legend"
          className="pointer-events-auto absolute bottom-7 left-3 right-[66px] sm:right-auto z-[1010] rounded-[3px] border border-[var(--rule-strong)] bg-[var(--paper-sheet)]/95 px-3 py-2 text-[11px] text-[var(--ink-primary)] shadow-[0_2px_8px_rgba(16,42,67,0.14)]"
        >
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-[3px] w-4 bg-[#0b5e57]"
                aria-hidden="true"
              />
              <span>Safe Route</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-0 w-4 border-t-2 border-dashed border-[#a6132f]"
                aria-hidden="true"
              />
              <span>Flooded Direct</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-[3px] w-4 bg-[#16598f]"
                aria-hidden="true"
              />
              <span>Shuttle / Detour</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-[#102a43] font-mono text-[9.5px] font-bold text-[#fcfaf5]"
                aria-hidden="true"
              >
                P
              </span>
              <span>Elevated P</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-[2px] border border-[#a6132f] bg-[#a3300d]/25"
                aria-hidden="true"
              />
              <span className="font-mono tabular-nums">20+ cm Zones</span>
            </span>
          </div>
        </div>

        <FloodChatWidget positionClassName="bottom-7 right-3 z-[1025]" />
      </section>
    </div>
  );
}
