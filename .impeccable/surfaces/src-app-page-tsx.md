---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/hotspots/page.tsx","src/app/navigate/page.tsx"]
---

# Surface Brief: FloodSafe HCMC Operational Suite

- **Mode:** Operate
- **Routes:** `/` (AI Flood Forecast), `/hotspots` (3D Hotspot Mapping), `/navigate` (Flood-Aware Navigation)
- **Audience & Scene:** HCMC residents, daily motorbike commuters, and Swinburne workshop evaluators viewing on bright classroom projectors and mobile screens before monsoon commutes.
- **Task:** Anticipate street flood depth from rainfall, Saigon River tide, and drainage history; inspect chronic 3D flood hotspots; select bike-safe routes or elevated park-and-shuttle options to avoid 1 to 3M VND engine damage and 2+ hour delays.
- **Constraints:** Preserve all 3 routes, Esri World Topo Leaflet maps, MapLibre GL 3D WebGL extrusions, interactive sliders, parking pins, and live roadblock detour trigger; clearly label simulated data; abolish generic SaaS card-stack chrome.

## Direction contract

- **THESIS:** Replace the generic gray-and-white SaaS dashboard card stack with a map-dominant hydrological workspace where an edge-to-edge HCMC flood map docks flush against a warm daylight tide-almanac sheet and a live calibrated cm flood-gauge ruler.
- **OWN-WORLD:** Deep Saigon River indigo (`#102a43`) 48px top datum shell with folder-tab navigation, sunlit daylight almanac paper (`#f5f1e8`, `#fcfaf5`, `#ebe5d8`), zero drop-shadow cards partitioned strictly by `1px` rules (`#d4cbb9`, `#9e937f`), sharp architectural corners (`2px-4px`), `Work Sans` UI paired strictly with `Chivo Mono` tabular telemetry, and maritime signal flood hues (`#0d6e66` safe, `#a35a00` watch, `#c23b12` 20 cm bike warning, `#a6132f` 35+ cm critical, `#16598f` river tide).
- **STORY:** Within two seconds on a bright projector, visitors read HCMC street flood risk across the full-bleed map, see D7 ground-floor water depth rise past the 20 cm bike exhaust and 30 cm doorway ticks on the live gauge, inspect chronic 3D street pillars, and switch to a flood-safe route or live elevated detour.
- **FIRST VIEWPORT:** Full-viewport split workspace (`h-[calc(100vh-48px)]` on desktop): a 48px `#102a43` river-indigo nav bar at top; an unobstructed ~66% edge-to-edge HCMC map on the left with slim floating daylight scenario/horizon and legend strips; docked flush by a `1px` strong rule on the right (`460px`), an almanac sheet opening with Minh Tran's D7 home alert, monumental `39 cm` readout beside the calibrated vertical `0-60 cm` `FloodDepthGauge`, 12-hour tide/rain chart, isolated `Route around` primary action, and synchronized time-to-flood corridor rows.
- **FORM:** Saigon Tide Almanac, position 4 of 7 grounded directions, `seed:8ba39432c300d2d0`. Raised by four kept disciplines: synchronized vertical time-to-flood countdown column (`signals-instruments-split-flap-concourse`), uniform 10-corridor ranked row anatomy (`pop-culture-shelf-character-goods-catalog`), zero-shadow `1px` hairline partitioning with isolated critical actions (`digital-design-canon-dark-first-developer-console`), and threshold-calibrated magnitude scaling locked to 20 cm/30 cm (`notation-diagram-systems-star-atlas`).
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
