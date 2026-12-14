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
const VISIBLE_X_TICKS = new Set<number>([0, 1, 2, 3, 6, 9, 12]);

const SVG_WIDTH = 412;
const SVG_HEIGHT = 216;
const MARGIN = { top: 24, right: 36, bottom: 24, left: 30 };
const PLOT_W = SVG_WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = SVG_HEIGHT - MARGIN.top - MARGIN.bottom;
const X_PAD = 12;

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

  const peakStreetDepth = useMemo(
    () => Math.max(...series.map((pt) => pt.homeDepthCm)),
    [series]
  );
  const depthCurveColor = peakStreetDepth >= 35 ? "#a6132f" : "#a3300d";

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
    <div className="bg-[var(--paper-sheet)] border border-[var(--rule-hairline)] rounded-[3px] p-3 space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-[var(--ink-primary)]">
          12-Hour Flood &amp; Tide Forecast ({selectedStreetName})
        </h3>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 rounded-[1px]"
              style={{ backgroundColor: depthCurveColor }}
              aria-hidden="true"
            />
            <span>Depth</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-3 border-t border-dotted border-[var(--rule-strong)]"
              aria-hidden="true"
            />
            <span>City peak</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-3 border-t-2 border-dashed border-[#16598f]"
              aria-hidden="true"
            />
            <span>Tide</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 rounded-[1px] bg-[#9bc0df]"
              aria-hidden="true"
            />
            <span>Rain</span>
          </span>
        </div>
      </div>

      {/* Live readout row separated by hairline rules */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-y border-[var(--rule-hairline)] bg-[var(--paper-ground)]/60 px-2 font-mono text-[11px] tabular-nums">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[var(--shell-indigo)]">
            {inspectPoint.label}
            {hoveredHour === null ? " Active" : ""}
          </span>
          <span
            className={`inline-flex items-center rounded-[2px] border px-1.5 py-0.5 font-semibold ${inspectRisk.bgClass} ${inspectRisk.textClass} ${inspectRisk.borderClass}`}
          >
            {inspectPoint.homeDepthCm} cm
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[var(--ink-secondary)]">
          <span>
            Peak{" "}
            <strong className="font-semibold text-[var(--ink-primary)]">
              {inspectPoint.cityPeakDepthCm} cm
            </strong>
          </span>
          <span>
            Rain{" "}
            <strong className="font-semibold text-[var(--ink-primary)]">
              {inspectPoint.rainfallMmHr} mm/h
            </strong>
          </span>
          <span>
            Tide{" "}
            <strong className="font-semibold text-[#16598f]">
              {inspectPoint.tideMeters.toFixed(2)} m
            </strong>
          </span>
        </div>
      </div>

      <div
        className="w-full"
        role="region"
        aria-label={`12-hour flood depth forecast chart for ${selectedStreetName}`}
      >
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full h-auto block select-none"
        >
          <defs>
            <linearGradient
              id="floodDepthAreaForecast"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={depthCurveColor} stopOpacity="0.16" />
              <stop offset="100%" stopColor={depthCurveColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal depth gridlines & left Y-axis ticks */}
          {depthTicks.map((tick) => {
            const y = yForDepth(tick);
            return (
              <g key={`depth-tick-${tick}`}>
                <line
                  x1={MARGIN.left}
                  y1={y}
                  x2={MARGIN.left + PLOT_W}
                  y2={y}
                  stroke={tick === 0 ? "#9e937f" : "#d4cbb9"}
                  strokeWidth={tick === 0 ? 1.1 : 0.75}
                />
                <text
                  x={MARGIN.left - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="#475569"
                  style={{
                    fontFamily: "var(--font-chivo-mono), monospace",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {tick}
                </text>
              </g>
            );
          })}

          <text
            x={MARGIN.left - 6}
            y={MARGIN.top - 9}
            textAnchor="end"
            fontSize="9.5"
            fontWeight="600"
            fill="#3c4a57"
            style={{ fontFamily: "var(--font-chivo-mono), monospace" }}
          >
            cm
          </text>

          {/* Right Y-axis tide ticks & unit */}
          {tideTicks.map((tide) => {
            const y = yForTide(tide);
            return (
              <text
                key={`tide-tick-${tide}`}
                x={MARGIN.left + PLOT_W + 6}
                y={y + 3}
                textAnchor="start"
                fontSize="10"
                fill="#16598f"
                style={{
                  fontFamily: "var(--font-chivo-mono), monospace",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {tide.toFixed(1)}
              </text>
            );
          })}
          <text
            x={MARGIN.left + PLOT_W + 6}
            y={MARGIN.top - 9}
            textAnchor="start"
            fontSize="9.5"
            fontWeight="600"
            fill="#16598f"
            style={{ fontFamily: "var(--font-chivo-mono), monospace" }}
          >
            m tide
          </text>

          {/* Active horizon column highlight */}
          <rect
            x={activeHorizonX - 10}
            y={MARGIN.top}
            width={20}
            height={PLOT_H}
            fill="#102a43"
            fillOpacity={0.06}
          />
          <line
            x1={activeHorizonX}
            y1={MARGIN.top}
            x2={activeHorizonX}
            y2={bottomY}
            stroke="#102a43"
            strokeWidth={1.25}
            strokeDasharray="3 3"
          />
          <g transform={`translate(${activeHorizonX}, ${MARGIN.top - 19})`}>
            <rect
              x={-16}
              y={0}
              width={32}
              height={15}
              rx={2}
              fill="#102a43"
            />
            <text
              x={0}
              y={10.5}
              textAnchor="middle"
              fontSize="9"
              fontWeight="600"
              fill="#f7f4ec"
              style={{
                fontFamily: "var(--font-chivo-mono), monospace",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {series[params.horizonHours]?.label ?? "+2h"}
            </text>
          </g>

          {/* Rainfall bars */}
          {series.map((pt, idx) => {
            const x = xForIndex(idx);
            const barH = Math.max(
              2,
              (Math.min(RAIN_SCALE_MAX, pt.rainfallMmHr) / RAIN_SCALE_MAX) *
                (PLOT_H * 0.48)
            );
            const barY = bottomY - barH;
            const isHighlighted = idx === inspectIndex;
            return (
              <rect
                key={`rain-${pt.hourOffset}`}
                x={x - 7}
                y={barY}
                width={14}
                height={barH}
                rx={1}
                fill="#9bc0df"
                fillOpacity={isHighlighted ? 0.9 : 0.55}
              />
            );
          })}

          {/* 20 cm bike datum line */}
          <line
            x1={MARGIN.left}
            y1={bikeLimitY}
            x2={MARGIN.left + PLOT_W}
            y2={bikeLimitY}
            stroke="#a3300d"
            strokeWidth={1.25}
            strokeDasharray="4 3"
          />
          <rect
            x={MARGIN.left + 4}
            y={bikeLimitY + 2}
            width={74}
            height={14}
            rx={2}
            fill="#fcfaf5"
            fillOpacity={0.95}
          />
          <text
            x={MARGIN.left + 7}
            y={bikeLimitY + 12}
            fontSize="9.5"
            fontWeight="600"
            fill="#a3300d"
            style={{
              fontFamily: "var(--font-chivo-mono), monospace",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            20 cm bike
          </text>

          {/* 30 cm doorway datum line */}
          <line
            x1={MARGIN.left}
            y1={homeEntryY}
            x2={MARGIN.left + PLOT_W}
            y2={homeEntryY}
            stroke="#a6132f"
            strokeWidth={1.25}
            strokeDasharray="4 3"
          />
          <rect
            x={MARGIN.left + 4}
            y={homeEntryY - 16}
            width={92}
            height={14}
            rx={2}
            fill="#fcfaf5"
            fillOpacity={0.95}
          />
          <text
            x={MARGIN.left + 7}
            y={homeEntryY - 5.5}
            fontSize="9.5"
            fontWeight="600"
            fill="#a6132f"
            style={{
              fontFamily: "var(--font-chivo-mono), monospace",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            30 cm doorway
          </text>

          {/* Faint city peak depth curve */}
          <path
            d={cityPeakPath}
            fill="none"
            stroke="#9e937f"
            strokeWidth={1.4}
            strokeDasharray="2 3"
          />

          {/* Saigon River Tide curve */}
          <path
            d={tidePath}
            fill="none"
            stroke="#16598f"
            strokeWidth={1.85}
            strokeDasharray="4 3"
          />

          {/* Selected street depth area and curve */}
          {streetAreaPath ? (
            <path d={streetAreaPath} fill="url(#floodDepthAreaForecast)" />
          ) : null}
          <path
            d={streetPath}
            fill="none"
            stroke={depthCurveColor}
            strokeWidth={2.4}
            strokeLinecap="round"
          />

          {/* Hover crosshair line */}
          {hoveredHour !== null ? (
            <line
              x1={xForIndex(hoveredHour)}
              y1={MARGIN.top}
              x2={xForIndex(hoveredHour)}
              y2={bottomY}
              stroke="#5d6a75"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
          ) : null}

          {/* Data nodes and X-axis tick labels */}
          {series.map((pt, idx) => {
            const x = xForIndex(idx);
            const yDepth = yForDepth(pt.homeDepthCm);
            const yTide = yForTide(pt.tideMeters);
            const ptRisk = RISK_META[classifyRisk(pt.homeDepthCm)];
            const isInspected = idx === inspectIndex;
            const isActiveHorizon = pt.hourOffset === params.horizonHours;
            const isSelectableHorizon = VALID_HORIZONS.has(pt.hourOffset);
            const showTickLabel = VISIBLE_X_TICKS.has(pt.hourOffset);

            return (
              <g key={`pt-${pt.hourOffset}`}>
                {showTickLabel ? (
                  <text
                    x={x}
                    y={SVG_HEIGHT - 7}
                    textAnchor="middle"
                    fontSize="8.8"
                    fontWeight={isActiveHorizon || isInspected ? "700" : "500"}
                    fill={isActiveHorizon ? "#102a43" : "#5d6a75"}
                    style={{
                      fontFamily: "var(--font-chivo-mono), monospace",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {pt.label}
                  </text>
                ) : null}

                {isInspected ? (
                  <circle
                    cx={x}
                    cy={yTide}
                    r={3}
                    fill="#16598f"
                    stroke="#fcfaf5"
                    strokeWidth={1.25}
                  />
                ) : null}

                <circle
                  cx={x}
                  cy={yDepth}
                  r={isInspected ? 4.5 : 2.6}
                  fill={ptRisk.hex}
                  stroke="#fcfaf5"
                  strokeWidth={isInspected ? 1.5 : 1}
                />

                {/* Interactive column hit area */}
                <rect
                  x={x - 13}
                  y={MARGIN.top}
                  width={26}
                  height={PLOT_H + 18}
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
