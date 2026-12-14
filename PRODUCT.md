# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Ho Chi Minh City residents and daily motorbike commuters (represented by a District 7 ground-floor apartment resident commuting 7.8 km to university in Tan Binh), plus Swinburne Vietnam Smart Cities workshop evaluators viewing the live prototype on a bright classroom projector and during gallery walks.

## Product Purpose

Help HCMC residents anticipate street-level flooding before heavy rain and Saigon River high tides enter ground-floor homes, explore chronic multi-year flood hotspots across HCMC districts in 3D, and navigate via flood-safe motorbike routes or elevated park-and-shuttle alternatives that prevent 1 to 3 million VND engine damage and 2+ hour delays.

## Positioning

Unlike generic weather apps or dry-weather map routers that ignore motorbike exhaust clearance (20 cm), Saigon River tidal surges, and Metro Line 1 coverage gaps, FloodSafe HCMC connects rainfall, river tide, and blocked-drain history directly to street-level water depth (cm), ground-floor doorway thresholds (30 cm), elevated motorbike parking, and emergency flood shuttles in one 3-page operational app.

## Operating Context

Demonstrated on bright workshop projectors and desktop screens as well as checked on mobile before evening commutes during unpredictable July, September, and October monsoon and El Nino flood events. Comprises three tightly linked map-centric routes: AI Flood Forecast (`/`), 3D Hotspot Mapping (`/hotspots`), and Flood-Aware Navigation (`/navigate`).

## Capabilities and Constraints

- Must preserve all three routes (`/`, `/hotspots`, `/navigate`), real interactive HCMC maps (Leaflet + Esri World Topo light tiles on `/` and `/navigate`; MapLibre GL JS 3D WebGL `fill-extrusion` on `/hotspots`), interactive rainfall/tide/drainage sliders, time-horizon scrubbing, 3D metric/season/camera controls, elevated parking pins, and the live "Report Flood on Active Route" detour action.
- Backed by deterministic simulated HCMC flood and routing models (`src/data/hcmcFloodData.ts`, `src/data/hcmcRoutes.ts`) with no external weather/routing API keys; simulated telemetry must stay clearly labeled.
- Overhaul failure criteria confirmed by user: must NOT look like a generic SaaS dashboard with crowded cards, cramped maps, or buried flood warnings.

## Brand Commitments

- Product name: FloodSafe HCMC.
- Language: English.
- Light, high-contrast legibility suited for bright projectors and daylight viewing.

## Evidence on Hand

- Workshop interview notes (`Smart Cities & AI Workshop 2026C 04 (2).csv`): HCMC residents report 1 to 3 million VND motorbike engine repair bills, commutes jumping from 30 min to 2+ hours, severe flooding in District 7, District 1, and near Landmark 81, blocked drains and unraised curbs, bottom-floor apartment damage, unavailable or surge-priced Grab Bikes, buses taking over bike lanes, and Metro Line 1 not reaching home or campus.
- Absences not to fabricate: no live municipal sensor APIs, no fabricated commercial pricing, testimonials, or city government endorsement claims.

## Product Principles

1. Map-dominant spatial clarity: the HCMC map commands the viewport on all three pages rather than sitting cramped inside SaaS dashboard cards.
2. Threshold-driven urgency: water depth in centimeters immediately communicates physical impact (20 cm motorbike exhaust limit, 30 cm ground-floor entry threshold, 1 to 3M VND engine repair risk).
3. Direct cause-to-action continuity: street flood forecasts connect straight to ground-floor protection steps and one-click flood-avoiding navigation.
4. Honest prototype transparency: interactive simulations respond immediately while clearly indicating prototype simulation data.

## Accessibility & Inclusion

High contrast (`>= 4.5:1` for text) suitable for bright projectors, multi-modal flood severity encoding (numeric depth, badges, and icons alongside color), visible keyboard focus states, and `prefers-reduced-motion` support.
