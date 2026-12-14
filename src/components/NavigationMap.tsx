"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  FORECAST_SCENARIOS,
  HCMC_STREETS,
  RISK_META,
  computeStreetForecast,
  type HcmcStreetHotspot,
  type RiskLevel,
} from "@/data/hcmcFloodData";
import {
  SAFE_PARKING_LOTS,
  type CommutePreset,
  type FloodCondition,
  type RouteOptionId,
  type SafeParkingLot,
} from "@/data/hcmcRoutes";

export interface NavigationMapProps {
  preset: CommutePreset;
  selectedRouteId: RouteOptionId;
  floodCondition: FloodCondition;
  floodReported: boolean;
  avoidStreetId: string | null;
  selectedParkingLotId: string | null;
  parkingFocusSeq: number;
  onSelectRoute: (routeId: RouteOptionId) => void;
  onSelectParkingLot: (lotId: string) => void;
}

interface StreetConditionSnapshot {
  depthCm: number;
  riskLevel: RiskLevel;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getStreetSnapshot(
  street: HcmcStreetHotspot,
  condition: FloodCondition
): StreetConditionSnapshot {
  if (condition === "dry") {
    return { depthCm: 0, riskLevel: "safe" };
  }

  const scenario =
    condition === "active" ? FORECAST_SCENARIOS[1] : FORECAST_SCENARIOS[2];
  const result = computeStreetForecast(street, {
    rainfallMmHr: scenario.rainfallMmHr,
    tideMeters: scenario.tideMeters,
    drainLoadPct: scenario.drainLoadPct,
    horizonHours: condition === "active" ? 2 : 3,
  });

  return {
    depthCm: result.predictedDepthCm,
    riskLevel: result.riskLevel,
  };
}

function getZoneStrokeColor(
  riskLevel: RiskLevel,
  condition: FloodCondition
): string {
  if (condition === "dry") return "#475569";
  if (riskLevel === "critical") return "#a6132f";
  if (riskLevel === "warning") return "#a3300d";
  if (riskLevel === "watch") return "#7c4200";
  return "#0b5e57";
}

function createPinBadgeIcon(
  letter: "A" | "B",
  bgHex: string,
  title: string
): L.DivIcon {
  const safeTitle = escapeHtml(title);
  return L.divIcon({
    className: "",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
    html: `<div title="${safeTitle}" style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:2px;background:${bgHex};color:#fcfaf5;border:2px solid #fcfaf5;box-shadow:0 2px 6px rgba(16,42,67,0.28);font-family:var(--font-mono),monospace;font-size:13px;font-weight:700;letter-spacing:-0.01em;">${letter}</div>`,
  });
}

function createParkingPinIcon(
  lot: SafeParkingLot,
  isHighlighted: boolean,
  isShuttleHub: boolean
): L.DivIcon {
  const active = isHighlighted || isShuttleHub;
  const bg = active ? "#102a43" : "#fcfaf5";
  const border = active ? "#fcfaf5" : "#102a43";
  const badgeBg = active ? "#fcfaf5" : "#102a43";
  const badgeColor = active ? "#102a43" : "#fcfaf5";
  const elevColor = active ? "#fcfaf5" : "#141c24";
  const slotColor = active ? "#a6bbd0" : "#0b5e57";
  const dividerColor = active ? "#244b6e" : "#d4cbb9";

  return L.divIcon({
    className: "",
    iconSize: [112, 26],
    iconAnchor: [56, 13],
    popupAnchor: [0, -15],
    html: `<div style="display:flex;justify-content:center;align-items:center;width:112px;height:26px;">
      <div style="display:inline-flex;align-items:center;gap:5px;padding:2px 6px 2px 3px;border-radius:2px;background:${bg};border:1.5px solid ${border};box-shadow:0 2px 6px rgba(16,42,67,0.22);white-space:nowrap;cursor:pointer;">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:2px;background:${badgeBg};color:${badgeColor};font-family:var(--font-mono),monospace;font-size:11px;font-weight:700;line-height:1;">P</span>
        <span style="font-family:var(--font-mono),monospace;font-size:11px;font-weight:700;color:${elevColor};font-variant-numeric:tabular-nums;">+${lot.elevationAboveStreetM.toFixed(1)}m</span>
        <span style="display:inline-block;width:1px;height:11px;background:${dividerColor};"></span>
        <span style="font-family:var(--font-mono),monospace;font-size:10.5px;font-weight:600;color:${slotColor};font-variant-numeric:tabular-nums;">${lot.availableSlots}</span>
      </div>
    </div>`,
  });
}

function createCalloutTagIcon(label: string, bgHex: string): L.DivIcon {
  const safeLabel = escapeHtml(label);
  return L.divIcon({
    className: "",
    iconSize: [210, 26],
    iconAnchor: [105, 32],
    popupAnchor: [0, -32],
    html: `<div style="display:flex;justify-content:center;align-items:center;width:210px;height:26px;">
      <div style="display:inline-flex;align-items:center;gap:6px;padding:3px 8px 3px 5px;border-radius:2px;background:${bgHex};color:#fcfaf5;border:1.5px solid #fcfaf5;box-shadow:0 2px 8px rgba(16,42,67,0.26);white-space:nowrap;font-family:var(--font-sans),system-ui,sans-serif;font-size:11px;font-weight:600;">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:2px;background:#fcfaf5;color:${bgHex};font-family:var(--font-mono),monospace;font-size:10px;font-weight:700;line-height:1;">!</span>
        <span style="font-variant-numeric:tabular-nums;">${safeLabel}</span>
      </div>
    </div>`,
  });
}

export function NavigationMap({
  preset,
  selectedRouteId,
  floodCondition,
  floodReported,
  avoidStreetId,
  selectedParkingLotId,
  parkingFocusSeq,
  onSelectRoute,
  onSelectParkingLot,
}: NavigationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const parkingMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const lastPresetIdRef = useRef<string | null>(null);
  const lastFocusSeqRef = useRef<number>(0);
  const openLotPopupIdRef = useRef<string | null>(null);

  const onSelectRouteRef = useRef(onSelectRoute);
  const onSelectParkingLotRef = useRef(onSelectParkingLot);

  useEffect(() => {
    onSelectRouteRef.current = onSelectRoute;
  }, [onSelectRoute]);

  useEffect(() => {
    onSelectParkingLotRef.current = onSelectParkingLot;
  }, [onSelectParkingLot]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [10.768, 106.695],
      zoom: 12,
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
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    const presetChanged = lastPresetIdRef.current !== preset.id;
    if (presetChanged) {
      openLotPopupIdRef.current = null;
    }

    group.clearLayers();
    parkingMarkersRef.current.clear();

    // 1. Active HCMC flood zones from HCMC_STREETS scaled by floodCondition
    for (const street of HCMC_STREETS) {
      const snapshot = getStreetSnapshot(street, floodCondition);
      const isAvoided = avoidStreetId === street.id;
      const strokeColor = getZoneStrokeColor(snapshot.riskLevel, floodCondition);

      const baseRadius =
        floodCondition === "dry"
          ? 120
          : floodCondition === "active"
            ? 175 + snapshot.depthCm * 4
            : 230 + snapshot.depthCm * 5.2;

      const fillOpacity =
        floodCondition === "dry"
          ? 0.06
          : floodCondition === "active"
            ? snapshot.riskLevel === "critical"
              ? 0.24
              : 0.17
            : snapshot.riskLevel === "critical"
              ? 0.32
              : 0.24;

      const popupHtml = `<div style="min-width:196px;font-family:var(--font-sans),system-ui,sans-serif;">
        <div style="font-weight:700;font-size:13px;color:#141c24;">${escapeHtml(street.name)}</div>
        <div style="font-size:11.5px;color:#3c4a57;margin-top:2px;">${escapeHtml(street.district)}, Elevation ${street.elevationM.toFixed(2)} m</div>
        <div style="margin-top:8px;padding:6px 8px;border-radius:2px;border:1px solid #d4cbb9;background:#ebe5d8;font-size:12px;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <span style="color:#3c4a57;">Estimated depth</span>
            <strong style="font-family:var(--font-mono),monospace;color:${strokeColor};font-variant-numeric:tabular-nums;">${snapshot.depthCm} cm</strong>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-top:3px;">
            <span style="color:#3c4a57;">Status</span>
            <span style="font-weight:600;color:#141c24;">${floodCondition === "dry" ? "Dry baseline" : escapeHtml(RISK_META[snapshot.riskLevel].label)}</span>
          </div>
        </div>
        <div style="font-family:var(--font-mono),monospace;font-size:11px;color:#3c4a57;margin-top:6px;">Sensor ${escapeHtml(street.sensorId)}, ${escapeHtml(street.commuteDelayRange)}</div>
      </div>`;

      L.polyline(street.path, {
        color: strokeColor,
        weight:
          floodCondition === "dry"
            ? isAvoided
              ? 6
              : 4
            : floodCondition === "active"
              ? isAvoided
                ? 10
                : 7
              : isAvoided
                ? 12
                : 9,
        opacity: floodCondition === "dry" ? (isAvoided ? 0.65 : 0.32) : 0.56,
        dashArray: floodCondition === "dry" ? "4 5" : undefined,
        lineCap: "butt",
      })
        .bindPopup(popupHtml)
        .addTo(group);

      L.circle(street.center, {
        radius: isAvoided ? baseRadius + 65 : baseRadius,
        color: isAvoided ? "#a6132f" : strokeColor,
        weight: isAvoided ? 2.5 : floodCondition === "dry" ? 1 : 1.5,
        dashArray: floodCondition === "dry" || isAvoided ? "5 4" : undefined,
        fillColor: strokeColor,
        fillOpacity: isAvoided ? Math.max(fillOpacity, 0.25) : fillOpacity,
      })
        .bindPopup(popupHtml)
        .addTo(group);

      if (isAvoided) {
        L.marker(street.center, {
          icon: createCalloutTagIcon(
            `Avoiding ${street.shortName} (${snapshot.depthCm} cm)`,
            "#a6132f"
          ),
          zIndexOffset: 500,
        })
          .bindPopup(popupHtml)
          .addTo(group);
      }
    }

    // 2. Direct route polyline (#a6132f dashed crimson when flooded)
    const directOption = preset.options.direct;
    const isDirectSelected = selectedRouteId === "direct";
    const directColor =
      floodCondition === "dry"
        ? isDirectSelected
          ? "#0b5e57"
          : "#475569"
        : "#a6132f";

    if (isDirectSelected) {
      L.polyline(directOption.coordinates, {
        color: "#fcfaf5",
        weight: 10,
        opacity: 0.94,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);
    }

    const directLine = L.polyline(directOption.coordinates, {
      color: directColor,
      weight: isDirectSelected ? 6 : 3.5,
      opacity: isDirectSelected ? 0.96 : 0.5,
      dashArray: floodCondition === "dry" ? undefined : "8 8",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(group);

    directLine.on("click", () => onSelectRouteRef.current("direct"));
    directLine.bindTooltip(
      `${directOption.title} (${directOption.metricsByCondition[floodCondition].etaMin} min)`,
      { sticky: true }
    );

    // 3. Park + Shuttle route polylines (#7c4200 dry bike leg, #16598f shuttle leg)
    const shuttleOption = preset.options.shuttle;
    const isShuttleSelected = selectedRouteId === "shuttle";

    if (isShuttleSelected) {
      L.polyline(shuttleOption.coordinates, {
        color: "#fcfaf5",
        weight: 10,
        opacity: 0.94,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);

      if (shuttleOption.shuttleLegCoordinates) {
        L.polyline(shuttleOption.shuttleLegCoordinates, {
          color: "#fcfaf5",
          weight: 10,
          opacity: 0.94,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(group);
      }
    }

    const shuttleBikeLine = L.polyline(shuttleOption.coordinates, {
      color: "#7c4200",
      weight: isShuttleSelected ? 6 : 3,
      opacity: isShuttleSelected ? 0.96 : 0.36,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(group);
    shuttleBikeLine.on("click", () => onSelectRouteRef.current("shuttle"));
    shuttleBikeLine.bindTooltip("Motorbike dry leg to elevated parking", {
      sticky: true,
    });

    if (shuttleOption.shuttleLegCoordinates) {
      const shuttleBusLine = L.polyline(shuttleOption.shuttleLegCoordinates, {
        color: "#16598f",
        weight: isShuttleSelected ? 6 : 3,
        opacity: isShuttleSelected ? 0.96 : 0.36,
        dashArray: isShuttleSelected ? "10 6" : "4 6",
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);
      shuttleBusLine.on("click", () => onSelectRouteRef.current("shuttle"));
      shuttleBusLine.bindTooltip(
        `High-clearance emergency shuttle (${shuttleOption.metricsByCondition[floodCondition].etaMin} min total)`,
        { sticky: true }
      );
    }

    // 4. AI Flood-Safe route (#0b5e57 solid with #fcfaf5 casing) or secondary detour (#16598f)
    const safeOption = preset.options.safe;
    const isSafeSelected = selectedRouteId === "safe";

    if (floodReported) {
      const oldSafeLine = L.polyline(safeOption.coordinates, {
        color: "#0b5e57",
        weight: 3.5,
        opacity: 0.45,
        dashArray: "6 8",
        lineCap: "round",
      }).addTo(group);
      oldSafeLine.bindTooltip(
        "Original AI route (bypassed due to crowd report)",
        {
          sticky: true,
        }
      );

      L.polyline(preset.secondaryDetour.coordinates, {
        color: "#fcfaf5",
        weight: isSafeSelected ? 11 : 8,
        opacity: 0.94,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);

      const detourLine = L.polyline(preset.secondaryDetour.coordinates, {
        color: "#16598f",
        weight: isSafeSelected ? 6.5 : 4,
        opacity: isSafeSelected ? 0.98 : 0.68,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);
      detourLine.on("click", () => onSelectRouteRef.current("safe"));
      detourLine.bindTooltip(preset.secondaryDetour.title, { sticky: true });

      const reportPopup = `<div style="min-width:205px;font-family:var(--font-sans),system-ui,sans-serif;">
        <div style="font-weight:700;font-size:13px;color:#a6132f;">Crowd-Reported Flood Hazard</div>
        <div style="font-size:12px;color:#141c24;margin-top:3px;font-weight:600;">${escapeHtml(preset.secondaryDetour.reportedStreetName)}</div>
        <div style="font-size:12px;color:#3c4a57;margin-top:4px;line-height:1.45;">28 cm ponding reported by resident. AI automatically activated ${escapeHtml(preset.secondaryDetour.title)} (+${preset.secondaryDetour.addedMinutes} min).</div>
      </div>`;

      L.circle(preset.secondaryDetour.reportedPoint, {
        radius: 210,
        color: "#a6132f",
        weight: 2,
        dashArray: "5 4",
        fillColor: "#a6132f",
        fillOpacity: 0.24,
      })
        .bindPopup(reportPopup)
        .addTo(group);

      L.marker(preset.secondaryDetour.reportedPoint, {
        icon: createCalloutTagIcon("28 cm ponding reported", "#a6132f"),
        zIndexOffset: 650,
      })
        .bindPopup(reportPopup)
        .addTo(group);
    } else {
      L.polyline(safeOption.coordinates, {
        color: "#fcfaf5",
        weight: isSafeSelected ? 10.5 : 7,
        opacity: isSafeSelected ? 0.95 : 0.72,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);

      const safeLine = L.polyline(safeOption.coordinates, {
        color: "#0b5e57",
        weight: isSafeSelected ? 6 : 3.5,
        opacity: isSafeSelected ? 0.98 : 0.62,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);
      safeLine.on("click", () => onSelectRouteRef.current("safe"));
      safeLine.bindTooltip(
        `${safeOption.title} (${safeOption.metricsByCondition[floodCondition].etaMin} min)`,
        { sticky: true }
      );
    }

    // 5. Clickable Elevated Safe Motorbike Parking tags
    const activeShuttleLotId =
      selectedRouteId === "shuttle" ? preset.options.shuttle.parkingLotId : null;

    for (const lot of SAFE_PARKING_LOTS) {
      const isHighlighted = selectedParkingLotId === lot.id;
      const isShuttleHub = activeShuttleLotId === lot.id;

      const marker = L.marker(lot.coords, {
        icon: createParkingPinIcon(lot, isHighlighted, isShuttleHub),
        zIndexOffset: isHighlighted || isShuttleHub ? 450 : 250,
      });

      const popupHtml = `<div style="min-width:215px;font-family:var(--font-sans),system-ui,sans-serif;">
        <div style="font-weight:700;font-size:13px;color:#141c24;">${escapeHtml(lot.name)}</div>
        <div style="font-size:11.5px;color:#3c4a57;margin-top:2px;">${escapeHtml(lot.district)}, ${escapeHtml(lot.nearCorridor)}</div>
        <div style="margin-top:8px;padding:7px 8px;border-radius:2px;border:1px solid #d4cbb9;background:#ebe5d8;font-size:12px;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <span style="color:#3c4a57;">Elevation</span>
            <strong style="font-family:var(--font-mono),monospace;color:#16598f;font-variant-numeric:tabular-nums;">+${lot.elevationAboveStreetM.toFixed(1)} m above street</strong>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-top:3px;">
            <span style="color:#3c4a57;">Availability</span>
            <strong style="font-family:var(--font-mono),monospace;color:#0b5e57;font-variant-numeric:tabular-nums;">${lot.availableSlots} / ${lot.totalSlots} slots open</strong>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-top:3px;">
            <span style="color:#3c4a57;">Rate</span>
            <span style="font-family:var(--font-mono),monospace;font-weight:600;color:#141c24;">${escapeHtml(lot.rateVnd)}</span>
          </div>
        </div>
        <div style="font-size:11px;color:#0b5e57;font-weight:600;margin-top:6px;">${lot.covered ? "Covered upper bike deck" : "Elevated open deck"}${isShuttleHub ? ", Shuttle transfer hub" : ""}</div>
      </div>`;

      marker.bindPopup(popupHtml);
      marker.on("click", () => {
        openLotPopupIdRef.current = lot.id;
        onSelectParkingLotRef.current(lot.id);
      });
      marker.on("popupclose", () => {
        if (openLotPopupIdRef.current === lot.id) {
          openLotPopupIdRef.current = null;
        }
      });

      marker.addTo(group);
      parkingMarkersRef.current.set(lot.id, marker);

      if (openLotPopupIdRef.current === lot.id) {
        marker.openPopup();
      }
    }

    // 6. Origin (A) in #102a43 and Destination (B) in #0b5e57
    L.marker(preset.originCoords, {
      icon: createPinBadgeIcon("A", "#102a43", preset.originLabel),
      zIndexOffset: 600,
    })
      .bindTooltip(`Origin A: ${preset.originLabel}`, { direction: "top" })
      .bindPopup(
        `<div style="font-family:var(--font-sans),system-ui,sans-serif;font-size:12.5px;"><strong style="color:#102a43;">Origin (A)</strong><div style="margin-top:2px;color:#141c24;font-weight:600;">${escapeHtml(preset.originLabel)}</div></div>`
      )
      .addTo(group);

    L.marker(preset.destinationCoords, {
      icon: createPinBadgeIcon("B", "#0b5e57", preset.destinationLabel),
      zIndexOffset: 600,
    })
      .bindTooltip(`Destination B: ${preset.destinationLabel}`, {
        direction: "top",
      })
      .bindPopup(
        `<div style="font-family:var(--font-sans),system-ui,sans-serif;font-size:12.5px;"><strong style="color:#0b5e57;">Destination (B)</strong><div style="margin-top:2px;color:#141c24;font-weight:600;">${escapeHtml(preset.destinationLabel)}</div></div>`
      )
      .addTo(group);

    // 7. Fit bounds neatly when preset.id changes
    if (presetChanged) {
      lastPresetIdRef.current = preset.id;
      const allCoords: [number, number][] = [
        preset.originCoords,
        preset.destinationCoords,
        ...preset.options.safe.coordinates,
        ...preset.options.direct.coordinates,
        ...preset.options.shuttle.coordinates,
        ...(preset.options.shuttle.shuttleLegCoordinates ?? []),
        ...preset.secondaryDetour.coordinates,
      ];
      const bounds = L.latLngBounds(allCoords);
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
    }
  }, [
    preset,
    selectedRouteId,
    floodCondition,
    floodReported,
    avoidStreetId,
    selectedParkingLotId,
  ]);

  // Smooth pan and popup focus when a parking lot is selected from the sidebar list
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedParkingLotId) return;
    if (parkingFocusSeq === lastFocusSeqRef.current) return;

    lastFocusSeqRef.current = parkingFocusSeq;
    const lot = SAFE_PARKING_LOTS.find(
      (item) => item.id === selectedParkingLotId
    );
    if (!lot) return;

    openLotPopupIdRef.current = lot.id;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.panTo(lot.coords, {
      animate: !reducedMotion,
      duration: reducedMotion ? 0 : 0.5,
    });
    const marker = parkingMarkersRef.current.get(lot.id);
    if (marker) {
      marker.openPopup();
    }
  }, [selectedParkingLotId, parkingFocusSeq]);

  return (
    <div
      ref={containerRef}
      aria-label="HCMC flood-aware navigation map"
      className="h-full w-full min-h-[420px] lg:min-h-0"
    />
  );
}
