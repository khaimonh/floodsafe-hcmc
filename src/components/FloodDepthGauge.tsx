"use client";

import { classifyRisk, RISK_META } from "@/data/hcmcFloodData";

export interface FloodDepthGaugeProps {
  depthCm: number;
  secondaryDepthCm?: number;
  primaryLabel?: string;
  secondaryLabel?: string;
  compact?: boolean;
  maxCm?: number;
}

const TICKS = [60, 50, 40, 30, 20, 10, 0] as const;

export function FloodDepthGauge({
  depthCm,
  secondaryDepthCm,
  primaryLabel = "Predicted",
  secondaryLabel = "Direct",
  compact = false,
  maxCm = 60,
}: FloodDepthGaugeProps) {
  const clampedPrimary = Math.max(0, Math.min(maxCm, depthCm));
  const primaryRatio = clampedPrimary / maxCm;
  const primaryRisk = classifyRisk(depthCm);
  const primaryMeta = RISK_META[primaryRisk];

  const hasSecondary = typeof secondaryDepthCm === "number";
  const clampedSecondary = hasSecondary
    ? Math.max(0, Math.min(maxCm, secondaryDepthCm))
    : 0;
  const secondaryRatio = clampedSecondary / maxCm;
  const secondaryRisk = hasSecondary
    ? classifyRisk(secondaryDepthCm)
    : "safe";
  const secondaryMeta = RISK_META[secondaryRisk];

  const bikePct = (20 / maxCm) * 100;
  const doorPct = (30 / maxCm) * 100;
  const heightClass = compact ? "h-32" : "h-40";

  return (
    <div
      className="select-none"
      aria-label={`Calibrated water depth gauge reading ${depthCm} centimeters${
        hasSecondary ? ` compared with ${secondaryDepthCm} centimeters` : ""
      }`}
    >
      <div className="flex items-stretch gap-2">
        {/* Calibrated ruler ticks */}
        <div
          className={`relative ${heightClass} w-8 flex flex-col justify-between text-right pr-1 font-mono text-[10px] leading-none text-[var(--ink-muted)] tabular-nums`}
        >
          {TICKS.map((tick) => {
            const isDoor = tick === 30;
            const isBike = tick === 20;
            return (
              <div key={tick} className="relative flex items-center justify-end gap-1">
                <span
                  className={
                    isDoor
                      ? "font-semibold text-[var(--risk-critical)]"
                      : isBike
                        ? "font-semibold text-[var(--risk-warning)]"
                        : ""
                  }
                >
                  {tick}
                </span>
                <span
                  className={`inline-block h-px ${
                    isDoor
                      ? "w-2 bg-[var(--risk-critical)]"
                      : isBike
                        ? "w-2 bg-[var(--risk-warning)]"
                        : "w-1.5 bg-[var(--rule-strong)]"
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Gauge column chamber */}
        <div
          className={`relative ${heightClass} ${
            hasSecondary ? "w-20" : "w-11"
          } rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper-recessed)] overflow-hidden flex items-end gap-1 px-1 pt-0.5`}
        >
          {/* 30 cm Doorway threshold line */}
          <div
            className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[var(--risk-critical)]"
            style={{ bottom: `${doorPct}%` }}
          />
          {/* 20 cm Bike exhaust threshold line */}
          <div
            className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[var(--risk-warning)]"
            style={{ bottom: `${bikePct}%` }}
          />

          {/* Primary water column */}
          <div className="relative flex-1 h-full flex items-end">
            <div
              className="w-full h-full origin-bottom transition-transform duration-200 ease-out"
              style={{
                backgroundColor: primaryMeta.hex,
                transform: `scaleY(${Math.max(0.03, primaryRatio)})`,
              }}
            />
          </div>

          {/* Optional secondary comparison column */}
          {hasSecondary ? (
            <div className="relative flex-1 h-full flex items-end">
              <div
                className="w-full h-full origin-bottom transition-transform duration-200 ease-out opacity-85"
                style={{
                  backgroundColor: secondaryMeta.hex,
                  transform: `scaleY(${Math.max(0.03, secondaryRatio)})`,
                }}
              />
            </div>
          ) : null}
        </div>

        {/* Threshold callout labels */}
        <div className={`relative ${heightClass} flex-1 min-w-[104px] text-[10.5px]`}>
          <div
            className="absolute left-0 right-0 -translate-y-1/2 flex items-center gap-1.5"
            style={{ bottom: `${doorPct}%` }}
          >
            <span className="h-px w-2.5 bg-[var(--risk-critical)] shrink-0" />
            <span className="font-mono font-semibold text-[var(--risk-critical)] whitespace-nowrap tabular-nums">
              30 cm Doorway
            </span>
          </div>

          <div
            className="absolute left-0 right-0 -translate-y-1/2 flex items-center gap-1.5"
            style={{ bottom: `${bikePct}%` }}
          >
            <span className="h-px w-2.5 bg-[var(--risk-warning)] shrink-0" />
            <span className="font-mono font-semibold text-[var(--risk-warning)] whitespace-nowrap tabular-nums">
              20 cm Exhaust
            </span>
          </div>

          <div className="absolute bottom-0 left-0 right-0 flex flex-col gap-0.5 text-[10px] font-mono tabular-nums text-[var(--ink-secondary)]">
            <div className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-[1px] shrink-0"
                style={{ backgroundColor: primaryMeta.hex }}
              />
              <span className="truncate">
                {primaryLabel}: {depthCm} cm
              </span>
            </div>
            {hasSecondary ? (
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-[1px] shrink-0"
                  style={{ backgroundColor: secondaryMeta.hex }}
                />
                <span className="truncate">
                  {secondaryLabel}: {secondaryDepthCm} cm
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
