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
      zoomControl: true,
    });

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
      const { street, predictedDepthCm, riskLevel, sensorCurrentCm } = item;
      const riskMeta = RISK_META[riskLevel];
      const isSelected = street.id === selectedStreetId;

      const handleSelectFromMap = () => {
        lastMapClickIdRef.current = street.id;
        onSelectStreetRef.current(street.id);
      };

      const tooltipHtml = `
        <div style="font-family: var(--font-sans); min-width: 165px;">
          <div style="font-weight: 600; font-size: 12px; color: #0f172a;">${escapeHtml(street.name)}</div>
          <div style="font-size: 11px; color: #475569; margin-top: 2px;">${escapeHtml(street.district)}</div>
          <div style="font-size: 11px; color: #0f172a; margin-top: 4px; font-variant-numeric: tabular-nums;">
            Predicted: <strong style="color: ${riskMeta.hex};">${predictedDepthCm} cm</strong>
          </div>
          <div style="font-size: 11px; color: #64748b; font-variant-numeric: tabular-nums;">
            IoT sensor (${escapeHtml(street.sensorId)}): ${sensorCurrentCm} cm
          </div>
        </div>
      `;

      // Outer semi-transparent flood corridor polyline
      const outerCorridor = L.polyline(street.path, {
        color: riskMeta.hex,
        weight: 16,
        opacity: 0.25,
        lineCap: "round",
        lineJoin: "round",
      });
      outerCorridor.on("click", handleSelectFromMap);
      outerCorridor.bindTooltip(tooltipHtml, {
        sticky: true,
        direction: "top",
        offset: [0, -8],
      });
      outerCorridor.addTo(layerGroup);

      // Selected street subtle white casing for crisp contrast
      if (isSelected) {
        const casingLine = L.polyline(street.path, {
          color: "#ffffff",
          weight: 10,
          opacity: 0.9,
          lineCap: "round",
          lineJoin: "round",
          interactive: false,
        });
        casingLine.addTo(layerGroup);
      }

      // Crisp inner street line
      const innerCorridor = L.polyline(street.path, {
        color: riskMeta.hex,
        weight: isSelected ? 7 : 4.5,
        opacity: 0.92,
        lineCap: "round",
        lineJoin: "round",
      });
      innerCorridor.on("click", handleSelectFromMap);
      innerCorridor.bindTooltip(tooltipHtml, {
        sticky: true,
        direction: "top",
        offset: [0, -8],
      });
      innerCorridor.addTo(layerGroup);

      // Clickable IoT water-level sensor pill
      const pillBorderWidth = isSelected ? "2.5px" : "2px";
      const pillShadow = isSelected
        ? `0 0 0 3px ${riskMeta.hex}33, 0 4px 12px rgba(15, 23, 42, 0.22)`
        : "0 2px 6px rgba(15, 23, 42, 0.16)";

      const sensorIcon = L.divIcon({
        className: "floodsafe-sensor-marker",
        iconSize: [74, 26],
        iconAnchor: [37, 13],
        html: `
          <div style="
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            width: 74px;
            height: 26px;
            border-radius: 9999px;
            background: #ffffff;
            border: ${pillBorderWidth} solid ${riskMeta.hex};
            box-shadow: ${pillShadow};
            font-family: var(--font-sans);
            font-size: 11px;
            font-weight: 700;
            color: #0f172a;
            font-variant-numeric: tabular-nums;
            cursor: pointer;
            white-space: nowrap;
          ">
            <span style="
              width: 7px;
              height: 7px;
              border-radius: 9999px;
              background: ${riskMeta.hex};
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

    // Ground-floor Home pin positioned cleanly above the D7 sensor pill
    const homeIcon = L.divIcon({
      className: "floodsafe-home-marker",
      iconSize: [96, 26],
      iconAnchor: [48, 44],
      html: `
        <div style="
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          width: 96px;
          height: 26px;
          border-radius: 9999px;
          background: #0b4f8c;
          border: 2px solid #ffffff;
          box-shadow: 0 4px 12px rgba(11, 79, 140, 0.35);
          font-family: var(--font-sans);
          font-size: 11px;
          font-weight: 600;
          color: #ffffff;
          cursor: pointer;
          white-space: nowrap;
        ">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
            <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          <span>Home: D7</span>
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
      `<div style="font-family: var(--font-sans); font-size: 11px;">
        <div style="font-weight: 600; color: #0f172a;">${escapeHtml(RESIDENT_PROFILE.name)} (${escapeHtml(RESIDENT_PROFILE.homeLabel)})</div>
        <div style="color: #475569; margin-top: 2px;">${escapeHtml(RESIDENT_PROFILE.homeAddress)}</div>
      </div>`,
      { direction: "top", offset: [0, -46] }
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

    map.panTo(target.street.center, {
      animate: true,
      duration: 0.45,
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
