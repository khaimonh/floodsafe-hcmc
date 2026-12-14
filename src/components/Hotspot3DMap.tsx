"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AlertTriangle, Compass } from "lucide-react";
import {
  buildHotspotExtrusionGeoJson,
  getHotspotMetricValue,
  HCMC_STREETS,
  RISK_META,
  toLngLat,
  type DistrictCameraPreset,
  type HcmcStreetHotspot,
  type HotspotMetric,
  type HotspotSeason,
} from "@/data/hcmcFloodData";

export interface StreetFlyTarget {
  centerLngLat: [number, number];
  zoom: number;
  trigger: number;
}

export interface Hotspot3DMapProps {
  metric: HotspotMetric;
  season: HotspotSeason;
  selectedStreetId: string;
  onSelectStreet: (streetId: string) => void;
  cameraPreset: DistrictCameraPreset;
  cameraTrigger: number;
  pitchDeg: number;
  rotateTrigger: number;
  streetFlyTarget?: StreetFlyTarget | null;
  onPitchSync?: (pitch: number) => void;
}

interface MarkerEntry {
  marker: maplibregl.Marker;
  wrapper: HTMLDivElement;
  button: HTMLButtonElement;
  dot: HTMLSpanElement;
  nameSpan: HTMLSpanElement;
  valueSpan: HTMLSpanElement;
}

const MAPLIBRE_WORKER_URL = new URL(
  "maplibre-gl/dist/maplibre-gl-worker.mjs",
  import.meta.url
).toString();

const INITIAL_CENTER: [number, number] = [106.705, 10.764];
const INITIAL_ZOOM = 12.1;
const INITIAL_PITCH = 56;
const INITIAL_BEARING = -22;

const HCMC_BASEMAP_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  name: "FloodSafe HCMC Topo Light",
  light: {
    anchor: "viewport",
    color: "#ffffff",
    intensity: 0.36,
    position: [1.4, 190, 42],
  },
  sources: {
    "esri-topo": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Tiles &copy; Esri &mdash; OpenStreetMap contributors",
      maxzoom: 18,
    },
  },
  layers: [
    {
      id: "esri-topo-basemap",
      type: "raster",
      source: "esri-topo",
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

const PILL_SELECTED_CLASS =
  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0f172a] text-white shadow-lg ring-2 ring-white cursor-pointer whitespace-nowrap select-none transition-colors duration-150";
const PILL_DEFAULT_CLASS =
  "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/95 text-[#0f172a] shadow-md hover:bg-white cursor-pointer whitespace-nowrap select-none transition-colors duration-150";

function isWebGL2Supported(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      depth: true,
      stencil: true,
      premultipliedAlpha: true,
    });
    return Boolean(gl);
  } catch {
    return false;
  }
}

function updateMarkerPill(
  entry: MarkerEntry,
  street: HcmcStreetHotspot,
  metric: HotspotMetric,
  season: HotspotSeason,
  isSelected: boolean
) {
  const stat = getHotspotMetricValue(street, metric, season);
  const riskHex = RISK_META[stat.riskLevel].hex;

  entry.button.className = isSelected ? PILL_SELECTED_CLASS : PILL_DEFAULT_CLASS;
  entry.wrapper.style.zIndex = isSelected ? "20" : "1";
  entry.button.setAttribute("aria-pressed", isSelected ? "true" : "false");
  entry.button.setAttribute(
    "aria-label",
    `${street.name}, ${street.district}, ${stat.formatted}`
  );

  entry.dot.style.backgroundColor = riskHex;
  entry.nameSpan.textContent = street.shortName;
  entry.valueSpan.textContent = stat.formatted;
  entry.valueSpan.style.color = isSelected ? "#e2e8f0" : riskHex;
}

function WebGLFallbackView({
  metric,
  season,
  selectedStreetId,
  onSelectStreet,
  errorDetail,
}: {
  metric: HotspotMetric;
  season: HotspotSeason;
  selectedStreetId: string;
  onSelectStreet: (streetId: string) => void;
  errorDetail: string | null;
}) {
  const projection = useMemo(() => {
    const lats = HCMC_STREETS.flatMap((s) => s.path.map((pt) => pt[0]));
    const lngs = HCMC_STREETS.flatMap((s) => s.path.map((pt) => pt[1]));
    const minLat = Math.min(...lats) - 0.012;
    const maxLat = Math.max(...lats) + 0.012;
    const minLng = Math.min(...lngs) - 0.015;
    const maxLng = Math.max(...lngs) + 0.015;
    const width = 760;
    const height = 460;

    const project = (coords: [number, number]): [number, number] => {
      const [lat, lng] = coords;
      const x = ((lng - minLng) / (maxLng - minLng)) * (width - 80) + 40;
      const y = ((maxLat - lat) / (maxLat - minLat)) * (height - 80) + 40;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    };

    return { width, height, project };
  }, []);

  return (
    <div className="relative h-full w-full bg-[#eef3f8] flex flex-col justify-between pt-12 px-4 pb-4 overflow-hidden">
      <div className="rounded-xl bg-white/95 shadow-sm p-3 flex items-start gap-2.5 z-10 max-w-xl">
        <AlertTriangle
          className="h-4 w-4 text-[var(--risk-warning)] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-xs leading-relaxed">
          <p className="font-semibold text-[var(--text-primary)]">
            2D schematic fallback active (WebGL2 unavailable)
          </p>
          <p className="text-[var(--text-secondary)] mt-0.5">
            {errorDetail ??
              "This browser or device disabled hardware WebGL2 acceleration. Click any corridor or elevated bar below to inspect HCMC flood hotspots."}
          </p>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${projection.width} ${projection.height}`}
        className="w-full flex-1 my-2 select-none"
        role="img"
        aria-label="Ho Chi Minh City flood hotspot schematic fallback map"
      >
        <defs>
          <pattern
            id="hcmc-grid"
            width="38"
            height="38"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 38 0 L 0 0 0 38"
              fill="none"
              stroke="#dbe4ee"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect
          width={projection.width}
          height={projection.height}
          rx="14"
          fill="#f8fafc"
        />
        <rect
          width={projection.width}
          height={projection.height}
          rx="14"
          fill="url(#hcmc-grid)"
        />

        {/* Stylized Saigon River bend for spatial orientation */}
        <path
          d="M 590 25 C 625 110, 610 175, 555 215 C 495 255, 520 315, 595 360 C 640 390, 665 420, 680 455"
          fill="none"
          stroke="#bfdbfe"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <text
          x="595"
          y="235"
          fill="#3b82f6"
          fontSize="11"
          fontWeight="600"
          opacity="0.8"
        >
          Saigon River
        </text>

        {HCMC_STREETS.map((street) => {
          const stat = getHotspotMetricValue(street, metric, season);
          const color = RISK_META[stat.riskLevel].hex;
          const isSelected = street.id === selectedStreetId;
          const points = street.path
            .map((pt) => projection.project(pt).join(","))
            .join(" ");
          const [cx, cy] = projection.project(street.center);
          const barHeight = Math.round(18 + (stat.riskScore / 100) * 44);

          return (
            <g
              key={street.id}
              className="cursor-pointer"
              onClick={() => onSelectStreet(street.id)}
            >
              <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth={isSelected ? 8 : 5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={isSelected ? 0.95 : 0.65}
              />
              {/* Pseudo-3D isometric pillar bar */}
              <rect
                x={cx - (isSelected ? 9 : 7)}
                y={cy - barHeight}
                width={isSelected ? 18 : 14}
                height={barHeight}
                rx="4"
                fill={color}
                stroke={isSelected ? "#0f172a" : "#ffffff"}
                strokeWidth={isSelected ? 2 : 1.5}
              />
              <g transform={`translate(${cx}, ${cy - barHeight - 8})`}>
                <rect
                  x="-54"
                  y="-16"
                  width="108"
                  height="20"
                  rx="10"
                  fill={isSelected ? "#0f172a" : "#ffffff"}
                  stroke={isSelected ? "#0f172a" : "#cbd5e1"}
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="-3"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isSelected ? "700" : "600"}
                  fill={isSelected ? "#ffffff" : "#0f172a"}
                >
                  {street.shortName} ({stat.formatted})
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-end text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Relative elevation schematic
        </span>
      </div>
    </div>
  );
}

export function Hotspot3DMap({
  metric,
  season,
  selectedStreetId,
  onSelectStreet,
  cameraPreset,
  cameraTrigger,
  pitchDeg,
  rotateTrigger,
  streetFlyTarget,
  onPitchSync,
}: Hotspot3DMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<globalThis.Map<string, MarkerEntry>>(
    new globalThis.Map()
  );
  const isLoadedRef = useRef(false);

  const [webglError, setWebglError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return isWebGL2Supported()
      ? null
      : "WebGL2 context could not be initialized on this browser.";
  });

  // Refs to avoid stale closures in MapLibre event handlers and async load callback
  const metricRef = useRef(metric);
  const seasonRef = useRef(season);
  const selectedStreetIdRef = useRef(selectedStreetId);
  const pitchDegRef = useRef(pitchDeg);
  const onSelectStreetRef = useRef(onSelectStreet);
  const onPitchSyncRef = useRef(onPitchSync);

  useEffect(() => {
    metricRef.current = metric;
    seasonRef.current = season;
    selectedStreetIdRef.current = selectedStreetId;
    pitchDegRef.current = pitchDeg;
    onSelectStreetRef.current = onSelectStreet;
    onPitchSyncRef.current = onPitchSync;
  }, [metric, season, selectedStreetId, pitchDeg, onSelectStreet, onPitchSync]);

  const prevCameraTriggerRef = useRef(cameraTrigger);
  const prevPresetIdRef = useRef(cameraPreset.id);
  const prevRotateTriggerRef = useRef(rotateTrigger);
  const prevStreetTriggerRef = useRef(streetFlyTarget?.trigger ?? 0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || webglError) return;

    let cancelled = false;
    let mapInstance: maplibregl.Map | null = null;
    const markerEntries = markersRef.current;

    try {
      maplibregl.setWorkerUrl(MAPLIBRE_WORKER_URL);
      mapInstance = new maplibregl.Map({
        container,
        style: HCMC_BASEMAP_STYLE,
        center: INITIAL_CENTER,
        zoom: INITIAL_ZOOM,
        pitch: INITIAL_PITCH,
        bearing: INITIAL_BEARING,
        canvasContextAttributes: { antialias: true },
        maxPitch: 68,
      });
    } catch (err) {
      const message =
        err instanceof maplibregl.GPUInitializationError
          ? err.statusMessage || "GPU WebGL2 context initialization failed."
          : err instanceof Error
            ? err.message
            : "Failed to initialize MapLibre 3D view.";
      queueMicrotask(() => {
        if (!cancelled) {
          setWebglError(message);
        }
      });
      return;
    }

    mapRef.current = mapInstance;
    isLoadedRef.current = false;

    mapInstance.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true }),
      "top-right"
    );

    const handleError = (event: maplibregl.ErrorEvent) => {
      if (event.error instanceof maplibregl.GPUInitializationError) {
        setWebglError(
          event.error.statusMessage ||
            "WebGL2 GPU context lost or unavailable."
        );
      }
    };
    mapInstance.on("error", handleError);

    let lastClickOriginalEvent: MouseEvent | null = null;

    const handleLayerClick = (
      event: maplibregl.MapLayerMouseEvent
    ) => {
      if (
        event.originalEvent &&
        event.originalEvent === lastClickOriginalEvent
      ) {
        return;
      }
      const clickedId = event.features?.[0]?.properties?.id;
      if (typeof clickedId === "string" && clickedId.length > 0) {
        lastClickOriginalEvent = event.originalEvent;
        onSelectStreetRef.current(clickedId);
      }
    };

    const setPointerCursor = () => {
      if (mapInstance) {
        mapInstance.getCanvas().style.cursor = "pointer";
      }
    };

    const clearPointerCursor = () => {
      if (mapInstance) {
        mapInstance.getCanvas().style.cursor = "";
      }
    };

    mapInstance.on("load", () => {
      if (cancelled || !mapInstance) return;

      const currentMetric = metricRef.current;
      const currentSeason = seasonRef.current;
      const currentSelectedId = selectedStreetIdRef.current;

      const initialGeo = buildHotspotExtrusionGeoJson(
        currentMetric,
        currentSeason,
        currentSelectedId
      );

      mapInstance.addSource("hotspot-corridors", {
        type: "geojson",
        data: initialGeo.corridors,
      });

      mapInstance.addLayer({
        id: "hotspot-corridors-layer",
        type: "fill-extrusion",
        source: "hotspot-corridors",
        paint: {
          "fill-extrusion-color": ["get", "color"],
          "fill-extrusion-height": ["get", "heightMeters"],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.62,
        },
      });

      mapInstance.addSource("hotspot-pillars", {
        type: "geojson",
        data: initialGeo.pillars,
      });

      mapInstance.addLayer({
        id: "hotspot-pillars-layer",
        type: "fill-extrusion",
        source: "hotspot-pillars",
        paint: {
          "fill-extrusion-color": ["get", "color"],
          "fill-extrusion-height": ["get", "heightMeters"],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.94,
          "fill-extrusion-vertical-gradient": true,
        },
      });

      // Bind pillars first so overlapping pillar clicks win over corridor ribbons
      mapInstance.on("click", "hotspot-pillars-layer", handleLayerClick);
      mapInstance.on("click", "hotspot-corridors-layer", handleLayerClick);
      mapInstance.on("mouseenter", "hotspot-pillars-layer", setPointerCursor);
      mapInstance.on("mouseleave", "hotspot-pillars-layer", clearPointerCursor);
      mapInstance.on("mouseenter", "hotspot-corridors-layer", setPointerCursor);
      mapInstance.on("mouseleave", "hotspot-corridors-layer", clearPointerCursor);

      // Build clickable HTML Marker pills (avoids symbol layers which fail without glyphs)
      for (const street of HCMC_STREETS) {
        const wrapper = document.createElement("div");

        const button = document.createElement("button");
        button.type = "button";

        const dot = document.createElement("span");
        dot.className = "h-2 w-2 rounded-full shrink-0";

        const nameSpan = document.createElement("span");
        const valueSpan = document.createElement("span");
        valueSpan.className = "font-semibold tabular-nums";

        button.appendChild(dot);
        button.appendChild(nameSpan);
        button.appendChild(valueSpan);
        wrapper.appendChild(button);

        button.addEventListener("click", (evt) => {
          evt.stopPropagation();
          onSelectStreetRef.current(street.id);
        });

        const marker = new maplibregl.Marker({
          element: wrapper,
          anchor: "bottom",
          offset: [0, -10],
        })
          .setLngLat(toLngLat(street.center))
          .addTo(mapInstance);

        const entry: MarkerEntry = {
          marker,
          wrapper,
          button,
          dot,
          nameSpan,
          valueSpan,
        };
        updateMarkerPill(
          entry,
          street,
          currentMetric,
          currentSeason,
          street.id === currentSelectedId
        );
        markerEntries.set(street.id, entry);
      }

      isLoadedRef.current = true;
    });

    mapInstance.on("pitchend", (event) => {
      if (
        event.originalEvent &&
        mapInstance &&
        onPitchSyncRef.current
      ) {
        onPitchSyncRef.current(Math.round(mapInstance.getPitch()));
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current && !cancelled) {
        mapRef.current.resize();
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      isLoadedRef.current = false;
      resizeObserver.disconnect();
      for (const entry of markerEntries.values()) {
        entry.marker.remove();
      }
      markerEntries.clear();
      mapInstance?.remove();
      mapRef.current = null;
    };
  }, [webglError]);

  // Sync GeoJSON sources & Marker pills when metric, season, or selection changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoadedRef.current) return;

    const geo = buildHotspotExtrusionGeoJson(metric, season, selectedStreetId);
    const corridorsSource = map.getSource("hotspot-corridors");
    if (corridorsSource instanceof maplibregl.GeoJSONSource) {
      corridorsSource.setData(geo.corridors);
    }
    const pillarsSource = map.getSource("hotspot-pillars");
    if (pillarsSource instanceof maplibregl.GeoJSONSource) {
      pillarsSource.setData(geo.pillars);
    }

    for (const street of HCMC_STREETS) {
      const entry = markersRef.current.get(street.id);
      if (entry) {
        updateMarkerPill(
          entry,
          street,
          metric,
          season,
          street.id === selectedStreetId
        );
      }
    }
  }, [metric, season, selectedStreetId]);

  // Sync camera preset flyTo
  useEffect(() => {
    const map = mapRef.current;
    const presetChanged = prevPresetIdRef.current !== cameraPreset.id;
    const triggerChanged = prevCameraTriggerRef.current !== cameraTrigger;
    prevPresetIdRef.current = cameraPreset.id;
    prevCameraTriggerRef.current = cameraTrigger;

    if (!map || (!presetChanged && !triggerChanged)) return;

    const desiredPitch = Math.min(68, Math.max(0, pitchDegRef.current));
    map.flyTo({
      center: cameraPreset.centerLngLat,
      zoom: cameraPreset.zoom,
      pitch: desiredPitch,
      bearing: cameraPreset.bearing,
      duration: 750,
    });
  }, [cameraPreset, cameraTrigger]);

  // Sync direct street selection flyTo (from ranked hotspots list)
  useEffect(() => {
    const map = mapRef.current;
    const trigger = streetFlyTarget?.trigger ?? 0;
    if (!streetFlyTarget || trigger === prevStreetTriggerRef.current) return;
    prevStreetTriggerRef.current = trigger;

    if (!map) return;

    map.flyTo({
      center: streetFlyTarget.centerLngLat,
      zoom: streetFlyTarget.zoom,
      pitch: Math.max(48, Math.min(68, pitchDegRef.current)),
      bearing: map.getBearing(),
      duration: 750,
    });
  }, [streetFlyTarget]);

  // Sync 3D Tilt range slider
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (Math.abs(map.getPitch() - pitchDeg) > 0.25) {
      map.setPitch(pitchDeg);
    }
  }, [pitchDeg]);

  // Sync Rotate View quick button
  useEffect(() => {
    const map = mapRef.current;
    if (rotateTrigger === prevRotateTriggerRef.current) return;
    prevRotateTriggerRef.current = rotateTrigger;
    if (!map) return;

    map.easeTo({
      bearing: map.getBearing() + 45,
      duration: 500,
    });
  }, [rotateTrigger]);

  if (webglError) {
    return (
      <WebGLFallbackView
        metric={metric}
        season={season}
        selectedStreetId={selectedStreetId}
        onSelectStreet={onSelectStreet}
        errorDetail={webglError}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full relative bg-[#e8eef4]"
      aria-label="Interactive 3D flood hotspot map of Ho Chi Minh City"
    />
  );
}
