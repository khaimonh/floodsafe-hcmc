"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CalendarRange,
  Camera,
  Clock,
  Droplets,
  Gauge,
  Layers,
  MapPin,
  MousePointerClick,
  Navigation,
  RotateCw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  DISTRICT_CAMERA_PRESETS,
  getHotspotMetricValue,
  HCMC_STREETS,
  RISK_META,
  toLngLat,
  type DistrictCameraPreset,
  type HcmcStreetHotspot,
  type HotspotMetric,
  type HotspotSeason,
  type RiskLevel,
} from "@/data/hcmcFloodData";
import type { StreetFlyTarget } from "./Hotspot3DMap";

const Hotspot3DMap = dynamic(
  () => import("./Hotspot3DMap").then((m) => m.Hotspot3DMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex flex-col items-center justify-center gap-3 bg-[#edf2f7] text-[var(--text-secondary)] p-6">
        <div className="h-9 w-9 rounded-full border-2 border-[var(--brand-primary)] border-t-transparent animate-spin" />
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Loading 3D WebGL terrain and flood corridors
        </p>
        <p className="text-xs text-[var(--text-muted)] text-center max-w-xs">
          Preparing Ho Chi Minh City extrusion pillars and street elevation layers
        </p>
      </div>
    ),
  }
);

const METRIC_OPTIONS: {
  id: HotspotMetric;
  label: string;
  shortLabel: string;
}[] = [
  {
    id: "frequency",
    label: "Annual Frequency (events/yr)",
    shortLabel: "Annual Frequency",
  },
  {
    id: "depth",
    label: "Peak Depth (cm)",
    shortLabel: "Peak Depth (cm)",
  },
  {
    id: "risk",
    label: "Motorbike & Property Risk",
    shortLabel: "Motorbike & Property",
  },
];

const SEASON_OPTIONS: {
  id: HotspotSeason;
  label: string;
}[] = [
  { id: "all", label: "All Years (2022-2026)" },
  { id: "jul-aug", label: "Jul-Aug Early Monsoon" },
  { id: "sep-oct", label: "Sep-Oct Peak Tide" },
  { id: "el-nino", label: "El Nino / La Nina Extremes" },
];

const LEGEND_TIERS: {
  level: RiskLevel;
  label: string;
  heightHint: string;
}[] = [
  { level: "safe", label: "Safe (<10 cm)", heightHint: "Low" },
  { level: "watch", label: "Watch (10-19 cm)", heightHint: "Mod" },
  { level: "warning", label: "Bike Risk 20+ cm", heightHint: "High" },
  { level: "critical", label: "Critical 35+ cm", heightHint: "Peak" },
];

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function MonthlyFrequencyChart({
  monthlyFrequency,
  season,
  streetName,
}: {
  monthlyFrequency: number[];
  season: HotspotSeason;
  streetName: string;
}) {
  const maxVal = Math.max(6, ...monthlyFrequency);
  const svgWidth = 384;
  const svgHeight = 146;
  const padLeft = 26;
  const padRight = 8;
  const padTop = 18;
  const padBottom = 24;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const slotWidth = plotWidth / 12;
  const barWidth = 18;

  const gridTicks = [0, Math.ceil(maxVal / 2), maxVal];

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Monthly historical flood frequency from January to December for ${streetName}`}
      >
        {/* Subtle seasonal window emphasis */}
        {season === "jul-aug" ? (
          <rect
            x={padLeft + 6 * slotWidth}
            y={padTop - 4}
            width={slotWidth * 2}
            height={plotHeight + 6}
            rx={6}
            fill="rgba(194, 65, 12, 0.08)"
          />
        ) : null}
        {season === "sep-oct" ? (
          <rect
            x={padLeft + 8 * slotWidth}
            y={padTop - 4}
            width={slotWidth * 2}
            height={plotHeight + 6}
            rx={6}
            fill="rgba(190, 18, 60, 0.08)"
          />
        ) : null}

        {/* Horizontal gridlines */}
        {gridTicks.map((tick) => {
          const y = padTop + plotHeight - (tick / maxVal) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={y}
                y2={y}
                stroke={tick === 0 ? "#cbd5e1" : "#e2e8f0"}
                strokeWidth={1}
                strokeDasharray={tick === 0 ? undefined : "3 3"}
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="9.5"
                fill="#64748b"
                className="tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* 12 monthly bars */}
        {monthlyFrequency.map((count, idx) => {
          const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
          const barHeight =
            count > 0 ? Math.max(5, (count / maxVal) * plotHeight) : 2;
          const y = padTop + plotHeight - barHeight;

          const isJulySpike = idx === 6;
          const isSepOctSpike = idx === 8 || idx === 9;
          const barFill =
            count === 0
              ? "#cbd5e1"
              : isSepOctSpike
                ? "#be123c"
                : isJulySpike
                  ? "#c2410c"
                  : "#0b4f8c";

          return (
            <g
              key={MONTH_LABELS[idx]}
              aria-label={`${MONTH_LABELS[idx]}: ${count} historical flood ${
                count === 1 ? "event" : "events"
              }`}
            >
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={count > 0 ? 4 : 1}
                fill={barFill}
                opacity={count === 0 ? 0.65 : 0.92}
              />
              {count > 0 ? (
                <text
                  x={x + barWidth / 2}
                  y={y - 4}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={isSepOctSpike ? "#9f1239" : isJulySpike ? "#9a3412" : "#334155"}
                  className="tabular-nums"
                >
                  {count}
                </text>
              ) : null}
              <text
                x={x + barWidth / 2}
                y={svgHeight - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight={isJulySpike || isSepOctSpike ? "700" : "500"}
                fill={
                  isSepOctSpike
                    ? "#be123c"
                    : isJulySpike
                      ? "#c2410c"
                      : "#475569"
                }
              >
                {MONTH_LABELS[idx]}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#c2410c]" />
            Jul monsoon spike
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#be123c]" />
            Sep-Oct peak tide
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0b4f8c]" />
            Baseline months
          </span>
        </div>
        <span className="text-[var(--text-muted)]">Events per month</span>
      </div>
    </div>
  );
}

export function Hotspot3DDashboard() {
  const [metric, setMetric] = useState<HotspotMetric>("frequency");
  const [season, setSeason] = useState<HotspotSeason>("all");
  const [selectedStreetId, setSelectedStreetId] = useState<string>(
    HCMC_STREETS[0].id
  );
  const [activePresetId, setActivePresetId] = useState<string>(
    DISTRICT_CAMERA_PRESETS[0].id
  );
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [pitchDeg, setPitchDeg] = useState<number>(
    DISTRICT_CAMERA_PRESETS[0].pitch
  );
  const [rotateTrigger, setRotateTrigger] = useState<number>(0);
  const [streetFlyTarget, setStreetFlyTarget] =
    useState<StreetFlyTarget | null>(null);

  const rankedStreets = useMemo(() => {
    return HCMC_STREETS.map((street) => ({
      street,
      stat: getHotspotMetricValue(street, metric, season),
    })).sort(
      (a, b) =>
        b.stat.value - a.stat.value || b.stat.riskScore - a.stat.riskScore
    );
  }, [metric, season]);

  const maxMetricValue = useMemo(() => {
    return Math.max(1, ...rankedStreets.map((item) => item.stat.value));
  }, [rankedStreets]);

  const selectedEntry = useMemo(() => {
    return (
      rankedStreets.find((item) => item.street.id === selectedStreetId) ??
      rankedStreets[0]
    );
  }, [rankedStreets, selectedStreetId]);

  const selectedAllMetrics = useMemo(() => {
    const s = selectedEntry.street;
    return {
      frequency: getHotspotMetricValue(s, "frequency", season),
      depth: getHotspotMetricValue(s, "depth", season),
      risk: getHotspotMetricValue(s, "risk", season),
    };
  }, [selectedEntry.street, season]);

  const activePreset = useMemo(() => {
    return (
      DISTRICT_CAMERA_PRESETS.find((preset) => preset.id === activePresetId) ??
      DISTRICT_CAMERA_PRESETS[0]
    );
  }, [activePresetId]);

  const activeMetricLabel =
    METRIC_OPTIONS.find((opt) => opt.id === metric)?.label ?? "";
  const activeSeasonLabel =
    SEASON_OPTIONS.find((opt) => opt.id === season)?.label ?? "";

  function handlePresetSelect(preset: DistrictCameraPreset) {
    setActivePresetId(preset.id);
    setPitchDeg(preset.pitch);
    setCameraTrigger((prev) => prev + 1);
    if (preset.focusStreetId) {
      setSelectedStreetId(preset.focusStreetId);
    }
  }

  function handleRankedStreetClick(street: HcmcStreetHotspot) {
    setSelectedStreetId(street.id);
    setStreetFlyTarget((prev) => ({
      centerLngLat: toLngLat(street.center),
      zoom: 14.2,
      trigger: (prev?.trigger ?? 0) + 1,
    }));
  }

  const selectedStreet = selectedEntry.street;
  const selectedStat = selectedEntry.stat;
  const selectedRiskMeta = RISK_META[selectedStat.riskLevel];
  const selectedRank =
    rankedStreets.findIndex((item) => item.street.id === selectedStreet.id) + 1;

  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-5 py-4 sm:py-5 space-y-4">
      {/* Compact page intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            3D Hotspot Mapping
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
            Inspect chronic Ho Chi Minh City flood corridors in 3D by annual frequency, peak water depth, and motorbike risk across seasonal tide regimes.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-medium">
            <Layers
              className="h-3.5 w-3.5 text-[var(--brand-primary)]"
              aria-hidden="true"
            />
            10 chronic HCMC corridors
          </span>
        </div>
      </div>

      {/* Top Control Bar */}
      <section
        aria-label="3D hotspot map controls"
        className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs"
      >
        <div className="p-3.5 sm:p-4 grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* 3D Height Metric */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <BarChart3
                className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                aria-hidden="true"
              />
              <span>3D Height Metric</span>
            </div>
            <div
              role="group"
              aria-label="3D pillar height metric"
              className="flex flex-wrap gap-1 rounded-xl bg-[var(--bg-subtle)] p-1"
            >
              {METRIC_OPTIONS.map((option) => {
                const isActive = metric === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setMetric(option.id)}
                    className={`flex-1 min-w-[140px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors duration-150 ${
                      isActive
                        ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Historical Season / Climate Filter */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <CalendarRange
                className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                aria-hidden="true"
              />
              <span>Historical Season &amp; Climate Filter</span>
            </div>
            <div
              role="group"
              aria-label="Historical season and climate filter"
              className="flex flex-wrap gap-1 rounded-xl bg-[var(--bg-subtle)] p-1"
            >
              {SEASON_OPTIONS.map((option) => {
                const isActive = season === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSeason(option.id)}
                    className={`flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                      isActive
                        ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold shadow-xs"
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

        {/* Camera Presets, 3D Tilt & Rotate View */}
        <div className="px-3.5 sm:px-4 py-3 border-t border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mr-1">
              <Camera
                className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                aria-hidden="true"
              />
              <span>3D Camera Presets</span>
            </span>
            <div
              role="group"
              aria-label="3D camera district presets"
              className="flex flex-wrap gap-1.5"
            >
              {DISTRICT_CAMERA_PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handlePresetSelect(preset)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors duration-150 ${
                      isActive
                        ? "bg-[var(--brand-primary)] text-white font-semibold"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#e2e8f0]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[var(--text-secondary)]">
              <Gauge
                className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0"
                aria-hidden="true"
              />
              <span>3D Tilt</span>
              <input
                type="range"
                min={0}
                max={65}
                step={1}
                value={pitchDeg}
                onChange={(e) => setPitchDeg(Number(e.target.value))}
                aria-label="3D map tilt pitch in degrees"
                className="civic-slider w-24 sm:w-28"
              />
              <span className="w-8 text-right font-semibold text-[var(--text-primary)] tabular-nums">
                {pitchDeg}°
              </span>
            </label>

            <button
              type="button"
              onClick={() => setRotateTrigger((prev) => prev + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[#e2e8f0] cursor-pointer transition-colors duration-150"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rotate View</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Split Grid: 3D WebGL Map + Right Inspector Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_430px] gap-4 items-start">
        {/* Left: 3D WebGL Map container */}
        <section
          aria-label="3D Ho Chi Minh City flood extrusion map"
          className="relative h-[440px] lg:h-[620px] lg:sticky lg:top-[72px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs"
        >
          <Hotspot3DMap
            metric={metric}
            season={season}
            selectedStreetId={selectedStreet.id}
            onSelectStreet={(streetId) => setSelectedStreetId(streetId)}
            cameraPreset={activePreset}
            cameraTrigger={cameraTrigger}
            pitchDeg={pitchDeg}
            rotateTrigger={rotateTrigger}
            streetFlyTarget={streetFlyTarget}
            onPitchSync={(syncedPitch) =>
              setPitchDeg(Math.min(65, Math.max(0, syncedPitch)))
            }
          />

          {/* Top-left floating active view context pill */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-64px)]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/94 backdrop-blur-sm shadow-sm text-[11px] font-semibold text-[var(--text-primary)]">
              <MapPin
                className="h-3 w-3 text-[var(--brand-primary)]"
                aria-hidden="true"
              />
              <span>{activePreset.label}</span>
            </span>
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm shadow-sm text-[11px] font-medium text-[var(--text-secondary)]">
              {activeMetricLabel}
            </span>
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm shadow-sm text-[11px] font-medium text-[var(--text-secondary)]">
              {activeSeasonLabel}
            </span>
          </div>

          {/* Compact floating bottom-left legend */}
          <div className="pointer-events-auto absolute bottom-7 sm:bottom-3 left-3 z-10 max-w-[260px] sm:max-w-[340px] rounded-xl bg-white/95 backdrop-blur-md shadow-lg p-2.5 sm:p-3">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                Pillar Height &amp; Severity Scale
              </span>
              <span className="text-[10px] font-medium text-[var(--text-muted)]">
                Click pillar or pill
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
              {LEGEND_TIERS.map((tier) => (
                <div
                  key={tier.level}
                  className="flex items-center justify-between gap-1.5"
                >
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)] font-medium truncate">
                    <span
                      className="h-2.5 w-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: RISK_META[tier.level].hex }}
                    />
                    <span className="truncate">{tier.label}</span>
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-2 pt-1.5 border-t border-[var(--border-subtle)] text-[10.5px] text-[var(--text-secondary)] flex items-center gap-1.5">
              <MousePointerClick
                className="h-3 w-3 text-[var(--brand-primary)] shrink-0"
                aria-hidden="true"
              />
              <span>
                Drag to pan, right-drag or Ctrl-drag to orbit 3D view, scroll to zoom.
              </span>
            </p>
          </div>
        </section>

        {/* Right Inspector Panel */}
        <aside
          aria-label="Selected hotspot details and ranked list"
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs divide-y divide-[var(--border-subtle)] overflow-hidden"
        >
          {/* 1. Selected 3D Hotspot Profile */}
          <section className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--brand-tint)] text-[var(--brand-primary)] text-[11px] font-semibold tabular-nums">
                    Rank #{selectedRank}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] text-[11px] font-medium">
                    {selectedStreet.district}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] text-[11px] font-medium tabular-nums">
                    {selectedStreet.sensorId}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold tracking-[-0.015em] text-[var(--text-primary)] leading-snug">
                  {selectedStreet.name}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  Elevation {selectedStreet.elevationM.toFixed(2)} m ASL,{" "}
                  {selectedStreet.curbStatus.toLowerCase()}
                </p>
              </div>

              <div className="text-right shrink-0 space-y-1">
                <div className="flex items-baseline justify-end gap-1">
                  <span
                    className="text-2xl font-bold tracking-[-0.02em] tabular-nums"
                    style={{ color: selectedRiskMeta.hex }}
                  >
                    {selectedStat.formatted}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {metric === "frequency"
                    ? `Annual rate (${selectedStat.unit})`
                    : metric === "depth"
                      ? `Peak water (${selectedStat.unit})`
                      : `Composite score (${selectedStat.unit})`}
                </p>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${selectedRiskMeta.bgClass} ${selectedRiskMeta.textClass}`}
                >
                  {selectedRiskMeta.label}
                </span>
              </div>
            </div>

            {/* Quick comparative sub-metrics inside flat tinted sub-panel */}
            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5 grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Season Frequency
                </p>
                <p className="font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {selectedAllMetrics.frequency.formatted}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Est. Peak Depth
                </p>
                <p className="font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {selectedAllMetrics.depth.formatted}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Drainage Capacity
                </p>
                <p className="font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {Math.round(selectedStreet.drainageScore * 100)}% clear
                </p>
              </div>
            </div>

            {/* Primary Historical Drivers Tags */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Primary Historical Drivers
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedStreet.primaryDrivers.map((driver) => (
                  <span
                    key={driver}
                    className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] text-[11px] font-medium"
                  >
                    {driver}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Monthly Flood Frequency Profile (Jan to Dec) */}
          <section className="p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Monthly Flood Frequency Profile (Jan to Dec)
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Historical workshop distribution showing unpredictable July bursts and Sep-Oct peak tide surges.
                </p>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                {selectedStreet.historicalEventsPerYear}/yr base
              </span>
            </div>

            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5">
              <MonthlyFrequencyChart
                monthlyFrequency={selectedStreet.monthlyFrequency}
                season={season}
                streetName={selectedStreet.shortName}
              />
            </div>
          </section>

          {/* 3. CSV-Grounded Resident Impact */}
          <section className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Resident &amp; Commuter Impact
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Survey-grounded
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {selectedStreet.impactSummary}
            </p>

            <div className="rounded-xl bg-[var(--bg-subtle)] p-3 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Clock
                  className="h-4 w-4 text-[var(--brand-primary)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Commute Delay
                  </p>
                  <p className="text-[var(--text-secondary)] tabular-nums">
                    {selectedStreet.commuteDelayRange} during flooded peak hours
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Wrench
                  className="h-4 w-4 text-[var(--risk-warning)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Motorbike Engine Repair Exposure
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {selectedStreet.motorbikeRepairExposure}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Droplets
                  className="h-4 w-4 text-[var(--risk-critical)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Post-Flood Cleanup
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {selectedStreet.postFloodNote}
                  </p>
                </div>
              </div>
            </div>

            <Link
              href={`/navigate?avoid=${selectedStreet.id}`}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs sm:text-[13px] font-semibold transition-colors duration-150"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>Route around this hotspot</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>

          {/* 4. Ranked Chronic HCMC Hotspots */}
          <section className="pt-3.5 pb-1">
            <div className="px-4 pb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles
                  className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Ranked Chronic HCMC Hotspots
                </h3>
              </div>
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Click to fly 3D view
              </span>
            </div>

            <div
              className="max-h-[290px] overflow-y-auto divide-y divide-[var(--border-subtle)]"
              role="list"
              aria-label="All 10 ranked Ho Chi Minh City flood hotspots"
            >
              {rankedStreets.map(({ street, stat }, idx) => {
                const isSelected = street.id === selectedStreet.id;
                const riskHex = RISK_META[stat.riskLevel].hex;
                const barPct = Math.max(
                  12,
                  Math.round((stat.value / maxMetricValue) * 100)
                );

                return (
                  <button
                    key={street.id}
                    type="button"
                    role="listitem"
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => handleRankedStreetClick(street)}
                    className={`w-full text-left px-4 py-2.5 flex items-center gap-3 cursor-pointer transition-colors duration-150 ${
                      isSelected
                        ? "bg-[var(--brand-tint)]"
                        : "hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <span
                      className={`w-6 text-xs font-bold tabular-nums shrink-0 ${
                        isSelected
                          ? "text-[var(--brand-primary)]"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: riskHex }}
                          />
                          <span
                            className={`text-xs font-semibold truncate ${
                              isSelected
                                ? "text-[var(--brand-primary)]"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {street.name}
                          </span>
                        </span>

                        <span
                          className="text-xs font-bold tabular-nums shrink-0"
                          style={{ color: riskHex }}
                        >
                          {stat.formatted}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--text-secondary)] truncate">
                          {street.district} ({street.elevationM.toFixed(2)} m ASL)
                        </span>
                        <div className="w-20 h-1.5 rounded-full bg-slate-200 overflow-hidden shrink-0">
                          <div
                            className="h-full rounded-full transition-[width] duration-200"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: riskHex,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
