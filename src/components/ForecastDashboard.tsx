"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  CheckCircle2,
  Circle,
  CloudRain,
  Droplets,
  Gauge,
  Home,
  MapPin,
  Navigation,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Timer,
  TrendingUp,
  Waves,
} from "lucide-react";
import {
  build12HourForecastSeries,
  computeStreetForecast,
  FORECAST_SCENARIOS,
  HCMC_STREETS,
  RESIDENT_PROFILE,
  RISK_META,
  type ForecastParams,
  type RiskLevel,
  type TimeHorizonHours,
} from "@/data/hcmcFloodData";
import { ForecastTimelineChart } from "./ForecastTimelineChart";

const ForecastMap = dynamic(
  () => import("./ForecastMap").then((mod) => mod.ForecastMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-[var(--bg-subtle)] text-sm text-[var(--text-secondary)]">
        <MapPin className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
        <span>Loading Ho Chi Minh City flood corridors...</span>
      </div>
    ),
  }
);

const DEFAULT_SCENARIO = FORECAST_SCENARIOS[1];
const HORIZON_OPTIONS: Array<{ value: TimeHorizonHours; label: string }> = [
  { value: 0, label: "Now" },
  { value: 1, label: "+1h" },
  { value: 2, label: "+2h" },
  { value: 3, label: "+3h" },
  { value: 6, label: "+6h" },
];

type TableFilter = "all" | "bike" | "critical";

const PROTECTION_CHECKLIST = [
  {
    id: "electronics",
    label: "Elevate ground-floor electronics above 40 cm",
    detail: "Move power strips, laptop chargers, and routers onto upper shelves.",
  },
  {
    id: "barrier",
    label: "Place doorway water barrier",
    detail: "Seal the ground-floor threshold before depth approaches 30 cm.",
  },
  {
    id: "lotte-deck",
    label: "Park motorbike at Lotte Mart D7 elevated deck before peak tide",
    detail: "Avoids 20 cm exhaust submergence and 1 to 3M VND engine repairs.",
  },
] as const;

const RISK_ORDER: RiskLevel[] = ["safe", "watch", "warning", "critical"];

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
  const [horizonHours, setHorizonHours] = useState<TimeHorizonHours>(2);
  const [selectedStreetId, setSelectedStreetId] = useState<string>(
    RESIDENT_PROFILE.homeStreetId
  );
  const [focusPanTrigger, setFocusPanTrigger] = useState<number>(0);
  const [tableFilter, setTableFilter] = useState<TableFilter>("all");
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

  const homePeak12hCm = useMemo(() => {
    const series = build12HourForecastSeries(
      params,
      RESIDENT_PROFILE.homeStreetId
    );
    return Math.max(...series.map((pt) => pt.homeDepthCm));
  }, [params]);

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
    <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-5 pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_430px] gap-4 sm:gap-5 items-start">
        {/* LEFT COLUMN: Controls + Map + AI Driver Simulator & 12h Chart */}
        <div className="space-y-4 min-w-0">
          {/* Scenario Presets + Time Horizon Scrubber + KPIs */}
          <section
            aria-label="Forecast scenario and time horizon controls"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Scenario presets
                </span>
                <div
                  role="group"
                  aria-label="Flood scenario presets"
                  className="inline-flex flex-wrap gap-1 rounded-lg bg-[var(--bg-subtle)] p-1"
                >
                  {FORECAST_SCENARIOS.map((scenario) => {
                    const isActive = activeScenario?.id === scenario.id;
                    return (
                      <button
                        key={scenario.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => applyScenario(scenario.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                          isActive
                            ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {scenario.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {activeScenario
                    ? activeScenario.summary
                    : `Custom simulation: ${rainfallMmHr} mm/h rainfall, ${tideMeters.toFixed(2)} m Saigon tide, ${drainLoadPct}% drainage blockage.`}
                </p>
              </div>

              <div className="space-y-1.5 shrink-0">
                <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Forecast horizon
                </span>
                <div
                  role="group"
                  aria-label="Forecast time horizon"
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] p-1"
                >
                  {HORIZON_OPTIONS.map((option) => {
                    const isActive = horizonHours === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setHorizonHours(option.value)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium tabular-nums transition-colors duration-150 cursor-pointer ${
                          isActive
                            ? "bg-[var(--brand-primary)] text-white font-semibold"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Active summary KPIs */}
            <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Critical Streets
                  </p>
                  <p className="text-lg font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                    {criticalCount}{" "}
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      / 10
                    </span>
                  </p>
                </div>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                    criticalCount > 0
                      ? "bg-[var(--risk-critical-bg)] text-[var(--risk-critical)]"
                      : "bg-[var(--risk-safe-bg)] text-[var(--risk-safe)]"
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Motorbike Risk Streets (&ge;20 cm)
                  </p>
                  <p className="text-lg font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                    {bikeRiskCount}{" "}
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      / 10
                    </span>
                  </p>
                </div>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                    bikeRiskCount > 0
                      ? "bg-[var(--risk-warning-bg)] text-[var(--risk-warning)]"
                      : "bg-[var(--risk-safe-bg)] text-[var(--risk-safe)]"
                  }`}
                >
                  <Bike className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    D7 Home Peak (12h)
                  </p>
                  <p className="text-lg font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                    {homePeak12hCm} cm
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                    {homeForecast.predictedDepthCm} cm at {horizonLabel}
                  </p>
                </div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)]">
                  <Home className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </section>

          {/* Interactive Leaflet Map Container */}
          <section
            aria-label="Interactive HCMC flood corridor map"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin
                  className="h-4 w-4 text-[var(--brand-primary)] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  HCMC Flood Corridor Map ({horizonLabel})
                </h2>
                <span className="hidden sm:inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                  Selected: {selectedForecast.street.shortName}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSelectFromList(RESIDENT_PROFILE.homeStreetId)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-tint)] transition-colors duration-150 cursor-pointer"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Focus D7 Home</span>
              </button>
            </div>

            <div className="relative h-[400px] lg:h-[480px] w-full">
              <ForecastMap
                forecasts={forecasts}
                selectedStreetId={selectedStreetId}
                onSelectStreet={handleSelectFromMap}
                focusPanTrigger={focusPanTrigger}
              />
            </div>

            {/* Compact severity legend bar */}
            <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {RISK_ORDER.map((level) => {
                  const meta = RISK_META[level];
                  return (
                    <span
                      key={level}
                      className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] font-medium"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.hex }}
                        aria-hidden="true"
                      />
                      <span>{meta.label}</span>
                    </span>
                  );
                })}
              </div>

              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--brand-primary)]">
                <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Home: D7 ({RESIDENT_PROFILE.homeStreetId === selectedStreetId ? "Selected" : "Huynh Tan Phat St"})</span>
              </span>
            </div>
          </section>

          {/* AI Driver Simulator + 12-Hour Timeline Chart */}
          <section
            aria-label="AI Driver Simulator and 12-hour forecast timeline"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)] shrink-0 mt-0.5">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    AI Driver Simulator
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Adjust rainfall intensity, Saigon River tide, and drainage blockage to test street-level flood response.
                  </p>
                </div>
              </div>

              {!activeScenario ? (
                <button
                  type="button"
                  onClick={() => applyScenario(DEFAULT_SCENARIO.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--border-subtle)]/70 transition-colors duration-150 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset to Sep Monsoon</span>
                </button>
              ) : null}
            </div>

            <div className="mt-3.5 grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Rainfall Slider */}
              <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="slider-rainfall"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <CloudRain
                      className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                      aria-hidden="true"
                    />
                    <span>Rainfall</span>
                  </label>
                  <span className="text-xs font-bold text-[var(--brand-primary)] tabular-nums">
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
                  className="civic-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-[var(--text-muted)] tabular-nums mt-1">
                  <span>0 mm/h</span>
                  <span>120 mm/h</span>
                </div>
              </div>

              {/* Saigon River Tide Slider */}
              <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="slider-tide"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <Waves
                      className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                      aria-hidden="true"
                    />
                    <span>Saigon River Tide</span>
                  </label>
                  <span className="text-xs font-bold text-[var(--brand-primary)] tabular-nums">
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
                  className="civic-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-[var(--text-muted)] tabular-nums mt-1">
                  <span>0.90 m</span>
                  <span>1.85 m</span>
                </div>
              </div>

              {/* Drainage Blockage Slider */}
              <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="slider-drainage"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <Gauge
                      className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                      aria-hidden="true"
                    />
                    <span>Drainage Blockage</span>
                  </label>
                  <span className="text-xs font-bold text-[var(--brand-primary)] tabular-nums">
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
                  className="civic-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-[var(--text-muted)] tabular-nums mt-1">
                  <span>10%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
              <ForecastTimelineChart
                params={params}
                selectedStreetId={selectedStreetId}
                selectedStreetName={selectedForecast.street.name}
                onSelectHorizon={setHorizonHours}
              />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Home Alert + Selected Street Breakdown + Ranked Table */}
        <div className="space-y-4 min-w-0">
          {/* Hyperlocal Home & Bike Alert Card */}
          <section
            aria-label="Minh Tran District 7 home and motorbike alert"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)] shrink-0 mt-0.5">
                  <Home className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {RESIDENT_PROFILE.name} Home & Bike Alert
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {RESIDENT_PROFILE.homeLabel}, {RESIDENT_PROFILE.homeAddress}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${homeRiskMeta.bgClass} ${homeRiskMeta.textClass}`}
              >
                {homeRiskMeta.label}
              </span>
            </div>

            {/* Depth vs Motorbike & Doorway Thresholds */}
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Predicted ({horizonLabel})
                </p>
                <p
                  className="text-base font-bold tabular-nums mt-0.5"
                  style={{ color: homeRiskMeta.hex }}
                >
                  {homeForecast.predictedDepthCm} cm
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  Now {homeForecast.sensorCurrentCm} cm
                </p>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Bike Exhaust Limit
                </p>
                <p className="text-base font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {RESIDENT_PROFILE.motorbikeSafeDepthCm} cm
                </p>
                <p
                  className={`text-[11px] font-medium tabular-nums ${
                    bikeDeltaCm >= 0
                      ? "text-[var(--risk-warning)]"
                      : "text-[var(--risk-safe)]"
                  }`}
                >
                  {bikeDeltaCm >= 0
                    ? `+${bikeDeltaCm} cm over`
                    : `${Math.abs(bikeDeltaCm)} cm margin`}
                </p>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Doorway Entry
                </p>
                <p className="text-base font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {RESIDENT_PROFILE.homeEntryDepthCm} cm
                </p>
                <p
                  className={`text-[11px] font-medium tabular-nums ${
                    entryDeltaCm >= 0
                      ? "text-[var(--risk-critical)]"
                      : "text-[var(--risk-safe)]"
                  }`}
                >
                  {entryDeltaCm >= 0
                    ? `+${entryDeltaCm} cm breach`
                    : `${Math.abs(entryDeltaCm)} cm margin`}
                </p>
              </div>
            </div>

            {/* Minutes to flood onset */}
            <div
              className={`mt-3 rounded-lg p-3 flex items-start gap-2.5 text-xs ${
                homeForecast.minutesToFlood === null
                  ? "bg-[var(--risk-safe-bg)] text-[var(--text-primary)]"
                  : homeForecast.exceedsHomeEntry
                    ? "bg-[var(--risk-critical-bg)] text-[var(--text-primary)]"
                    : "bg-[var(--risk-warning-bg)] text-[var(--text-primary)]"
              }`}
            >
              <Timer
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  homeForecast.minutesToFlood === null
                    ? "text-[var(--risk-safe)]"
                    : homeForecast.exceedsHomeEntry
                      ? "text-[var(--risk-critical)]"
                      : "text-[var(--risk-warning)]"
                }`}
                aria-hidden="true"
              />
              <div>
                {homeForecast.minutesToFlood === null ? (
                  <p className="font-medium">
                    Water stays below the 20 cm bike exhaust threshold under current settings.
                  </p>
                ) : homeForecast.minutesToFlood === 0 ? (
                  <p className="font-medium tabular-nums">
                    20 cm bike exhaust threshold already reached at{" "}
                    {homeForecast.street.sensorId} (live reading{" "}
                    {homeForecast.sensorCurrentCm} cm, rate{" "}
                    {homeForecast.risingCmPerHr >= 0 ? "+" : ""}
                    {homeForecast.risingCmPerHr} cm/h).
                  </p>
                ) : (
                  <p className="font-medium tabular-nums">
                    Estimated{" "}
                    <strong>{homeForecast.minutesToFlood} min</strong> to reach
                    the 20 cm bike threshold (rising{" "}
                    {homeForecast.risingCmPerHr >= 0 ? "+" : ""}
                    {homeForecast.risingCmPerHr} cm/h).
                  </p>
                )}
              </div>
            </div>

            {/* Interactive 3-item protection checklist */}
            <div className="mt-3.5 pt-3.5 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Ground-floor protection checklist
                </span>
                <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                  {completedChecklistCount} of {PROTECTION_CHECKLIST.length} ready
                </span>
              </div>

              <div className="space-y-1.5">
                {PROTECTION_CHECKLIST.map((item) => {
                  const checked = Boolean(checkedItems[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleChecklistItem(item.id)}
                      className={`w-full text-left rounded-lg px-3 py-2 flex items-start gap-2.5 transition-colors duration-150 cursor-pointer ${
                        checked
                          ? "bg-[var(--risk-safe-bg)]"
                          : "bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)]/60"
                      }`}
                    >
                      {checked ? (
                        <CheckCircle2
                          className="h-4 w-4 text-[var(--risk-safe)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="h-4 w-4 text-[var(--text-muted)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <p
                          className={`text-xs font-medium ${
                            checked
                              ? "text-[var(--risk-safe)] line-through"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Selected Street AI Prediction Breakdown */}
          <section
            aria-label="Selected street AI flood breakdown"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {selectedForecast.street.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-xs text-[var(--text-secondary)]">
                    {selectedForecast.street.district}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-primary)]">
                    {selectedForecast.street.sensorId}
                  </span>
                </div>
              </div>

              <span
                className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${selectedRiskMeta.bgClass} ${selectedRiskMeta.textClass}`}
              >
                {selectedRiskMeta.label}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  IoT Sensor Now
                </p>
                <p className="text-base font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {selectedForecast.sensorCurrentCm} cm
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    {selectedForecast.risingCmPerHr >= 0 ? "+" : ""}
                    {selectedForecast.risingCmPerHr} cm/h
                  </span>
                </p>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Flood Probability
                </p>
                <p className="text-base font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {selectedForecast.probabilityPct}%
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Model confidence
                </p>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Depth ({horizonLabel})
                </p>
                <p
                  className="text-base font-bold tabular-nums mt-0.5"
                  style={{ color: selectedRiskMeta.hex }}
                >
                  {selectedForecast.predictedDepthCm} cm
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  Peak hist {selectedForecast.street.peakDepthCm} cm
                </p>
              </div>
            </div>

            {/* 3-part stacked attribution bar */}
            <div className="mt-3.5 pt-3.5 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Driver attribution
                </span>
                <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  Elev {selectedForecast.street.elevationM.toFixed(2)} m
                </span>
              </div>

              <div
                className="h-3 w-full rounded-full overflow-hidden flex bg-[var(--bg-subtle)]"
                role="img"
                aria-label={`Driver attribution: Rainfall ${selectedForecast.contributions.rainPct}%, Saigon River Tide ${selectedForecast.contributions.tidePct}%, Historical and Drainage ${selectedForecast.contributions.historyDrainPct}%`}
              >
                <div
                  className="h-full bg-[#2563eb] transition-[width] duration-200"
                  style={{
                    width: `${selectedForecast.contributions.rainPct}%`,
                  }}
                />
                <div
                  className="h-full bg-[#0f766e] transition-[width] duration-200"
                  style={{
                    width: `${selectedForecast.contributions.tidePct}%`,
                  }}
                />
                <div
                  className="h-full bg-[#d97706] transition-[width] duration-200"
                  style={{
                    width: `${selectedForecast.contributions.historyDrainPct}%`,
                  }}
                />
              </div>

              <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-xs bg-[#2563eb] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Rainfall{" "}
                    <strong className="text-[var(--text-primary)]">
                      {selectedForecast.contributions.rainPct}%
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-xs bg-[#0f766e] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Tide{" "}
                    <strong className="text-[var(--text-primary)]">
                      {selectedForecast.contributions.tidePct}%
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-xs bg-[#d97706] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Drainage{" "}
                    <strong className="text-[var(--text-primary)]">
                      {selectedForecast.contributions.historyDrainPct}%
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Primary drivers & impact */}
            <div className="mt-3.5 pt-3.5 border-t border-[var(--border-subtle)] space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Primary flood drivers
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedForecast.street.primaryDrivers.map((driver) => (
                  <span
                    key={driver}
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                  >
                    <Droplets
                      className="h-3 w-3 text-[var(--brand-primary)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{driver}</span>
                  </span>
                ))}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {selectedForecast.street.impactSummary}
              </p>
            </div>

            <div className="mt-4">
              <Link
                href={`/navigate?avoid=${selectedForecast.street.id}`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2.5 text-xs sm:text-[13px] font-semibold text-white hover:bg-[var(--brand-primary-hover)] transition-colors duration-150"
              >
                <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Plan safe route around this street</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Ranked Predicted Flooded Streets Table */}
          <section
            aria-label="Ranked predicted flooded streets"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
          >
            <div className="p-4 border-b border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Ranked Predicted Flooded Streets
                </h2>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {horizonLabel} horizon
                </span>
              </div>

              <div
                role="group"
                aria-label="Filter ranked flooded streets"
                className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-subtle)] p-1"
              >
                <button
                  type="button"
                  aria-pressed={tableFilter === "all"}
                  onClick={() => setTableFilter("all")}
                  className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    tableFilter === "all"
                      ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  All (10)
                </button>
                <button
                  type="button"
                  aria-pressed={tableFilter === "bike"}
                  onClick={() => setTableFilter("bike")}
                  className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    tableFilter === "bike"
                      ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Bike Risk &ge;20 cm ({bikeRiskCount})
                </button>
                <button
                  type="button"
                  aria-pressed={tableFilter === "critical"}
                  onClick={() => setTableFilter("critical")}
                  className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    tableFilter === "critical"
                      ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Critical &ge;35 cm ({criticalCount})
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-[11px] font-semibold text-[var(--text-secondary)]">
                    <th className="py-2 pl-4 pr-2">Street</th>
                    <th className="py-2 px-2 text-right">Now</th>
                    <th className="py-2 px-2 text-right">Pred</th>
                    <th className="py-2 px-2">Risk</th>
                    <th className="py-2 pl-2 pr-4 text-right">Prob</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {filteredForecasts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-6 text-center text-xs text-[var(--text-secondary)]"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <ShieldAlert
                            className="h-4 w-4 text-[var(--risk-safe)]"
                            aria-hidden="true"
                          />
                          <p>
                            No corridors meet this severity threshold under current conditions.
                          </p>
                          <button
                            type="button"
                            onClick={() => setTableFilter("all")}
                            className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-tint)] cursor-pointer"
                          >
                            Show all 10 streets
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
                      return (
                        <tr
                          key={item.street.id}
                          onClick={() => handleSelectFromList(item.street.id)}
                          className={`cursor-pointer transition-colors duration-150 ${
                            isSelected
                              ? "bg-[var(--brand-tint)]/75"
                              : "hover:bg-[var(--bg-subtle)]/70"
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectFromList(item.street.id);
                              }}
                              className="text-left focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)] rounded-xs cursor-pointer"
                            >
                              <span className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                                <span>{item.street.shortName}</span>
                                {isHome ? (
                                  <span className="inline-flex items-center rounded-sm bg-[var(--brand-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                    Home
                                  </span>
                                ) : null}
                              </span>
                              <span className="block text-[11px] text-[var(--text-secondary)]">
                                {item.street.district}
                              </span>
                            </button>
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                            {item.sensorCurrentCm} cm
                          </td>
                          <td
                            className="py-2.5 px-2 text-right font-bold tabular-nums whitespace-nowrap"
                            style={{ color: riskMeta.hex }}
                          >
                            {item.predictedDepthCm} cm
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${riskMeta.bgClass} ${riskMeta.textClass}`}
                            >
                              {item.riskLevel === "safe"
                                ? "Safe"
                                : item.riskLevel === "watch"
                                  ? "Watch"
                                  : item.riskLevel === "warning"
                                    ? "Bike Risk"
                                    : "Critical"}
                            </span>
                          </td>
                          <td className="py-2.5 pl-2 pr-4 text-right tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                            {item.probabilityPct}%
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
