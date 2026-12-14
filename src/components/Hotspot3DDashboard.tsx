"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Navigation,
  RotateCw,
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
import { FloodDepthGauge } from "./FloodDepthGauge";
import { FloodChatWidget } from "./FloodChatWidget";
import type { StreetFlyTarget } from "./Hotspot3DMap";

const Hotspot3DMap = dynamic(
  () => import("./Hotspot3DMap").then((m) => m.Hotspot3DMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex flex-col items-center justify-center gap-2.5 bg-[var(--paper-recessed)] text-[var(--ink-secondary)] p-6">
        <div className="h-8 w-8 rounded-[2px] border-2 border-[var(--shell-indigo)] border-t-transparent animate-spin" />
        <p className="text-sm font-semibold text-[var(--ink-primary)]">
          Loading 3D WebGL terrain and flood corridors
        </p>
        <p className="text-xs text-[var(--ink-muted)] text-center max-w-xs font-mono">
          Preparing HCMC extrusion pillars and elevation layers
        </p>
      </div>
    ),
  }
);

const METRIC_OPTIONS: {
  id: HotspotMetric;
  label: string;
}[] = [
  { id: "frequency", label: "Annual Frequency (events/yr)" },
  { id: "depth", label: "Peak Depth (cm)" },
  { id: "risk", label: "Motorbike & Property Risk" },
];

const SEASON_OPTIONS: {
  id: HotspotSeason;
  label: string;
}[] = [
  { id: "all", label: "All Years (2022-2026)" },
  { id: "jul-aug", label: "Jul-Aug Early Monsoon" },
  { id: "sep-oct", label: "Sep-Oct Peak Tide" },
  { id: "el-nino", label: "El Nino / La Nina" },
];

const PRESET_DISPLAY_LABELS: Record<string, string> = {
  overview: "HCMC Overview",
  "district-7": "District 7 Lowlands",
  "landmark-81": "Landmark 81",
  "district-1": "District 1 Core",
  "tan-binh": "Tan Binh",
};

const LEGEND_TIERS: {
  level: RiskLevel;
  label: string;
}[] = [
  { level: "safe", label: "Safe <10" },
  { level: "watch", label: "Watch 10-19" },
  { level: "warning", label: "Bike 20-34" },
  { level: "critical", label: "Critical 35+ cm" },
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

function MonthlyFrequencyMatrix({
  monthlyFrequency,
  season,
  streetName,
}: {
  monthlyFrequency: number[];
  season: HotspotSeason;
  streetName: string;
}) {
  const maxVal = Math.max(6, ...monthlyFrequency);
  const svgWidth = 396;
  const svgHeight = 148;
  const padLeft = 24;
  const padRight = 6;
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
        aria-label={`January to December historical flood frequency matrix for ${streetName}`}
      >
        {season === "jul-aug" ? (
          <rect
            x={padLeft + 6 * slotWidth + 1}
            y={padTop - 4}
            width={slotWidth * 2 - 2}
            height={plotHeight + 5}
            rx={2}
            fill="rgba(194, 59, 18, 0.08)"
            stroke="#eba085"
            strokeWidth={1}
            strokeDasharray="3 2"
          />
        ) : null}
        {season === "sep-oct" ? (
          <rect
            x={padLeft + 8 * slotWidth + 1}
            y={padTop - 4}
            width={slotWidth * 2 - 2}
            height={plotHeight + 5}
            rx={2}
            fill="rgba(166, 19, 47, 0.08)"
            stroke="#e48fa0"
            strokeWidth={1}
            strokeDasharray="3 2"
          />
        ) : null}

        {gridTicks.map((tick) => {
          const y = padTop + plotHeight - (tick / maxVal) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={y}
                y2={y}
                stroke={tick === 0 ? "#9e937f" : "#d4cbb9"}
                strokeWidth={1}
                strokeDasharray={tick === 0 ? undefined : "2 3"}
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="9.5"
                fill="#5d6a75"
                fontFamily="var(--font-chivo-mono), ui-monospace, monospace"
                className="tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {monthlyFrequency.map((count, idx) => {
          const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
          const barHeight =
            count > 0 ? Math.max(5, (count / maxVal) * plotHeight) : 2;
          const y = padTop + plotHeight - barHeight;

          const isJulySpike = idx === 6;
          const isSepOctSpike = idx === 8 || idx === 9;
          const barFill =
            count === 0
              ? "#d4cbb9"
              : isSepOctSpike
                ? "#a6132f"
                : isJulySpike
                  ? "#a3300d"
                  : "#16598f";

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
                rx={1}
                fill={barFill}
                opacity={count === 0 ? 0.7 : 0.94}
              />
              {count > 0 ? (
                <text
                  x={x + barWidth / 2}
                  y={y - 4}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-chivo-mono), ui-monospace, monospace"
                  fill={
                    isSepOctSpike
                      ? "#a6132f"
                      : isJulySpike
                        ? "#a3300d"
                        : "#141c24"
                  }
                  className="tabular-nums"
                >
                  {count}
                </text>
              ) : null}
              <text
                x={x + barWidth / 2}
                y={svgHeight - 6}
                textAnchor="middle"
                fontSize="9.5"
                fontFamily="var(--font-chivo-mono), ui-monospace, monospace"
                fontWeight={isJulySpike || isSepOctSpike ? "700" : "500"}
                fill={
                  isSepOctSpike
                    ? "#a6132f"
                    : isJulySpike
                      ? "#a3300d"
                      : "#3c4a57"
                }
              >
                {MONTH_LABELS[idx]}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--rule-hairline)] text-[11px] text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="h-2 w-2 rounded-[1px] bg-[var(--risk-warning)]" />
            Jul surge
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="h-2 w-2 rounded-[1px] bg-[var(--risk-critical)]" />
            Sep-Oct tide
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="h-2 w-2 rounded-[1px] bg-[var(--tide-blue)]" />
            Baseline
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap shrink-0">
          events/mo
        </span>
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
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const rankedStreets = useMemo(() => {
    return HCMC_STREETS.map((street) => ({
      street,
      stat: getHotspotMetricValue(street, metric, season),
    })).sort(
      (a, b) =>
        b.stat.value - a.stat.value || b.stat.riskScore - a.stat.riskScore
    );
  }, [metric, season]);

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
  const selectedPeakAdjustedCm = selectedAllMetrics.depth.value;
  const selectedRank =
    rankedStreets.findIndex((item) => item.street.id === selectedStreet.id) + 1;

  const activeMetricDescription =
    metric === "frequency"
      ? "Annual flood events"
      : metric === "depth"
        ? "Adjusted peak depth"
        : "Motorbike & property risk";

  return (
    <div className="w-full lg:h-[calc(100vh-48px)] lg:grid lg:grid-cols-[minmax(0,1fr)_460px] lg:overflow-hidden">
      <h1 className="sr-only">
        3D Hotspot Mapping: Ho Chi Minh City Chronic Flood Corridors
      </h1>

      {/* Left: Edge-to-edge 3D MapLibre canvas with floating HUD strips */}
      <section
        aria-label="3D Ho Chi Minh City flood extrusion map"
        className="relative h-[440px] sm:h-[500px] lg:h-full w-full overflow-hidden bg-[var(--paper-recessed)]"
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

        {/* Top floating metric & season bar */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-12 z-30">
          <div className="pointer-events-auto inline-flex max-w-full flex-col gap-1.5 bg-[var(--paper-sheet)]/95 border border-[var(--rule-strong)] rounded-[3px] p-1.5 sm:p-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-semibold text-[var(--ink-secondary)] px-1 shrink-0">
                Metric
              </span>
              <div
                role="group"
                aria-label="3D height metric"
                className="flex flex-nowrap sm:flex-wrap gap-1 overflow-x-auto panel-scroll min-w-0"
              >
                {METRIC_OPTIONS.map((option) => {
                  const isActive = metric === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setMetric(option.id)}
                      className={`px-2 py-1 rounded-[2px] text-[11px] leading-tight whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                        isActive
                          ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold border border-[var(--shell-indigo)]"
                          : "bg-[var(--paper-ground)] text-[var(--ink-primary)] border border-[var(--rule-hairline)] hover:border-[var(--rule-strong)] font-medium"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1.5 pt-1 border-t border-[var(--rule-hairline)] min-w-0">
              <span className="text-[11px] font-semibold text-[var(--ink-secondary)] px-1 shrink-0">
                Season
              </span>
              <div
                role="group"
                aria-label="Historical season and climate filter"
                className="flex flex-nowrap sm:flex-wrap gap-1 overflow-x-auto panel-scroll min-w-0"
              >
                {SEASON_OPTIONS.map((option) => {
                  const isActive = season === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSeason(option.id)}
                      className={`px-2 py-1 rounded-[2px] text-[11px] leading-tight whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                        isActive
                          ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold border border-[var(--shell-indigo)]"
                          : "bg-[var(--paper-ground)] text-[var(--ink-primary)] border border-[var(--rule-hairline)] hover:border-[var(--rule-strong)] font-medium"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom floating Camera & Tilt Dock */}
        <div className="pointer-events-none absolute bottom-7 left-2.5 right-[62px] lg:right-auto lg:max-w-[calc(100%-78px)] z-30">
          <div className="pointer-events-auto inline-flex max-w-full flex-col bg-[var(--paper-sheet)]/95 border border-[var(--rule-strong)] rounded-[3px]">
            {dockCollapsed ? (
              <div className="flex items-center gap-2 px-2.5 py-1.5">
                <span className="text-[11px] font-semibold text-[var(--ink-primary)]">
                  Camera &amp; Scale
                </span>
                <span className="text-[11px] font-mono text-[var(--ink-secondary)] tabular-nums">
                  {PRESET_DISPLAY_LABELS[activePreset.id] ?? activePreset.label}
                </span>
                <button
                  type="button"
                  onClick={() => setRotateTrigger((prev) => prev + 1)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[var(--paper-ground)] border border-[var(--rule-hairline)] hover:border-[var(--rule-strong)] text-[11px] font-medium text-[var(--ink-primary)] cursor-pointer transition-colors duration-150"
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" />
                  <span>Rotate Orbit</span>
                </button>
                <button
                  type="button"
                  aria-expanded={false}
                  onClick={() => setDockCollapsed(false)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[var(--shell-indigo)] text-[var(--shell-ink)] hover:bg-[var(--shell-indigo-hover)] text-[11px] font-semibold cursor-pointer transition-colors duration-150"
                >
                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                  <span>Expand</span>
                </button>
              </div>
            ) : (
              <div className="p-1.5 sm:p-2 space-y-1.5">
                {/* District fly-to presets + collapse */}
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <div
                    role="group"
                    aria-label="District camera fly-to presets"
                    className="flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto panel-scroll min-w-0"
                  >
                    {DISTRICT_CAMERA_PRESETS.map((preset) => {
                      const isActive = activePresetId === preset.id;
                      const displayLabel =
                        PRESET_DISPLAY_LABELS[preset.id] ?? preset.label;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={isActive}
                          aria-label={preset.label}
                          onClick={() => handlePresetSelect(preset)}
                          className={`px-2 py-1 rounded-[2px] text-[11px] leading-tight whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                            isActive
                              ? "bg-[var(--shell-indigo)] text-[var(--shell-ink)] font-semibold border border-[var(--shell-indigo)]"
                              : "bg-[var(--paper-ground)] text-[var(--ink-primary)] border border-[var(--rule-hairline)] hover:border-[var(--rule-strong)] font-medium"
                          }`}
                        >
                          {displayLabel}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    aria-expanded={true}
                    aria-label="Collapse camera and legend dock"
                    onClick={() => setDockCollapsed(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] bg-[var(--paper-ground)] border border-[var(--rule-hairline)] hover:border-[var(--rule-strong)] text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors duration-150 shrink-0"
                  >
                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                    <span>Hide</span>
                  </button>
                </div>

                {/* Tilt slider, Rotate Orbit, and 4-tier legend */}
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pt-1.5 border-t border-[var(--rule-hairline)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                      <span>3D Tilt</span>
                      <input
                        type="range"
                        min={0}
                        max={65}
                        step={1}
                        value={pitchDeg}
                        onChange={(e) => setPitchDeg(Number(e.target.value))}
                        aria-label="3D map tilt pitch from 0 to 65 degrees"
                        className="civic-slider w-16 sm:w-24"
                      />
                      <span className="w-10 text-right font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                        {pitchDeg} deg
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setRotateTrigger((prev) => prev + 1)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-[2px] bg-[var(--paper-ground)] border border-[var(--rule-strong)] text-[11px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--paper-recessed)] cursor-pointer transition-colors duration-150"
                    >
                      <RotateCw className="h-3 w-3" aria-hidden="true" />
                      <span>Rotate Orbit</span>
                    </button>
                  </div>

                  <div
                    aria-label="Flood severity height scale"
                    className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums text-[var(--ink-primary)]"
                  >
                    {LEGEND_TIERS.map((tier) => (
                      <span
                        key={tier.level}
                        className="inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-[1px] shrink-0"
                          style={{ backgroundColor: RISK_META[tier.level].hex }}
                        />
                        <span>{tier.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <FloodChatWidget
          onSelectStreet={(streetId) => {
            const matched = HCMC_STREETS.find((s) => s.id === streetId);
            if (matched) {
              handleRankedStreetClick(matched);
            } else {
              setSelectedStreetId(streetId);
            }
          }}
          positionClassName="bottom-7 right-2.5 z-40"
        />
      </section>

      {/* Right: Docked Inspector partitioned by 1px hairline rules */}
      <aside
        aria-label="Selected hotspot details and ranked corridor index"
        className="border-t lg:border-t-0 lg:border-l border-[var(--rule-strong)] bg-[var(--paper-ground)] lg:h-full lg:overflow-y-auto panel-scroll"
      >
        {/* Band 1: Selected 3D Hotspot Profile + Live FloodDepthGauge */}
        <section
          aria-label="Selected 3D hotspot profile"
          className="bg-[var(--paper-sheet)] border-b border-[var(--rule-hairline)] p-4 space-y-3.5"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[2px] bg-[var(--shell-indigo)] text-[var(--shell-ink)] text-[11px] font-mono font-semibold tabular-nums">
                Rank #{selectedRank}
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[2px] bg-[var(--paper-ground)] border border-[var(--rule-hairline)] text-[var(--ink-secondary)] text-[11px] font-medium">
                {selectedStreet.district}
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[2px] bg-[var(--paper-ground)] border border-[var(--rule-hairline)] text-[var(--ink-secondary)] text-[11px] font-mono tabular-nums">
                {selectedStreet.sensorId}
              </span>
            </div>

            <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] leading-tight">
              {selectedStreet.name}
            </h2>

            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Elevation{" "}
              <span className="font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                {selectedStreet.elevationM.toFixed(2)} m ASL
              </span>
              , {selectedStreet.curbStatus.toLowerCase()}, drainage{" "}
              <span className="font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                {Math.round(selectedStreet.drainageScore * 100)}% clear
              </span>
            </p>
          </div>

          {/* Monumental active metric readout side-by-side with calibrated FloodDepthGauge */}
          <div className="pt-3 border-t border-[var(--rule-hairline)] grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_216px] items-center gap-3">
            <div className="min-w-0 space-y-2">
              <div>
                <p className="text-xs font-medium text-[var(--ink-secondary)]">
                  {activeMetricDescription}
                </p>
                <p
                  className="mt-0.5 font-mono text-[32px] sm:text-[36px] font-bold leading-none tracking-[-0.03em] tabular-nums"
                  style={{ color: selectedRiskMeta.hex }}
                >
                  {selectedStat.formatted}
                </p>
              </div>

              <div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-[2px] border text-[11px] font-semibold ${selectedRiskMeta.bgClass} ${selectedRiskMeta.textClass} ${selectedRiskMeta.borderClass}`}
                >
                  {selectedRiskMeta.label}
                </span>
              </div>

              <div className="pt-1.5 border-t border-[var(--rule-hairline)] grid grid-cols-3 gap-1.5 text-[11px]">
                <div>
                  <span className="block text-[var(--ink-muted)]">Freq</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                    {selectedAllMetrics.frequency.formatted}
                  </span>
                </div>
                <div>
                  <span className="block text-[var(--ink-muted)]">Depth</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                    {selectedAllMetrics.depth.formatted}
                  </span>
                </div>
                <div>
                  <span className="block text-[var(--ink-muted)]">Risk</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                    {selectedAllMetrics.risk.formatted}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0 min-w-[216px]">
              <FloodDepthGauge
                depthCm={selectedPeakAdjustedCm}
                primaryLabel="Peak Depth"
                compact
              />
            </div>
          </div>

          {/* Primary historical drivers as flat 2px hairline tags */}
          <div className="pt-3 border-t border-[var(--rule-hairline)] space-y-1.5">
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              Primary historical drivers
            </p>
            <div className="flex flex-wrap gap-1.5">
              {selectedStreet.primaryDrivers.map((driver) => (
                <span
                  key={driver}
                  className="inline-flex items-center px-2 py-0.5 rounded-[2px] bg-[var(--paper-ground)] border border-[var(--rule-hairline)] text-[var(--ink-primary)] text-[11px] font-medium"
                >
                  {driver}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Band 2: Jan-Dec Monthly Flood Matrix & Impact Ledger */}
        <section
          aria-label="Monthly flood matrix and resident impact ledger"
          className="border-b border-[var(--rule-hairline)] p-4 space-y-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Jan-Dec Monthly Flood Matrix
              </h3>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                Workshop logs note sharp July monsoon unpredictability and Sep-Oct peak tide surges.
              </p>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] bg-[var(--paper-sheet)] border border-[var(--rule-hairline)] text-[11px] font-mono font-semibold text-[var(--ink-primary)] tabular-nums shrink-0">
              {selectedStreet.historicalEventsPerYear}/yr base
            </span>
          </div>

          <div className="bg-[var(--paper-sheet)] border border-[var(--rule-hairline)] rounded-[3px] p-3">
            <MonthlyFrequencyMatrix
              monthlyFrequency={selectedStreet.monthlyFrequency}
              season={season}
              streetName={selectedStreet.shortName}
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {selectedStreet.impactSummary}
            </p>

            <div className="border-y border-[var(--rule-hairline)] divide-y divide-[var(--rule-hairline)] text-xs">
              <div className="py-2 grid grid-cols-[166px_minmax(0,1fr)] items-baseline gap-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                  <Clock
                    className="h-3.5 w-3.5 text-[var(--shell-indigo)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Commute delay</span>
                </span>
                <span className="font-mono font-medium text-[var(--ink-primary)] tabular-nums">
                  {selectedStreet.commuteDelayRange}
                </span>
              </div>

              <div className="py-2 grid grid-cols-[166px_minmax(0,1fr)] items-baseline gap-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                  <Wrench
                    className="h-3.5 w-3.5 text-[var(--risk-warning)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Motorbike repair exposure</span>
                </span>
                <span className="text-[var(--ink-secondary)]">
                  {selectedStreet.motorbikeRepairExposure}
                </span>
              </div>

              <div className="py-2 grid grid-cols-[166px_minmax(0,1fr)] items-baseline gap-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                  <Droplets
                    className="h-3.5 w-3.5 text-[var(--risk-critical)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Post-flood cleanup</span>
                </span>
                <span className="text-[var(--ink-secondary)]">
                  {selectedStreet.postFloodNote}
                </span>
              </div>
            </div>
          </div>

          <Link
            href={`/navigate?avoid=${selectedStreet.id}`}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[3px] bg-[var(--shell-indigo)] hover:bg-[var(--shell-indigo-hover)] text-[var(--shell-ink)] text-xs sm:text-[13px] font-semibold transition-colors duration-150"
          >
            <Navigation className="h-4 w-4" aria-hidden="true" />
            <span>Route around {selectedStreet.shortName}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Band 3: Ranked Chronic 10-Corridor Index */}
        <section
          aria-label="Ranked chronic 10-corridor index"
          className="p-4 space-y-2.5"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Ranked Chronic 10-Corridor Index
            </h3>
            <span className="text-[11px] font-mono text-[var(--ink-muted)] whitespace-nowrap shrink-0">
              Click to fly 3D view
            </span>
          </div>

          <div className="border-y border-[var(--rule-strong)]">
            <div className="grid grid-cols-[34px_minmax(0,1fr)_52px_66px] gap-2 px-2 py-1.5 border-b border-[var(--rule-hairline)] bg-[var(--paper-recessed)] text-[11px] font-semibold text-[var(--ink-secondary)]">
              <span>Rank</span>
              <span>Corridor &amp; District</span>
              <span className="text-right">Elev m</span>
              <span className="text-right">Metric</span>
            </div>

            <div
              className="divide-y divide-[var(--rule-hairline)]"
              role="list"
              aria-label="All 10 ranked Ho Chi Minh City flood hotspots"
            >
              {rankedStreets.map(({ street, stat }, idx) => {
                const isSelected = street.id === selectedStreet.id;
                const riskHex = RISK_META[stat.riskLevel].hex;

                return (
                  <button
                    key={street.id}
                    type="button"
                    role="listitem"
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => handleRankedStreetClick(street)}
                    className={`w-full text-left grid grid-cols-[34px_minmax(0,1fr)_52px_66px] items-center gap-2 px-2 py-2 cursor-pointer transition-colors duration-150 ${
                      isSelected
                        ? "bg-[var(--tide-blue-bg)]"
                        : "bg-[var(--paper-sheet)] hover:bg-[var(--paper-recessed)]"
                    }`}
                  >
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isSelected
                          ? "text-[var(--shell-indigo)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="h-2 w-2 rounded-[1px] shrink-0"
                          style={{ backgroundColor: riskHex }}
                        />
                        <span
                          className={`text-xs font-semibold truncate ${
                            isSelected
                              ? "text-[var(--shell-indigo)]"
                              : "text-[var(--ink-primary)]"
                          }`}
                        >
                          {street.name}
                        </span>
                      </span>
                      <span className="block pl-3.5 text-[11px] text-[var(--ink-secondary)] truncate">
                        {street.district}
                      </span>
                    </span>

                    <span className="font-mono text-[11px] text-right text-[var(--ink-secondary)] tabular-nums">
                      {street.elevationM.toFixed(2)}
                    </span>

                    <span
                      className="font-mono text-xs font-bold text-right tabular-nums"
                      style={{ color: riskHex }}
                    >
                      {stat.formatted}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
