"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Home,
  MapPin,
  Navigation,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import {
  computeStreetForecast,
  FORECAST_SCENARIOS,
  HCMC_STREETS,
  RESIDENT_PROFILE,
  RISK_META,
  type ForecastParams,
  type RiskLevel,
  type TimeHorizonHours,
} from "@/data/hcmcFloodData";
import { FloodDepthGauge } from "./FloodDepthGauge";
import { FloodChatWidget } from "./FloodChatWidget";
import { ForecastTimelineChart } from "./ForecastTimelineChart";

const ForecastMap = dynamic(
  () => import("./ForecastMap").then((mod) => mod.ForecastMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-[var(--paper-recessed)] text-sm text-[var(--ink-secondary)]">
        <MapPin
          className="h-5 w-5 text-[var(--shell-indigo)]"
          aria-hidden="true"
        />
        <span>Loading Ho Chi Minh City flood corridors...</span>
      </div>
    ),
  }
);

const DEFAULT_SCENARIO = FORECAST_SCENARIOS[1];
const DEFAULT_HORIZON: TimeHorizonHours = 2;

const HORIZON_OPTIONS: Array<{ value: TimeHorizonHours; label: string }> = [
  { value: 0, label: "Now" },
  { value: 1, label: "+1h" },
  { value: 2, label: "+2h" },
  { value: 3, label: "+3h" },
  { value: 6, label: "+6h" },
];

const SEVERITY_KEY: Array<{ level: RiskLevel; label: string }> = [
  { level: "safe", label: "Safe <10" },
  { level: "watch", label: "Watch 10-19" },
  { level: "warning", label: "Bike 20-34" },
  { level: "critical", label: "Critical 35+ cm" },
];

type TableFilter = "all" | "bike" | "critical";

const PROTECTION_CHECKLIST = [
  {
    id: "electronics",
    label: "Elevate electronics >40 cm",
  },
  {
    id: "barrier",
    label: "Deploy doorway barrier",
  },
  {
    id: "lotte-deck",
    label: "Park bike at Lotte D7 elevated deck",
  },
] as const;

function formatOnset(minutesToFlood: number | null): string {
  if (minutesToFlood === null) return "Clear";
  if (minutesToFlood === 0) return "Now";
  return `+${minutesToFlood}m`;
}

export function ForecastDashboard() {
  const [rainfallMmHr, setRainfallMmHr] = useState<number>(
    DEFAULT_SCENARIO.rainfallMmHr
  );
  const [tideMeters, setTideMeters] = useState<number>(
    DEFAULT_SCENARIO.tideMeters
  );
  const [drainLoadPct, setDrainLoadPct] = useState<number>(
    DEFAULT_SCENARIO.drainLoadPct
  );
  const [horizonHours, setHorizonHours] =
    useState<TimeHorizonHours>(DEFAULT_HORIZON);
  const [selectedStreetId, setSelectedStreetId] = useState<string>(
    RESIDENT_PROFILE.homeStreetId
  );
  const [focusPanTrigger, setFocusPanTrigger] = useState<number>(0);
  const [tableFilter, setTableFilter] = useState<TableFilter>("all");
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    electronics: false,
    barrier: false,
    "lotte-deck": false,
  });

  const params: ForecastParams = useMemo(
    () => ({
      rainfallMmHr,
      tideMeters,
      drainLoadPct,
      horizonHours,
    }),
    [rainfallMmHr, tideMeters, drainLoadPct, horizonHours]
  );

  const activeScenario = useMemo(
    () =>
      FORECAST_SCENARIOS.find(
        (scenario) =>
          scenario.rainfallMmHr === rainfallMmHr &&
          Math.abs(scenario.tideMeters - tideMeters) < 0.005 &&
          scenario.drainLoadPct === drainLoadPct
      ) ?? null,
    [rainfallMmHr, tideMeters, drainLoadPct]
  );

  const isDefaultState =
    activeScenario?.id === DEFAULT_SCENARIO.id &&
    horizonHours === DEFAULT_HORIZON;

  const forecasts = useMemo(
    () => HCMC_STREETS.map((street) => computeStreetForecast(street, params)),
    [params]
  );

  const rankedForecasts = useMemo(() => {
    return [...forecasts].sort((a, b) => {
      if (b.predictedDepthCm !== a.predictedDepthCm) {
        return b.predictedDepthCm - a.predictedDepthCm;
      }
      if (b.probabilityPct !== a.probabilityPct) {
        return b.probabilityPct - a.probabilityPct;
      }
      return b.street.historicalEventsPerYear - a.street.historicalEventsPerYear;
    });
  }, [forecasts]);

  const filteredForecasts = useMemo(() => {
    if (tableFilter === "bike") {
      return rankedForecasts.filter((f) => f.exceedsBikeLimit);
    }
    if (tableFilter === "critical") {
      return rankedForecasts.filter((f) => f.riskLevel === "critical");
    }
    return rankedForecasts;
  }, [rankedForecasts, tableFilter]);

  const homeForecast = useMemo(
    () =>
      forecasts.find((f) => f.street.id === RESIDENT_PROFILE.homeStreetId) ??
      forecasts[0],
    [forecasts]
  );

  const selectedForecast = useMemo(
    () =>
      forecasts.find((f) => f.street.id === selectedStreetId) ?? homeForecast,
    [forecasts, selectedStreetId, homeForecast]
  );

  const criticalCount = useMemo(
    () => forecasts.filter((f) => f.riskLevel === "critical").length,
    [forecasts]
  );

  const bikeRiskCount = useMemo(
    () => forecasts.filter((f) => f.exceedsBikeLimit).length,
    [forecasts]
  );

  const horizonLabel =
    HORIZON_OPTIONS.find((opt) => opt.value === horizonHours)?.label ?? "+2h";

  const completedChecklistCount = PROTECTION_CHECKLIST.filter(
    (item) => checkedItems[item.id]
  ).length;

  function applyScenario(scenarioId: (typeof FORECAST_SCENARIOS)[number]["id"]) {
    const found = FORECAST_SCENARIOS.find((s) => s.id === scenarioId);
    if (!found) return;
    setRainfallMmHr(found.rainfallMmHr);
    setTideMeters(found.tideMeters);
    setDrainLoadPct(found.drainLoadPct);
  }

  function handleResetDefaults() {
    applyScenario(DEFAULT_SCENARIO.id);
    setHorizonHours(DEFAULT_HORIZON);
  }

  function handleSelectFromMap(streetId: string) {
    setSelectedStreetId(streetId);
  }

  function handleSelectFromList(streetId: string) {
    setSelectedStreetId(streetId);
    setFocusPanTrigger((count) => count + 1);
  }

  function toggleChecklistItem(id: string) {
    setCheckedItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  const homeRiskMeta = RISK_META[homeForecast.riskLevel];
  const selectedRiskMeta = RISK_META[selectedForecast.riskLevel];
  const bikeDeltaCm =
    homeForecast.predictedDepthCm - RESIDENT_PROFILE.motorbikeSafeDepthCm;
  const entryDeltaCm =
    homeForecast.predictedDepthCm - RESIDENT_PROFILE.homeEntryDepthCm;

  return (
    <div className="w-full lg:h-[calc(100vh-48px)] lg:grid lg:grid-cols-[minmax(0,1fr)_460px] lg:overflow-hidden">
      <h1 className="sr-only">AI Flood Forecast for Ho Chi Minh City</h1>

      {/* LEFT COLUMN: Edge-to-edge Leaflet Map with Daylight Floating HUD Strips */}
      <div className="flex flex-col lg:h-full min-w-0">
        <div className="relative h-[420px] sm:h-[500px] lg:h-full w-full min-w-0 bg-[var(--paper-recessed)]">
          <ForecastMap
            forecasts={forecasts}
            selectedStreetId={selectedStreetId}
            onSelectStreet={handleSelectFromMap}
            focusPanTrigger={focusPanTrigger}
          />

          {/* Top Floating Control Bar */}
          <section
            aria-label="Scenario presets, time horizon, and summary telemetry"
            className="absolute top-2.5 left-2.5 right-[52px] z-[1010] bg-[var(--paper-sheet)]/95 border border-[var(--rule-strong)] rounded-[3px] px-2.5 py-1.5"
          >
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {/* Scenario Presets */}
              <div
                role="group"
                aria-label="Flood scenario presets"
                className="inline-flex flex-wrap items-center gap-0.5 rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-ground)] p-0.5"
              >
                {FORECAST_SCENARIOS.map((scenario) => {
                  const isActive = activeScenario?.id === scenario.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => applyScenario(scenario.id)}
                      className={`px-2 py-1 rounded-[2px] text-[11.5px] leading-none transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] font-medium"
                      }`}
                    >
                      {scenario.label}
                    </button>
                  );
                })}
              </div>

              {/* Time Horizon Selector */}
              <div
                role="group"
                aria-label="Forecast time horizon"
                className="inline-flex items-center gap-0.5 rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-ground)] p-0.5 font-mono text-[11.5px] tabular-nums"
              >
                {HORIZON_OPTIONS.map((option) => {
                  const isActive = horizonHours === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setHorizonHours(option.value)}
                      className={`px-2 py-1 rounded-[2px] leading-none transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] font-medium"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Live Summary Counters */}
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] tabular-nums">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--ink-secondary)]">Critical</span>
                <strong
                  className={
                    criticalCount > 0
                      ? "text-[var(--risk-critical)]"
                      : "text-[var(--risk-safe)]"
                  }
                >
                  {criticalCount}/10
                </strong>
              </div>

              <span
                className="h-3.5 w-px bg-[var(--rule-hairline)]"
                aria-hidden="true"
              />

              <div className="flex items-center gap-1.5">
                <span className="text-[var(--ink-secondary)]">Bike Risk</span>
                <strong
                  className={
                    bikeRiskCount > 0
                      ? "text-[var(--risk-warning)]"
                      : "text-[var(--risk-safe)]"
                  }
                >
                  {bikeRiskCount}/10
                </strong>
              </div>

              <span
                className="h-3.5 w-px bg-[var(--rule-hairline)]"
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={() =>
                  handleSelectFromList(RESIDENT_PROFILE.homeStreetId)
                }
                title="Focus District 7 home corridor on map"
                className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-ground)] px-1.5 py-0.5 text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] transition-colors duration-150 cursor-pointer"
              >
                <Home
                  className="h-3 w-3 text-[var(--shell-indigo)] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[var(--ink-secondary)]">D7 Home</span>
                <strong style={{ color: homeRiskMeta.hex }}>
                  {homeForecast.predictedDepthCm} cm
                </strong>
              </button>
            </div>
          </div>
        </section>

          {/* Bottom Floating Driver Simulator & Legend Strip */}
          <section
            aria-label="Driver simulator and severity legend"
            className="absolute bottom-7 left-2.5 right-[62px] z-[1010] bg-[var(--paper-sheet)]/95 border border-[var(--rule-strong)] rounded-[3px]"
          >
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-2.5 py-1.5">
            {/* 4-Tier Severity Key */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-[var(--ink-secondary)]">
              {SEVERITY_KEY.map((tier) => {
                const meta = RISK_META[tier.level];
                return (
                  <span
                    key={tier.level}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-[1px] shrink-0"
                      style={{ backgroundColor: meta.hex }}
                      aria-hidden="true"
                    />
                    <span>{tier.label}</span>
                  </span>
                );
              })}
            </div>

            {/* Simulator Toggle + Reset */}
            <div className="flex items-center gap-2 ml-auto">
              {!controlsOpen ? (
                <div className="hidden md:flex items-center gap-2 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)] mr-1">
                  <span>Rain {rainfallMmHr} mm/h</span>
                  <span
                    className="h-3 w-px bg-[var(--rule-hairline)]"
                    aria-hidden="true"
                  />
                  <span>Tide {tideMeters.toFixed(2)} m</span>
                  <span
                    className="h-3 w-px bg-[var(--rule-hairline)]"
                    aria-hidden="true"
                  />
                  <span>Drains {drainLoadPct}%</span>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleResetDefaults}
                disabled={isDefaultState}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-ground)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] disabled:opacity-45 disabled:cursor-default transition-colors duration-150 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                aria-expanded={controlsOpen}
                onClick={() => setControlsOpen((open) => !open)}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--shell-indigo)] bg-[var(--shell-indigo)] px-2 py-1 text-[11px] font-semibold text-[var(--shell-ink)] hover:bg-[var(--shell-indigo-hover)] transition-colors duration-150 cursor-pointer"
              >
                <SlidersHorizontal
                  className="h-3 w-3 shrink-0"
                  aria-hidden="true"
                />
                <span>{controlsOpen ? "Hide Controls" : "Show Controls"}</span>
                {controlsOpen ? (
                  <ChevronDown className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {controlsOpen ? (
            <div className="hidden sm:grid border-t border-[var(--rule-hairline)] px-2.5 py-2 sm:grid-cols-3 gap-x-4 gap-y-2">
              {/* Rainfall Slider */}
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <label
                    htmlFor="slider-rainfall"
                    className="text-[11.5px] font-semibold text-[var(--ink-primary)]"
                  >
                    Rain
                  </label>
                  <span className="font-mono text-[11.5px] font-semibold text-[var(--tide-blue)] tabular-nums">
                    {rainfallMmHr} mm/h
                  </span>
                </div>
                <input
                  id="slider-rainfall"
                  type="range"
                  min={0}
                  max={120}
                  step={1}
                  value={rainfallMmHr}
                  onChange={(e) => setRainfallMmHr(Number(e.target.value))}
                  className="civic-slider w-full h-1.5"
                />
                <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                  <span>0</span>
                  <span>120 mm/h</span>
                </div>
              </div>

              {/* Saigon River Tide Slider */}
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <label
                    htmlFor="slider-tide"
                    className="text-[11.5px] font-semibold text-[var(--ink-primary)]"
                  >
                    Tide
                  </label>
                  <span className="font-mono text-[11.5px] font-semibold text-[var(--risk-safe)] tabular-nums">
                    {tideMeters.toFixed(2)} m
                  </span>
                </div>
                <input
                  id="slider-tide"
                  type="range"
                  min={0.9}
                  max={1.85}
                  step={0.01}
                  value={tideMeters}
                  onChange={(e) => setTideMeters(Number(e.target.value))}
                  className="civic-slider w-full h-1.5"
                />
                <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                  <span>0.90</span>
                  <span>1.85 m</span>
                </div>
              </div>

              {/* Drainage Blockage Slider */}
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <label
                    htmlFor="slider-drainage"
                    className="text-[11.5px] font-semibold text-[var(--ink-primary)]"
                  >
                    Drains
                  </label>
                  <span className="font-mono text-[11.5px] font-semibold text-[var(--risk-watch)] tabular-nums">
                    {drainLoadPct}%
                  </span>
                </div>
                <input
                  id="slider-drainage"
                  type="range"
                  min={10}
                  max={100}
                  step={1}
                  value={drainLoadPct}
                  onChange={(e) => setDrainLoadPct(Number(e.target.value))}
                  className="civic-slider w-full h-1.5"
                />
                <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                  <span>10%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>
          ) : null}
          </section>

          <FloodChatWidget
            onSelectStreet={handleSelectFromList}
            positionClassName="bottom-7 right-2.5 z-[1025]"
          />
        </div>

        {/* Mobile Driver Simulator Strip docked below map so map stays clear on phones */}
        {controlsOpen ? (
          <section
            aria-label="Mobile rainfall, tide, and drainage controls"
            className="sm:hidden border-t border-[var(--rule-hairline)] bg-[var(--paper-sheet)] px-3 py-2.5 grid grid-cols-1 gap-2.5"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <label
                  htmlFor="mobile-slider-rainfall"
                  className="text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Rain
                </label>
                <span className="font-mono text-xs font-semibold text-[var(--tide-blue)] tabular-nums">
                  {rainfallMmHr} mm/h
                </span>
              </div>
              <input
                id="mobile-slider-rainfall"
                type="range"
                min={0}
                max={120}
                step={1}
                value={rainfallMmHr}
                onChange={(e) => setRainfallMmHr(Number(e.target.value))}
                className="civic-slider w-full h-1.5"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <label
                  htmlFor="mobile-slider-tide"
                  className="text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Tide
                </label>
                <span className="font-mono text-xs font-semibold text-[var(--risk-safe)] tabular-nums">
                  {tideMeters.toFixed(2)} m
                </span>
              </div>
              <input
                id="mobile-slider-tide"
                type="range"
                min={0.9}
                max={1.85}
                step={0.01}
                value={tideMeters}
                onChange={(e) => setTideMeters(Number(e.target.value))}
                className="civic-slider w-full h-1.5"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <label
                  htmlFor="mobile-slider-drainage"
                  className="text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Drains
                </label>
                <span className="font-mono text-xs font-semibold text-[var(--risk-watch)] tabular-nums">
                  {drainLoadPct}%
                </span>
              </div>
              <input
                id="mobile-slider-drainage"
                type="range"
                min={10}
                max={100}
                step={1}
                value={drainLoadPct}
                onChange={(e) => setDrainLoadPct(Number(e.target.value))}
                className="civic-slider w-full h-1.5"
              />
            </div>
          </section>
        ) : null}
      </div>

      {/* RIGHT COLUMN: Docked Hydrological Forecast Sheet */}
      <aside
        aria-label="Ho Chi Minh City flood forecast sheet"
        className="border-t lg:border-t-0 lg:border-l border-[var(--rule-strong)] bg-[var(--paper-ground)] lg:h-full lg:overflow-y-auto panel-scroll"
      >
        {/* BAND 1: D7 Ground-Floor Alert & Calibrated FloodDepthGauge */}
        <section
          aria-label="District 7 ground-floor home alert"
          className="bg-[var(--paper-sheet)] border-b border-[var(--rule-hairline)] p-4"
        >
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-semibold leading-snug text-[var(--ink-primary)]">
                Minh Tran, D7 Ground-Floor
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                {RESIDENT_PROFILE.homeAddress}
              </p>

              <div className="mt-2">
                <span
                  className={`inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold ${homeRiskMeta.bgClass} ${homeRiskMeta.textClass} ${homeRiskMeta.borderClass}`}
                >
                  {homeRiskMeta.label}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span
                  className="text-[34px] leading-none font-mono font-bold tabular-nums tracking-[-0.03em]"
                  style={{ color: homeRiskMeta.hex }}
                >
                  {homeForecast.predictedDepthCm} cm
                </span>
                <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                  at {horizonLabel}
                </span>
              </div>

              <div className="mt-2.5 space-y-1 font-mono text-[11px] tabular-nums">
                <p className="font-medium text-[var(--ink-primary)]">
                  {homeForecast.minutesToFlood === null
                    ? "Stays below 20 cm bike limit"
                    : homeForecast.minutesToFlood === 0
                      ? `Onset Now (live ${homeForecast.sensorCurrentCm} cm, ${homeForecast.risingCmPerHr >= 0 ? "+" : ""}${homeForecast.risingCmPerHr} cm/h)`
                      : `Onset +${homeForecast.minutesToFlood}m to 20 cm (${homeForecast.risingCmPerHr >= 0 ? "+" : ""}${homeForecast.risingCmPerHr} cm/h)`}
                </p>
                <p className="text-[var(--ink-secondary)]">
                  <span
                    className={
                      bikeDeltaCm >= 0
                        ? "text-[var(--risk-warning)] font-semibold"
                        : "text-[var(--risk-safe)] font-medium"
                    }
                  >
                    {bikeDeltaCm >= 0
                      ? `Bike +${bikeDeltaCm} cm over 20 cm`
                      : `Bike ${Math.abs(bikeDeltaCm)} cm margin`}
                  </span>
                  <span className="mx-1.5 text-[var(--rule-strong)]">/</span>
                  <span
                    className={
                      entryDeltaCm >= 0
                        ? "text-[var(--risk-critical)] font-semibold"
                        : "text-[var(--risk-safe)] font-medium"
                    }
                  >
                    {entryDeltaCm >= 0
                      ? `Doorway +${entryDeltaCm} cm breach`
                      : `Doorway ${Math.abs(entryDeltaCm)} cm margin`}
                  </span>
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <FloodDepthGauge
                depthCm={homeForecast.predictedDepthCm}
                primaryLabel="D7 Home"
              />
            </div>
          </div>

          {/* Crisp 1px divider + 3-item interactive protection checklist */}
          <div className="mt-3.5 pt-3 border-t border-[var(--rule-hairline)]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                Ground-floor protection checklist
              </h3>
              <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                {completedChecklistCount}/{PROTECTION_CHECKLIST.length} ready
              </span>
            </div>

            <div className="divide-y divide-[var(--rule-hairline)] border-y border-[var(--rule-hairline)]">
              {PROTECTION_CHECKLIST.map((item) => {
                const checked = Boolean(checkedItems[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleChecklistItem(item.id)}
                    className={`w-full text-left py-1.5 px-1 flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                      checked
                        ? "bg-[var(--risk-safe-bg)]/60 text-[var(--risk-safe)]"
                        : "hover:bg-[var(--paper-ground)] text-[var(--ink-primary)]"
                    }`}
                  >
                    {checked ? (
                      <CheckSquare
                        className="h-3.5 w-3.5 text-[var(--risk-safe)] shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-xs font-medium ${
                        checked ? "line-through" : ""
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* BAND 2: Selected Street AI Breakdown & 12-Hour Forecast Chart */}
        <section
          aria-label="Selected street AI flood breakdown"
          className="bg-[var(--paper-ground)] border-b border-[var(--rule-hairline)] p-4 space-y-3.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-snug text-[var(--ink-primary)]">
                {selectedForecast.street.name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <span>{selectedForecast.street.district}</span>
                <span className="inline-flex items-center rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                  {selectedForecast.street.sensorId}
                </span>
              </div>
            </div>

            <span
              className={`shrink-0 inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold ${selectedRiskMeta.bgClass} ${selectedRiskMeta.textClass} ${selectedRiskMeta.borderClass}`}
            >
              {selectedRiskMeta.label}
            </span>
          </div>

          {/* Ruled 3-column live telemetry ledger */}
          <div className="grid grid-cols-3 border-y border-[var(--rule-hairline)] bg-[var(--paper-sheet)] divide-x divide-[var(--rule-hairline)]">
            <div className="px-2.5 py-2">
              <p className="text-[11px] text-[var(--ink-secondary)]">
                IoT Sensor
              </p>
              <p className="font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums mt-0.5">
                {selectedForecast.sensorCurrentCm} cm
              </p>
              <p className="font-mono text-[10.5px] text-[var(--ink-secondary)] tabular-nums">
                {selectedForecast.risingCmPerHr >= 0 ? "+" : ""}
                {selectedForecast.risingCmPerHr} cm/h
              </p>
            </div>

            <div className="px-2.5 py-2">
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Probability
              </p>
              <p className="font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums mt-0.5">
                {selectedForecast.probabilityPct}%
              </p>
              <p className="font-mono text-[10.5px] text-[var(--ink-secondary)] tabular-nums">
                Onset {formatOnset(selectedForecast.minutesToFlood)}
              </p>
            </div>

            <div className="px-2.5 py-2">
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Depth ({horizonLabel})
              </p>
              <p
                className="font-mono text-sm font-bold tabular-nums mt-0.5"
                style={{ color: selectedRiskMeta.hex }}
              >
                {selectedForecast.predictedDepthCm} cm
              </p>
              <p className="font-mono text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                Hist {selectedForecast.street.peakDepthCm} cm
              </p>
            </div>
          </div>

          {/* Stacked 3-driver horizontal attribution bar */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                Driver attribution
              </h3>
              <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                Elev {selectedForecast.street.elevationM.toFixed(2)} m
              </span>
            </div>

            <div
              className="h-2.5 w-full rounded-[2px] overflow-hidden flex bg-[var(--paper-recessed)] border border-[var(--rule-hairline)]"
              role="img"
              aria-label={`Driver attribution: Rainfall ${selectedForecast.contributions.rainPct}%, Saigon River Tide ${selectedForecast.contributions.tidePct}%, History and Drainage ${selectedForecast.contributions.historyDrainPct}%`}
            >
              <div
                className="h-full bg-[#16598f] transition-[width] duration-200"
                style={{
                  width: `${selectedForecast.contributions.rainPct}%`,
                }}
              />
              <div
                className="h-full bg-[#0b5e57] transition-[width] duration-200"
                style={{
                  width: `${selectedForecast.contributions.tidePct}%`,
                }}
              />
              <div
                className="h-full bg-[#7c4200] transition-[width] duration-200"
                style={{
                  width: `${selectedForecast.contributions.historyDrainPct}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
              <div className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                <span
                  className="h-2 w-2 rounded-[1px] bg-[#16598f] shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  Rainfall{" "}
                  <strong className="text-[var(--ink-primary)]">
                    {selectedForecast.contributions.rainPct}%
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                <span
                  className="h-2 w-2 rounded-[1px] bg-[#0b5e57] shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  Tide{" "}
                  <strong className="text-[var(--ink-primary)]">
                    {selectedForecast.contributions.tidePct}%
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                <span
                  className="h-2 w-2 rounded-[1px] bg-[#7c4200] shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  Drainage{" "}
                  <strong className="text-[var(--ink-primary)]">
                    {selectedForecast.contributions.historyDrainPct}%
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Primary drivers tags & impact summary */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap gap-1.5">
              {selectedForecast.street.primaryDrivers.map((driver) => (
                <span
                  key={driver}
                  className="inline-flex items-center rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-sheet)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]"
                >
                  {driver}
                </span>
              ))}
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {selectedForecast.street.impactSummary}
            </p>
          </div>

          {/* 12-Hour Flood & Tide Chart */}
          <ForecastTimelineChart
            params={params}
            selectedStreetId={selectedStreetId}
            selectedStreetName={selectedForecast.street.shortName}
            onSelectHorizon={setHorizonHours}
          />

          {/* Isolated Full-Width Primary Action Button */}
          <Link
            href={`/navigate?avoid=${selectedForecast.street.id}`}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[3px] bg-[var(--shell-indigo)] px-4 py-2.5 text-[13px] font-semibold text-[var(--shell-ink)] hover:bg-[var(--shell-indigo-hover)] transition-colors duration-150"
          >
            <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Route around {selectedForecast.street.shortName}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>

        {/* BAND 3: Synchronized Corridor Forecast Index */}
        <section
          aria-label="Synchronized corridor forecast index"
          className="bg-[var(--paper-ground)] p-4 space-y-3"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
              Corridor Forecast Index
            </h2>
            <span className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
              {horizonLabel} horizon
            </span>
          </div>

          <div
            role="group"
            aria-label="Filter corridor forecast index"
            className="grid grid-cols-3 gap-0.5 rounded-[2px] border border-[var(--rule-hairline)] bg-[var(--paper-recessed)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={tableFilter === "all"}
              onClick={() => setTableFilter("all")}
              className={`px-2 py-1.5 rounded-[2px] text-xs whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                tableFilter === "all"
                  ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] font-medium"
              }`}
            >
              All 10
            </button>
            <button
              type="button"
              aria-pressed={tableFilter === "bike"}
              onClick={() => setTableFilter("bike")}
              className={`px-2 py-1.5 rounded-[2px] text-xs whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                tableFilter === "bike"
                  ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] font-medium"
              }`}
            >
              Bike 20+ cm
            </button>
            <button
              type="button"
              aria-pressed={tableFilter === "critical"}
              onClick={() => setTableFilter("critical")}
              className={`px-2 py-1.5 rounded-[2px] text-xs whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                tableFilter === "critical"
                  ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] font-medium"
              }`}
            >
              Critical 35+ cm
            </button>
          </div>

          <div className="overflow-x-auto border-t border-[var(--rule-hairline)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--rule-strong)] text-[11px] font-semibold text-[var(--ink-secondary)]">
                  <th className="py-2 pr-2">Corridor</th>
                  <th className="py-2 px-2 text-right">Onset</th>
                  <th className="py-2 px-2 text-right">Prob</th>
                  <th className="py-2 pl-2 text-right">Depth</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                {filteredForecasts.length === 0 ? (
                  <tr className="border-b border-[var(--rule-hairline)]">
                    <td
                      colSpan={4}
                      className="py-6 px-2 text-center text-xs text-[var(--ink-secondary)]"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <ShieldCheck
                          className="h-4 w-4 text-[var(--risk-safe)]"
                          aria-hidden="true"
                        />
                        <p>
                          No corridors reach this threshold under current settings.
                        </p>
                        <button
                          type="button"
                          onClick={() => setTableFilter("all")}
                          className="rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper-sheet)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] cursor-pointer"
                        >
                          Show all 10 corridors
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredForecasts.map((item) => {
                    const isSelected = item.street.id === selectedStreetId;
                    const isHome =
                      item.street.id === RESIDENT_PROFILE.homeStreetId;
                    const riskMeta = RISK_META[item.riskLevel];
                    const onsetLabel = formatOnset(item.minutesToFlood);

                    return (
                      <tr
                        key={item.street.id}
                        onClick={() => handleSelectFromList(item.street.id)}
                        className={`border-b border-[var(--rule-hairline)] cursor-pointer transition-colors duration-150 ${
                          isSelected
                            ? "bg-[var(--tide-blue-bg)]/65"
                            : "hover:bg-[var(--paper-sheet)]"
                        }`}
                      >
                        <td className="py-2.5 pr-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectFromList(item.street.id);
                            }}
                            className="text-left focus-visible:outline-2 focus-visible:outline-[var(--shell-indigo)] rounded-[2px] cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                              {isSelected ? (
                                <span
                                  className="h-2 w-2 rounded-[1px] bg-[var(--shell-indigo)] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : null}
                              <span>{item.street.shortName}</span>
                              {isHome ? (
                                <span className="inline-flex items-center rounded-[2px] bg-[var(--shell-indigo)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--shell-ink)]">
                                  Home
                                </span>
                              ) : null}
                            </span>
                            <span className="block text-[11px] text-[var(--ink-secondary)]">
                              {item.street.district}
                            </span>
                          </button>
                        </td>

                        <td
                          className={`py-2.5 px-2 text-right font-mono text-[11.5px] tabular-nums whitespace-nowrap ${
                            item.minutesToFlood === 0
                              ? "font-semibold text-[var(--risk-critical)]"
                              : item.minutesToFlood !== null
                                ? "font-medium text-[var(--risk-warning)]"
                                : "text-[var(--ink-muted)]"
                          }`}
                        >
                          {onsetLabel}
                        </td>

                        <td className="py-2.5 px-2 text-right font-mono text-[11.5px] tabular-nums text-[var(--ink-secondary)] whitespace-nowrap">
                          {item.probabilityPct}%
                        </td>

                        <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex items-center justify-end min-w-[54px] rounded-[2px] border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${riskMeta.bgClass} ${riskMeta.textClass} ${riskMeta.borderClass}`}
                          >
                            {item.predictedDepthCm} cm
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </aside>
    </div>
  );
}
