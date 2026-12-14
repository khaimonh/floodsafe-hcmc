"use client";

import { useMemo, useState } from "react";
import {
  build12HourForecastSeries,
  classifyRisk,
  RISK_META,
  type ForecastParams,
  type TimeHorizonHours,
} from "@/data/hcmcFloodData";

export interface ForecastTimelineChartProps {
  params: ForecastParams;
  selectedStreetId: string;
  selectedStreetName: string;
  onSelectHorizon?: (horizon: TimeHorizonHours) => void;
}

const VALID_HORIZONS = new Set<number>([0, 1, 2, 3, 6]);

const SVG_WIDTH = 760;
const SVG_HEIGHT = 276;
const MARGIN = { top: 26, right: 52, bottom: 32, left: 46 };
const PLOT_W = SVG_WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = SVG_HEIGHT - MARGIN.top - MARGIN.bottom;
const X_PAD = 20;

const TIDE_MIN_M = 0.6;
const TIDE_MAX_M = 2.0;
const RAIN_SCALE_MAX = 135;

function buildSmoothLinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const n = points.length;
  const slopes: number[] = new Array(n).fill(0);
  const dx: number[] = [];
  const dy: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    const deltaX = points[i + 1].x - points[i].x || 1;
    const deltaY = points[i + 1].y - points[i].y;
    dx.push(deltaX);
    dy.push(deltaY / deltaX);
  }

  slopes[0] = dy[0];
  slopes[n - 1] = dy[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (dy[i - 1] * dy[i] <= 0) {
      slopes[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      slopes[i] = (w1 + w2) / (w1 / dy[i - 1] + w2 / dy[i]);
    }
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const seg = dx[i] / 3;
    const cp1x = points[i].x + seg;
    const cp1y = points[i].y + slopes[i] * seg;
    const cp2x = points[i + 1].x - seg;
    const cp2y = points[i + 1].y - slopes[i + 1] * seg;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${points[i + 1].x.toFixed(1)} ${points[i + 1].y.toFixed(1)}`;
  }
  return d;
}

export function ForecastTimelineChart({
  params,
  selectedStreetId,
  selectedStreetName,
  onSelectHorizon,
}: ForecastTimelineChartProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const series = useMemo(
    () => build12HourForecastSeries(params, selectedStreetId),
    [params, selectedStreetId]
  );

  const maxDepthScale = useMemo(() => {
    const maxSeriesDepth = Math.max(
      40,
      ...series.map((pt) => Math.max(pt.homeDepthCm, pt.cityPeakDepthCm))
    );
    return Math.min(80, Math.max(50, Math.ceil((maxSeriesDepth + 6) / 10) * 10));
  }, [series]);

  const xForIndex = (index: number) =>
    MARGIN.left + X_PAD + (index / 12) * (PLOT_W - X_PAD * 2);

  const yForDepth = (cm: number) =>
    MARGIN.top + PLOT_H - (Math.max(0, cm) / maxDepthScale) * PLOT_H;

  const yForTide = (meters: number) => {
    const ratio = (meters - TIDE_MIN_M) / (TIDE_MAX_M - TIDE_MIN_M);
    const clamped = Math.max(0, Math.min(1, ratio));
    return MARGIN.top + PLOT_H - clamped * PLOT_H;
  };

  const streetPoints = series.map((pt, idx) => ({
    x: xForIndex(idx),
    y: yForDepth(pt.homeDepthCm),
  }));
  const cityPeakPoints = series.map((pt, idx) => ({
    x: xForIndex(idx),
    y: yForDepth(pt.cityPeakDepthCm),
  }));
  const tidePoints = series.map((pt, idx) => ({
    x: xForIndex(idx),
    y: yForTide(pt.tideMeters),
  }));

  const streetPath = buildSmoothLinePath(streetPoints);
  const cityPeakPath = buildSmoothLinePath(cityPeakPoints);
  const tidePath = buildSmoothLinePath(tidePoints);

  const bottomY = MARGIN.top + PLOT_H;
  const streetAreaPath =
    streetPoints.length > 0
      ? `${streetPath} L ${streetPoints[streetPoints.length - 1].x.toFixed(1)} ${bottomY.toFixed(1)} L ${streetPoints[0].x.toFixed(1)} ${bottomY.toFixed(1)} Z`
      : "";

  const depthTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let d = 0; d <= maxDepthScale; d += 20) {
      ticks.push(d);
    }
    if (ticks[ticks.length - 1] !== maxDepthScale) {
      ticks.push(maxDepthScale);
    }
    return ticks;
  }, [maxDepthScale]);

  const tideTicks = [0.8, 1.2, 1.6, 2.0];
  const bikeLimitY = yForDepth(20);
  const homeEntryY = yForDepth(30);
  const activeHorizonX = xForIndex(params.horizonHours);

  const inspectIndex = hoveredHour ?? params.horizonHours;
  const inspectPoint = series[inspectIndex] ?? series[0];
  const inspectRisk = RISK_META[classifyRisk(inspectPoint.homeDepthCm)];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            12-Hour Flood Timeline ({selectedStreetName})
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Hover or tab across hours to inspect predicted depth (cm), rainfall (mm/h), and river tide (m).
          </p>
        </div>

        {/* Clean legend with explicit units */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#be123c]" aria-hidden="true" />
            <span>Street depth (cm)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dotted border-[#94a3b8]" aria-hidden="true" />
            <span>City peak (cm)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-[#476b8c]" aria-hidden="true" />
            <span>Saigon tide (m)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#93c5fd]" aria-hidden="true" />
            <span>Rainfall (mm/h)</span>
          </span>
        </div>
      </div>

      {/* Live readout strip above SVG */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--brand-primary)]">
            {inspectPoint.label}
            {hoveredHour === null ? " (Active Horizon)" : ""}
          </span>
          <span className={`inline-flex items-center rounded-md px-2 py-0.5 font-semibold ${inspectRisk.bgClass} ${inspectRisk.textClass}`}>
            {inspectPoint.homeDepthCm} cm
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-secondary)]">
          <span>
            City peak:{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              {inspectPoint.cityPeakDepthCm} cm
            </strong>
          </span>
          <span>
            Rain:{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              {inspectPoint.rainfallMmHr} mm/h
            </strong>
          </span>
          <span>
            Tide:{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              {inspectPoint.tideMeters.toFixed(2)} m
            </strong>
          </span>
        </div>
      </div>

      <div
        className="w-full overflow-x-auto"
        role="region"
        aria-label={`12-hour flood depth forecast chart for ${selectedStreetName}`}
      >
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full min-w-[540px] h-auto block select-none"
        >
          <defs>
            <linearGradient id="floodDepthAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#be123c" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#be123c" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal depth gridlines & left Y-axis labels */}
          {depthTicks.map((tick) => {
            const y = yForDepth(tick);
            return (
              <g key={`depth-tick-${tick}`}>
                <line
                  x1={MARGIN.left}
                  y1={y}
                  x2={MARGIN.left + PLOT_W}
                  y2={y}
                  stroke={tick === 0 ? "#cbd5e1" : "#e2e8f0"}
                  strokeWidth={tick === 0 ? 1.2 : 1}
                />
                <text
                  x={MARGIN.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748b"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Left Y-axis unit label */}
          <text
            x={MARGIN.left - 8}
            y={MARGIN.top - 10}
            textAnchor="end"
            fontSize="10.5"
            fontWeight="600"
            fill="#475569"
          >
            cm
          </text>

          {/* Right Y-axis tide ticks & unit */}
          {tideTicks.map((tide) => {
            const y = yForTide(tide);
            return (
              <text
                key={`tide-tick-${tide}`}
                x={MARGIN.left + PLOT_W + 8}
                y={y + 4}
                textAnchor="start"
                fontSize="11"
                fill="#476b8c"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {tide.toFixed(1)}
              </text>
            );
          })}
          <text
            x={MARGIN.left + PLOT_W + 8}
            y={MARGIN.top - 10}
            textAnchor="start"
            fontSize="10.5"
            fontWeight="600"
            fill="#476b8c"
          >
            m tide
          </text>

          {/* Active horizon vertical highlight band */}
          <rect
            x={activeHorizonX - 15}
            y={MARGIN.top}
            width={30}
            height={PLOT_H}
            rx={6}
            fill="#0b4f8c"
            fillOpacity={0.08}
          />
          <line
            x1={activeHorizonX}
            y1={MARGIN.top}
            x2={activeHorizonX}
            y2={bottomY}
            stroke="#0b4f8c"
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
          <g transform={`translate(${activeHorizonX}, ${MARGIN.top - 18})`}>
            <rect
              x={-22}
              y={0}
              width={44}
              height={16}
              rx={8}
              fill="#0b4f8c"
            />
            <text
              x={0}
              y={11.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#ffffff"
            >
              {series[params.horizonHours]?.label ?? "+2h"}
            </text>
          </g>

          {/* Subtle rainfall vertical bars in background */}
          {series.map((pt, idx) => {
            const x = xForIndex(idx);
            const barH = Math.max(
              2,
              (Math.min(RAIN_SCALE_MAX, pt.rainfallMmHr) / RAIN_SCALE_MAX) *
                (PLOT_H * 0.5)
            );
            const barY = bottomY - barH;
            const isHighlighted = idx === inspectIndex;
            return (
              <rect
                key={`rain-${pt.hourOffset}`}
                x={x - 10}
                y={barY}
                width={20}
                height={barH}
                rx={3}
                fill="#60a5fa"
                fillOpacity={isHighlighted ? 0.42 : 0.24}
              />
            );
          })}

          {/* 20 cm bike exhaust limit dashed threshold */}
          <line
            x1={MARGIN.left}
            y1={bikeLimitY}
            x2={MARGIN.left + PLOT_W}
            y2={bikeLimitY}
            stroke="#c2410c"
            strokeWidth={1.4}
            strokeDasharray="5 4"
          />
          <rect
            x={MARGIN.left + 6}
            y={bikeLimitY + 3}
            width={142}
            height={16}
            rx={4}
            fill="#ffffff"
            fillOpacity={0.9}
          />
          <text
            x={MARGIN.left + 10}
            y={bikeLimitY + 14.5}
            fontSize="10.5"
            fontWeight="600"
            fill="#c2410c"
          >
            20 cm bike exhaust limit
          </text>

          {/* 30 cm ground-floor entry dashed threshold */}
          <line
            x1={MARGIN.left}
            y1={homeEntryY}
            x2={MARGIN.left + PLOT_W}
            y2={homeEntryY}
            stroke="#be123c"
            strokeWidth={1.4}
            strokeDasharray="5 4"
          />
          <rect
            x={MARGIN.left + 6}
            y={homeEntryY - 19}
            width={150}
            height={16}
            rx={4}
            fill="#ffffff"
            fillOpacity={0.9}
          />
          <text
            x={MARGIN.left + 10}
            y={homeEntryY - 7.5}
            fontSize="10.5"
            fontWeight="600"
            fill="#be123c"
          >
            30 cm ground-floor entry
          </text>

          {/* Faint city peak depth curve */}
          <path
            d={cityPeakPath}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={1.75}
            strokeDasharray="2 3"
          />

          {/* Saigon River Tide curve */}
          <path
            d={tidePath}
            fill="none"
            stroke="#476b8c"
            strokeWidth={2}
            strokeDasharray="5 4"
          />

          {/* Selected street depth area + bold curve */}
          {streetAreaPath ? (
            <path d={streetAreaPath} fill="url(#floodDepthAreaGradient)" />
          ) : null}
          <path
            d={streetPath}
            fill="none"
            stroke="#be123c"
            strokeWidth={2.75}
            strokeLinecap="round"
          />

          {/* Hover crosshair line */}
          {hoveredHour !== null ? (
            <line
              x1={xForIndex(hoveredHour)}
              y1={MARGIN.top}
              x2={xForIndex(hoveredHour)}
              y2={bottomY}
              stroke="#64748b"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
          ) : null}

          {/* Data point nodes & X-axis labels */}
          {series.map((pt, idx) => {
            const x = xForIndex(idx);
            const yDepth = yForDepth(pt.homeDepthCm);
            const yTide = yForTide(pt.tideMeters);
            const ptRisk = RISK_META[classifyRisk(pt.homeDepthCm)];
            const isInspected = idx === inspectIndex;
            const isSelectableHorizon = VALID_HORIZONS.has(pt.hourOffset);

            return (
              <g key={`pt-${pt.hourOffset}`}>
                <text
                  x={x}
                  y={SVG_HEIGHT - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={
                    pt.hourOffset === params.horizonHours || isInspected
                      ? "700"
                      : "500"
                  }
                  fill={
                    pt.hourOffset === params.horizonHours
                      ? "#0b4f8c"
                      : "#64748b"
                  }
                >
                  {pt.label}
                </text>

                {isInspected ? (
                  <circle
                    cx={x}
                    cy={yTide}
                    r={3.5}
                    fill="#476b8c"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                ) : null}

                <circle
                  cx={x}
                  cy={yDepth}
                  r={isInspected ? 5.5 : 3.2}
                  fill={ptRisk.hex}
                  stroke="#ffffff"
                  strokeWidth={isInspected ? 2 : 1.5}
                />

                {/* Interactive column hit area */}
                <rect
                  x={x - 24}
                  y={MARGIN.top}
                  width={48}
                  height={PLOT_H + 22}
                  fill="transparent"
                  className={
                    isSelectableHorizon && onSelectHorizon
                      ? "cursor-pointer"
                      : "cursor-crosshair"
                  }
                  tabIndex={0}
                  role="button"
                  aria-label={`${pt.label}: ${pt.homeDepthCm} cm predicted depth, ${pt.rainfallMmHr} mm/h rain, ${pt.tideMeters.toFixed(2)} m tide`}
                  onMouseEnter={() => setHoveredHour(idx)}
                  onMouseLeave={() => setHoveredHour(null)}
                  onFocus={() => setHoveredHour(idx)}
                  onBlur={() => setHoveredHour(null)}
                  onClick={() => {
                    if (isSelectableHorizon && onSelectHorizon) {
                      onSelectHorizon(pt.hourOffset as TimeHorizonHours);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (
                      (e.key === "Enter" || e.key === " ") &&
                      isSelectableHorizon &&
                      onSelectHorizon
                    ) {
                      e.preventDefault();
                      onSelectHorizon(pt.hourOffset as TimeHorizonHours);
                    }
                  }}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
