"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  RESIDENT_PROFILE,
  RISK_META,
  type StreetForecastResult,
} from "@/data/hcmcFloodData";

const HCMC_CENTER: [number, number] = [10.764, 106.705];
const DEFAULT_ZOOM = 12;

export interface ForecastMapProps {
  forecasts: StreetForecastResult[];
  selectedStreetId: string;
  onSelectStreet: (streetId: string) => void;
  focusPanTrigger?: number;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatOnsetText(minutesToFlood: number | null): string {
  if (minutesToFlood === null) return "Clear";
  if (minutesToFlood === 0) return "Now";
  return `+${minutesToFlood}m`;
}

export function ForecastMap({
  forecasts,
  selectedStreetId,
  onSelectStreet,
  focusPanTrigger = 0,
}: ForecastMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectStreetRef = useRef(onSelectStreet);
  const lastMapClickIdRef = useRef<string | null>(null);
  const prevSelectedIdRef = useRef<string>(selectedStreetId);
  const prevPanTriggerRef = useRef<number>(focusPanTrigger);

  useEffect(() => {
    onSelectStreetRef.current = onSelectStreet;
  }, [onSelectStreet]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: HCMC_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
    });

    L.control.zoom({ position: "topright" }).addTo(map);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      {
        attribution:
          "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, OpenStreetMap contributors",
        maxZoom: 18,
      }
    ).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      layerGroup.clearLayers();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layerGroup = layerGroupRef.current;
    if (!layerGroup) return;

    layerGroup.clearLayers();

    for (const item of forecasts) {
      const {
        street,
        predictedDepthCm,
        riskLevel,
        sensorCurrentCm,
        minutesToFlood,
      } = item;
      const riskMeta = RISK_META[riskLevel];
      const isSelected = street.id === selectedStreetId;
      const onsetText = formatOnsetText(minutesToFlood);

      const handleSelectFromMap = () => {
        lastMapClickIdRef.current = street.id;
        onSelectStreetRef.current(street.id);
      };

      const tooltipHtml = `
        <div style="font-family: var(--font-work-sans), system-ui, sans-serif; min-width: 175px; color: #141c24;">
          <div style="font-weight: 600; font-size: 12px; color: #141c24;">${escapeHtml(street.name)}</div>
          <div style="font-size: 11px; color: #3c4a57; margin-top: 1px;">${escapeHtml(street.district)}</div>
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-top: 6px; padding-top: 5px; border-top: 1px solid #d4cbb9; font-family: var(--font-chivo-mono), monospace; font-size: 11px; font-variant-numeric: tabular-nums;">
            <span>Forecast <strong style="color: ${riskMeta.hex};">${predictedDepthCm} cm</strong></span>
            <span style="color: #3c4a57;">Onset ${escapeHtml(onsetText)}</span>
          </div>
          <div style="margin-top: 3px; font-family: var(--font-chivo-mono), monospace; font-size: 10.5px; color: #5d6a75; font-variant-numeric: tabular-nums;">
            ${escapeHtml(street.sensorId)} live ${sensorCurrentCm} cm
          </div>
        </div>
      `;

      // Subtle threshold-calibrated radius rings (10 cm watch / 20 cm warning / 35+ cm critical)
      if (riskLevel === "critical") {
        L.circle(street.center, {
          radius: 380,
          color: RISK_META.critical.hex,
          weight: isSelected ? 1.75 : 1.25,
          opacity: isSelected ? 0.8 : 0.6,
          fillColor: RISK_META.critical.hex,
          fillOpacity: isSelected ? 0.14 : 0.09,
          interactive: false,
        }).addTo(layerGroup);

        L.circle(street.center, {
          radius: 220,
          color: RISK_META.warning.hex,
          weight: 1,
          opacity: isSelected ? 0.65 : 0.45,
          dashArray: "3 3",
          fillColor: RISK_META.warning.hex,
          fillOpacity: 0.05,
          interactive: false,
        }).addTo(layerGroup);
      } else if (riskLevel === "warning") {
        L.circle(street.center, {
          radius: 240,
          color: RISK_META.warning.hex,
          weight: isSelected ? 1.5 : 1.15,
          opacity: isSelected ? 0.75 : 0.55,
          dashArray: "4 3",
          fillColor: RISK_META.warning.hex,
          fillOpacity: isSelected ? 0.12 : 0.07,
          interactive: false,
        }).addTo(layerGroup);
      } else if (riskLevel === "watch") {
        L.circle(street.center, {
          radius: 140,
          color: RISK_META.watch.hex,
          weight: 1,
          opacity: isSelected ? 0.55 : 0.35,
          dashArray: "2 4",
          fillColor: RISK_META.watch.hex,
          fillOpacity: 0.04,
          interactive: false,
        }).addTo(layerGroup);
      }

      // Outer flood corridor wash
      const outerCorridor = L.polyline(street.path, {
        color: riskMeta.hex,
        weight: 14,
        opacity: isSelected ? 0.28 : 0.2,
        lineCap: "butt",
        lineJoin: "round",
      });
      outerCorridor.on("click", handleSelectFromMap);
      outerCorridor.bindTooltip(tooltipHtml, {
        sticky: true,
        direction: "top",
        offset: [0, -8],
      });
      outerCorridor.addTo(layerGroup);

      // Parchment casing on selected corridor for crisp contrast against Topo tiles
      if (isSelected) {
        const casingLine = L.polyline(street.path, {
          color: "#fcfaf5",
          weight: 9,
          opacity: 0.95,
          lineCap: "butt",
          lineJoin: "round",
          interactive: false,
        });
        casingLine.addTo(layerGroup);
      }

      // Inner street corridor line
      const innerCorridor = L.polyline(street.path, {
        color: riskMeta.hex,
        weight: isSelected ? 5.5 : 4,
        opacity: 0.95,
        lineCap: "butt",
        lineJoin: "round",
      });
      innerCorridor.on("click", handleSelectFromMap);
      innerCorridor.bindTooltip(tooltipHtml, {
        sticky: true,
        direction: "top",
        offset: [0, -8],
      });
      innerCorridor.addTo(layerGroup);

      // Sharp 2px-radius paper/indigo IoT sensor tag
      const tagBackground = isSelected ? "#102a43" : "#fcfaf5";
      const tagInk = isSelected ? "#f7f4ec" : "#141c24";
      const tagBorder = isSelected ? "#102a43" : riskMeta.hex;
      const tagShadow = isSelected
        ? "0 0 0 2px #fcfaf5, 0 3px 8px rgba(16, 42, 67, 0.28)"
        : "0 1px 4px rgba(16, 42, 67, 0.16)";
      const swatchOutline = isSelected ? "border: 1px solid #f7f4ec;" : "";

      const sensorIcon = L.divIcon({
        className: "floodsafe-sensor-marker",
        iconSize: [72, 24],
        iconAnchor: [36, 12],
        html: `
          <div style="
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            width: 72px;
            height: 24px;
            border-radius: 2px;
            background: ${tagBackground};
            border: 1px solid ${tagBorder};
            box-shadow: ${tagShadow};
            font-family: var(--font-chivo-mono), ui-monospace, monospace;
            font-size: 11px;
            font-weight: 600;
            color: ${tagInk};
            font-variant-numeric: tabular-nums;
            cursor: pointer;
            white-space: nowrap;
            box-sizing: border-box;
          ">
            <span style="
              width: 7px;
              height: 7px;
              border-radius: 1px;
              background: ${riskMeta.hex};
              ${swatchOutline}
              flex-shrink: 0;
            "></span>
            <span>${predictedDepthCm} cm</span>
          </div>
        `,
      });

      const sensorMarker = L.marker(street.center, {
        icon: sensorIcon,
        zIndexOffset: isSelected ? 500 : 100,
        keyboard: true,
        title: `${street.name}: ${predictedDepthCm} cm`,
      });
      sensorMarker.on("click", handleSelectFromMap);
      sensorMarker.bindTooltip(tooltipHtml, {
        direction: "top",
        offset: [0, -14],
      });
      sensorMarker.addTo(layerGroup);
    }

    // Ground-floor Home marker positioned cleanly above the D7 sensor tag
    const homeIcon = L.divIcon({
      className: "floodsafe-home-marker",
      iconSize: [88, 24],
      iconAnchor: [44, 42],
      html: `
        <div style="
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          width: 88px;
          height: 24px;
          border-radius: 2px;
          background: #102a43;
          border: 1.5px solid #fcfaf5;
          box-shadow: 0 2px 8px rgba(16, 42, 67, 0.28);
          font-family: var(--font-work-sans), system-ui, sans-serif;
          font-size: 11px;
          font-weight: 600;
          color: #f7f4ec;
          cursor: pointer;
          white-space: nowrap;
          box-sizing: border-box;
        ">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
            <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          <span>D7 Home</span>
        </div>
      `,
    });

    const homeMarker = L.marker(RESIDENT_PROFILE.homeCoords, {
      icon: homeIcon,
      zIndexOffset: 700,
      keyboard: true,
      title: `${RESIDENT_PROFILE.homeLabel} (${RESIDENT_PROFILE.homeAddress})`,
    });
    homeMarker.on("click", () => {
      lastMapClickIdRef.current = RESIDENT_PROFILE.homeStreetId;
      onSelectStreetRef.current(RESIDENT_PROFILE.homeStreetId);
    });
    homeMarker.bindTooltip(
      `<div style="font-family: var(--font-work-sans), system-ui, sans-serif; font-size: 11px; color: #141c24;">
        <div style="font-weight: 600;">${escapeHtml(RESIDENT_PROFILE.name)} (${escapeHtml(RESIDENT_PROFILE.homeLabel)})</div>
        <div style="color: #3c4a57; margin-top: 2px;">${escapeHtml(RESIDENT_PROFILE.homeAddress)}</div>
      </div>`,
      { direction: "top", offset: [0, -44] }
    );
    homeMarker.addTo(layerGroup);
  }, [forecasts, selectedStreetId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const triggerChanged = focusPanTrigger !== prevPanTriggerRef.current;
    const selectionChanged = selectedStreetId !== prevSelectedIdRef.current;

    prevPanTriggerRef.current = focusPanTrigger;
    prevSelectedIdRef.current = selectedStreetId;

    if (!triggerChanged && !selectionChanged) return;

    // Avoid jarring pan when the user clicked directly on the map unless an explicit focus trigger fired
    if (!triggerChanged && lastMapClickIdRef.current === selectedStreetId) {
      lastMapClickIdRef.current = null;
      return;
    }
    lastMapClickIdRef.current = null;

    const target = forecasts.find((f) => f.street.id === selectedStreetId);
    if (!target) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    map.panTo(target.street.center, {
      animate: !prefersReducedMotion,
      duration: prefersReducedMotion ? 0 : 0.45,
    });
  }, [selectedStreetId, focusPanTrigger, forecasts]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      aria-label="Ho Chi Minh City interactive flood risk map"
    />
  );
}
