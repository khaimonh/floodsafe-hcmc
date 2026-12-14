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

function getZoneStrokeColor(riskLevel: RiskLevel, condition: FloodCondition): string {
  if (condition === "dry") return "#64748b";
  if (riskLevel === "critical") return "#be123c";
  if (riskLevel === "warning") return "#c2410c";
  if (riskLevel === "watch") return "#b45309";
  return "#0f766e";
}

function createPinBadgeIcon(
  letter: "A" | "B",
  bgHex: string,
  title: string
): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
    html: `<div title="${title}" style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:${bgHex};color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.28);font-family:var(--font-sans),system-ui,sans-serif;font-size:13px;font-weight:700;letter-spacing:-0.01em;">${letter}</div>`,
  });
}

function createParkingPinIcon(
  lot: SafeParkingLot,
  isHighlighted: boolean,
  isShuttleHub: boolean
): L.DivIcon {
  const active = isHighlighted || isShuttleHub;
  const bg = active ? "#0b4f8c" : "#ffffff";
  const border = active ? "#083d6e" : "#94a3b8";
  const badgeBg = active ? "#ffffff" : "#0b4f8c";
  const badgeColor = active ? "#0b4f8c" : "#ffffff";
  const textColor = active ? "#ffffff" : "#0f172a";
  const slotColor = active ? "#dbeafe" : "#475569";

  return L.divIcon({
    className: "",
    iconSize: [96, 28],
    iconAnchor: [48, 14],
    popupAnchor: [0, -16],
    html: `<div style="display:flex;justify-content:center;align-items:center;width:96px;height:28px;">
      <div style="display:inline-flex;align-items:center;gap:4px;padding:3px 7px 3px 4px;border-radius:9999px;background:${bg};border:1.5px solid ${border};box-shadow:0 3px 10px rgba(15,23,42,0.18);white-space:nowrap;font-family:var(--font-sans),system-ui,sans-serif;cursor:pointer;">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:9999px;background:${badgeBg};color:${badgeColor};font-size:11px;font-weight:700;line-height:1;">P</span>
        <span style="font-size:11px;font-weight:700;color:${textColor};font-variant-numeric:tabular-nums;">+${lot.elevationAboveStreetM.toFixed(1)}m</span>
        <span style="font-size:10px;font-weight:600;color:${slotColor};font-variant-numeric:tabular-nums;">${lot.availableSlots}</span>
      </div>
    </div>`,
  });
}

function createCalloutPillIcon(label: string, bgHex: string): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [190, 26],
    iconAnchor: [95, 34],
    popupAnchor: [0, -34],
    html: `<div style="display:flex;justify-content:center;align-items:center;width:190px;height:26px;">
      <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:9999px;background:${bgHex};color:#ffffff;border:1.5px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.24);white-space:nowrap;font-family:var(--font-sans),system-ui,sans-serif;font-size:11px;font-weight:700;">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:9999px;background:rgba(255,255,255,0.22);font-size:10px;font-weight:800;">!</span>
        <span>${label}</span>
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
      map.invalidateSize();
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

  // Render flood zones, routes, parking markers, and origin/destination pins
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
              ? 0.22
              : 0.16
            : snapshot.riskLevel === "critical"
              ? 0.3
              : 0.22;

      const popupHtml = `<div style="min-width:190px;font-family:var(--font-sans),system-ui,sans-serif;">
        <div style="font-weight:700;font-size:13px;color:#0f172a;">${street.name}</div>
        <div style="font-size:11.5px;color:#475569;margin-top:2px;">${street.district}, Elevation ${street.elevationM.toFixed(2)} m</div>
        <div style="margin-top:8px;padding:6px 8px;border-radius:8px;background:#f4f7fa;font-size:12px;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <span style="color:#475569;">Estimated depth</span>
            <strong style="color:${strokeColor};font-variant-numeric:tabular-nums;">${snapshot.depthCm} cm</strong>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-top:3px;">
            <span style="color:#475569;">Status</span>
            <span style="font-weight:600;color:#0f172a;">${floodCondition === "dry" ? "Dry baseline" : RISK_META[snapshot.riskLevel].label}</span>
          </div>
        </div>
        <div style="font-size:11px;color:#64748b;margin-top:6px;">Sensor ${street.sensorId}, ${street.commuteDelayRange}</div>
      </div>`;

      // Street segment flood ribbon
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
        opacity: floodCondition === "dry" ? (isAvoided ? 0.65 : 0.32) : 0.55,
        dashArray: floodCondition === "dry" ? "4 5" : undefined,
        lineCap: "round",
      })
        .bindPopup(popupHtml)
        .addTo(group);

      // Scaled flood pocket polygon/circle
      L.circle(street.center, {
        radius: isAvoided ? baseRadius + 65 : baseRadius,
        color: isAvoided ? "#be123c" : strokeColor,
        weight: isAvoided ? 2.5 : floodCondition === "dry" ? 1 : 1.5,
        dashArray: floodCondition === "dry" || isAvoided ? "5 4" : undefined,
        fillColor: strokeColor,
        fillOpacity: isAvoided ? Math.max(fillOpacity, 0.24) : fillOpacity,
      })
        .bindPopup(popupHtml)
        .addTo(group);

      if (isAvoided) {
        L.marker(street.center, {
          icon: createCalloutPillIcon(
            `Avoiding ${street.shortName} (${snapshot.depthCm} cm)`,
            "#be123c"
          ),
          zIndexOffset: 500,
        })
          .bindPopup(popupHtml)
          .addTo(group);
      }
    }

    // 2. Direct risky route polyline
    const directOption = preset.options.direct;
    const isDirectSelected = selectedRouteId === "direct";
    const directColor =
      floodCondition === "dry"
        ? isDirectSelected
          ? "#0f766e"
          : "#64748b"
        : "#be123c";

    if (isDirectSelected) {
      L.polyline(directOption.coordinates, {
        color: "#ffffff",
        weight: 10,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);
    }

    const directLine = L.polyline(directOption.coordinates, {
      color: directColor,
      weight: isDirectSelected ? 6 : 3.5,
      opacity: isDirectSelected ? 0.95 : 0.42,
      dashArray: floodCondition === "dry" ? undefined : "8 8",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(group);

    directLine.on("click", () => onSelectRouteRef.current("direct"));
    directLine.bindTooltip(
      `${directOption.title} (${directOption.metricsByCondition[floodCondition].etaMin} min)`,
      { sticky: true }
    );

    // 3. Park + Shuttle route polylines (motorbike leg in amber, shuttle leg in civic blue)
    const shuttleOption = preset.options.shuttle;
    const isShuttleSelected = selectedRouteId === "shuttle";

    if (isShuttleSelected) {
      L.polyline(shuttleOption.coordinates, {
        color: "#ffffff",
        weight: 10,
        opacity: 0.92,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);

      if (shuttleOption.shuttleLegCoordinates) {
        L.polyline(shuttleOption.shuttleLegCoordinates, {
          color: "#ffffff",
          weight: 10,
          opacity: 0.92,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(group);
      }
    }

    const shuttleBikeLine = L.polyline(shuttleOption.coordinates, {
      color: "#b45309",
      weight: isShuttleSelected ? 6 : 3,
      opacity: isShuttleSelected ? 0.96 : 0.34,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(group);
    shuttleBikeLine.on("click", () => onSelectRouteRef.current("shuttle"));
    shuttleBikeLine.bindTooltip("Motorbike dry leg to elevated parking", {
      sticky: true,
    });

    if (shuttleOption.shuttleLegCoordinates) {
      const shuttleBusLine = L.polyline(shuttleOption.shuttleLegCoordinates, {
        color: "#0b4f8c",
        weight: isShuttleSelected ? 6 : 3,
        opacity: isShuttleSelected ? 0.96 : 0.34,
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

    // 4. AI Flood-Safe route (or secondary detour when floodReported is true)
    const safeOption = preset.options.safe;
    const isSafeSelected = selectedRouteId === "safe";

    if (floodReported) {
      // Draw original safe path dimly dashed
      const oldSafeLine = L.polyline(safeOption.coordinates, {
        color: "#0f766e",
        weight: 3.5,
        opacity: 0.45,
        dashArray: "6 8",
        lineCap: "round",
      }).addTo(group);
      oldSafeLine.bindTooltip("Original AI route (bypassed due to crowd report)", {
        sticky: true,
      });

      // Draw bold live detour in civic blue
      L.polyline(preset.secondaryDetour.coordinates, {
        color: "#ffffff",
        weight: isSafeSelected ? 11 : 8,
        opacity: 0.92,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);

      const detourLine = L.polyline(preset.secondaryDetour.coordinates, {
        color: "#0b4f8c",
        weight: isSafeSelected ? 6.5 : 4,
        opacity: isSafeSelected ? 0.98 : 0.65,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);
      detourLine.on("click", () => onSelectRouteRef.current("safe"));
      detourLine.bindTooltip(preset.secondaryDetour.title, { sticky: true });

      // User-reported flood hazard circle + pin
      const reportPopup = `<div style="min-width:200px;font-family:var(--font-sans),system-ui,sans-serif;">
        <div style="font-weight:700;font-size:13px;color:#be123c;">Crowd-Reported Flood Hazard</div>
        <div style="font-size:12px;color:#0f172a;margin-top:3px;font-weight:600;">${preset.secondaryDetour.reportedStreetName}</div>
        <div style="font-size:12px;color:#475569;margin-top:4px;">28 cm ponding reported by resident. AI automatically activated ${preset.secondaryDetour.title} (+${preset.secondaryDetour.addedMinutes} min).</div>
      </div>`;

      L.circle(preset.secondaryDetour.reportedPoint, {
        radius: 210,
        color: "#be123c",
        weight: 2,
        dashArray: "5 4",
        fillColor: "#be123c",
        fillOpacity: 0.24,
      })
        .bindPopup(reportPopup)
        .addTo(group);

      L.marker(preset.secondaryDetour.reportedPoint, {
        icon: createCalloutPillIcon("28 cm ponding reported", "#be123c"),
        zIndexOffset: 650,
      })
        .bindPopup(reportPopup)
        .addTo(group);
    } else {
      if (isSafeSelected) {
        L.polyline(safeOption.coordinates, {
          color: "#ffffff",
          weight: 10.5,
          opacity: 0.94,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(group);
      }

      const safeLine = L.polyline(safeOption.coordinates, {
        color: "#0f766e",
        weight: isSafeSelected ? 6 : 3.5,
        opacity: isSafeSelected ? 0.98 : 0.55,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);
      safeLine.on("click", () => onSelectRouteRef.current("safe"));
      safeLine.bindTooltip(
        `${safeOption.title} (${safeOption.metricsByCondition[floodCondition].etaMin} min)`,
        { sticky: true }
      );
    }

    // 5. Clickable Elevated Safe Motorbike Parking pins
    const activeShuttleLotId =
      selectedRouteId === "shuttle" ? preset.options.shuttle.parkingLotId : null;

    for (const lot of SAFE_PARKING_LOTS) {
      const isHighlighted = selectedParkingLotId === lot.id;
      const isShuttleHub = activeShuttleLotId === lot.id;

      const marker = L.marker(lot.coords, {
        icon: createParkingPinIcon(lot, isHighlighted, isShuttleHub),
        zIndexOffset: isHighlighted || isShuttleHub ? 450 : 250,
      });

      const popupHtml = `<div style="min-width:210px;font-family:var(--font-sans),system-ui,sans-serif;">
        <div style="font-weight:700;font-size:13px;color:#0f172a;">${lot.name}</div>
        <div style="font-size:11.5px;color:#475569;margin-top:2px;">${lot.district}, ${lot.nearCorridor}</div>
        <div style="margin-top:8px;padding:7px 8px;border-radius:8px;background:#f4f7fa;font-size:12px;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <span style="color:#475569;">Elevation</span>
            <strong style="color:#0b4f8c;font-variant-numeric:tabular-nums;">+${lot.elevationAboveStreetM.toFixed(1)} m above street</strong>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-top:3px;">
            <span style="color:#475569;">Availability</span>
            <strong style="color:#0f766e;font-variant-numeric:tabular-nums;">${lot.availableSlots} / ${lot.totalSlots} slots open</strong>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-top:3px;">
            <span style="color:#475569;">Rate</span>
            <span style="font-weight:600;color:#0f172a;">${lot.rateVnd}</span>
          </div>
        </div>
        <div style="font-size:11px;color:#0f766e;font-weight:600;margin-top:6px;">${lot.covered ? "Covered upper bike deck" : "Elevated open deck"}${isShuttleHub ? ", Shuttle transfer hub" : ""}</div>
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

    // 6. Origin (A) and Destination (B) pins
    L.marker(preset.originCoords, {
      icon: createPinBadgeIcon("A", "#0f766e", preset.originLabel),
      zIndexOffset: 600,
    })
      .bindPopup(
        `<div style="font-family:var(--font-sans),system-ui,sans-serif;font-size:12.5px;"><strong style="color:#0f766e;">Origin (A)</strong><div style="margin-top:2px;color:#0f172a;font-weight:600;">${preset.originLabel}</div></div>`
      )
      .addTo(group);

    L.marker(preset.destinationCoords, {
      icon: createPinBadgeIcon("B", "#0f172a", preset.destinationLabel),
      zIndexOffset: 600,
    })
      .bindPopup(
        `<div style="font-family:var(--font-sans),system-ui,sans-serif;font-size:12.5px;"><strong style="color:#0b4f8c;">Destination (B)</strong><div style="margin-top:2px;color:#0f172a;font-weight:600;">${preset.destinationLabel}</div></div>`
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
    const lot = SAFE_PARKING_LOTS.find((item) => item.id === selectedParkingLotId);
    if (!lot) return;

    openLotPopupIdRef.current = lot.id;
    map.panTo(lot.coords, { animate: true, duration: 0.5 });
    const marker = parkingMarkersRef.current.get(lot.id);
    if (marker) {
      marker.openPopup();
    }
  }, [selectedParkingLotId, parkingFocusSeq]);

  return (
    <div
      ref={containerRef}
      aria-label="HCMC flood-aware navigation map"
      className="h-full w-full min-h-[420px] lg:min-h-[540px]"
    />
  );
}
