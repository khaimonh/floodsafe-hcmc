---
name: FloodSafe HCMC
description: High-contrast daylight hydrological workspace pairing an edge-to-edge Ho Chi Minh City flood map with a hairline-ruled tide almanac and calibrated centimeter instruments.
colors:
  shell-indigo: "#102a43"
  shell-indigo-hover: "#1b3d5c"
  shell-indigo-subtle: "#244b6e"
  shell-ink: "#f7f4ec"
  shell-muted: "#a6bbd0"
  paper-ground: "#f5f1e8"
  paper-sheet: "#fcfaf5"
  paper-recessed: "#ebe5d8"
  rule-hairline: "#d4cbb9"
  rule-strong: "#9e937f"
  ink-primary: "#141c24"
  ink-secondary: "#3c4a57"
  ink-muted: "#475569"
  tide-blue: "#16598f"
  tide-blue-bg: "#e4eff8"
  tide-blue-border: "#9bc0df"
  risk-safe: "#0b5e57"
  risk-safe-bg: "#e2f3f0"
  risk-safe-border: "#86cfc5"
  risk-watch: "#7c4200"
  risk-watch-bg: "#fcf0da"
  risk-watch-border: "#e5be73"
  risk-warning: "#a3300d"
  risk-warning-bg: "#fdece5"
  risk-warning-border: "#eba085"
  risk-critical: "#a6132f"
  risk-critical-bg: "#fbe5e9"
  risk-critical-border: "#e48fa0"
typography:
  display:
    fontFamily: "Chivo Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Work Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Work Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Work Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.625
    letterSpacing: "0em"
  label:
    fontFamily: "Chivo Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0em"
rounded:
  xs: "1px"
  sm: "2px"
  md: "3px"
  lg: "4px"
spacing:
  xxs: "2px"
  xs: "6px"
  sm: "8px"
  hud: "10px"
  md: "12px"
  lg: "16px"
  shell: "48px"
  rail: "460px"
components:
  nav-shell:
    backgroundColor: "{colors.shell-indigo}"
    textColor: "{colors.shell-ink}"
    height: "{spacing.shell}"
    padding: "0 16px"
  nav-tab:
    backgroundColor: "{colors.shell-indigo}"
    textColor: "{colors.shell-muted}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  nav-tab-active:
    backgroundColor: "{colors.paper-ground}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "40px"
  button-primary:
    backgroundColor: "{colors.shell-indigo}"
    textColor: "{colors.shell-ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "{colors.shell-indigo-hover}"
  button-secondary:
    backgroundColor: "{colors.paper-sheet}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.paper-recessed}"
  segmented-track:
    backgroundColor: "{colors.paper-ground}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xxs}"
  segmented-item-active:
    backgroundColor: "{colors.shell-indigo}"
    textColor: "{colors.shell-ink}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  risk-badge-safe:
    backgroundColor: "{colors.risk-safe-bg}"
    textColor: "{colors.risk-safe}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  risk-badge-watch:
    backgroundColor: "{colors.risk-watch-bg}"
    textColor: "{colors.risk-watch}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  risk-badge-warning:
    backgroundColor: "{colors.risk-warning-bg}"
    textColor: "{colors.risk-warning}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  risk-badge-critical:
    backgroundColor: "{colors.risk-critical-bg}"
    textColor: "{colors.risk-critical}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  flood-gauge-chamber:
    backgroundColor: "{colors.paper-recessed}"
    rounded: "{rounded.sm}"
    width: "44px"
    height: "160px"
  corridor-row:
    backgroundColor: "{colors.paper-ground}"
    textColor: "{colors.ink-primary}"
    padding: "10px 8px"
  corridor-row-selected:
    backgroundColor: "{colors.tide-blue-bg}"
  map-hud-strip:
    backgroundColor: "{colors.paper-sheet}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "6px 10px"
---

# Design System: FloodSafe HCMC

## Overview

**Creative North Star: "Saigon Tide Almanac"**

FloodSafe HCMC is designed as a daylight hydrological field almanac rather than a generic SaaS dashboard. A deep river-indigo top navigation bar anchors the three operational workspaces, while warm archival paper surfaces, crisp `1px` structural rules, and tabular monospace instrumentation keep street-level flood depth, motorbike exhaust clearance (`20 cm`), and ground-floor doorway thresholds (`30 cm`) immediately legible on both bright classroom projectors and mobile screens.

Spatial hierarchy flows outward from the interactive Ho Chi Minh City map. Rather than trapping terrain and flood corridors inside padded cards, the edge-to-edge map sits flush beside a docked `460px` inspector sheet divided into flat tonal bands. Generic soft shadows, rounded SaaS pill clutter, and dark-mode glass effects are deliberately absent so color-coded risk tiers and threshold markers remain unmistakable in daylight.

**Key Characteristics:**
- Deep River Indigo (`#102a43`) top datum bar with folder-style active tabs that open directly onto warm almanac paper (`#f5f1e8`).
- Full-viewport desktop split workspace (`calc(100vh - 48px)`) pairing an unobstructed interactive map with a `460px` scrollable inspector rail.
- Flat, zero-shadow panel architecture stratified strictly by tonal paper shifts (`#fcfaf5`, `#f5f1e8`, `#ebe5d8`) and `1px` rules (`#d4cbb9`, `#9e937f`).
- Dual-font operational voice pairing `Work Sans` UI copy with `Chivo Mono` tabular telemetry (`tabular-nums`) for live depth, onset, and tide readouts.
- Calibrated four-tier maritime severity encoding locked to physical HCMC thresholds (`<10 cm` safe, `10-19 cm` watch, `20-34 cm` bike risk, `35+ cm` critical).

## Colors

The palette contrasts an authoritative maritime indigo shell and sunlit warm paper neutrals against high-contrast hydrological signal hues tested for bright projector legibility.

### Primary
- **Shell Indigo** (`#102a43`): Top `48px` navigation bar background, active segmented control pills, primary full-width action buttons, slider accent color, and focus-visible rings.
- **Shell Indigo Hover** (`#1b3d5c`): Hover state for primary action buttons, inactive header tabs, and header action buttons.
- **Shell Indigo Subtle** (`#244b6e`): Hairline border framing header pills and resident profile trigger inside the top datum shell.
- **Shell Ink** (`#f7f4ec`): Primary light text and icons placed on Shell Indigo buttons, active pills, and top navigation controls.
- **Shell Muted** (`#a6bbd0`): Secondary icon and muted metadata ink inside the dark indigo header.

### Secondary
- **Tide Blue** (`#16598f`): Saigon River tide curve, rainfall slider readout, and park-and-shuttle transit status accents.
- **Tide Blue Tint** (`#e4eff8`): Selected corridor row highlight (`65%` tint), selected route highlight, and text `::selection` background.
- **Tide Blue Border** (`#9bc0df`): Hairline border around selected transit badges and live detour status banners.

### Neutral
- **Paper Ground** (`#f5f1e8`): Base workspace canvas, active folio tab background, secondary inspector bands, and segmented control tracks.
- **Paper Sheet** (`#fcfaf5`): Elevated daylight sheet surface for primary alert bands, route comparison cards, floating map HUD strips (`95%` opacity), and Leaflet/MapLibre controls.
- **Paper Recessed** (`#ebe5d8`): Inset surface for map loading canvases, flood gauge chambers, scrollbar tracks, and crowd-report action bands.
- **Rule Hairline** (`#d4cbb9`): Internal `1px` horizontal and vertical dividers separating table rows, telemetry cells, and band subsections.
- **Rule Strong** (`#9e937f`): Structural `1px` dividers between the map canvas and docked `460px` rail, table header underlines, floating HUD borders, and gauge chamber frames.
- **Ink Primary** (`#141c24`): Primary corridor names, headings, form inputs, and high-contrast numeric KPIs.
- **Ink Secondary** (`#3c4a57`): District labels, prose impact summaries, telemetry captions, and inactive segmented button labels.
- **Ink Muted** (`#475569`): Gauge scale ticks, slider range bounds, and non-flooding `Clear` onset cells.

### Semantic Risk Tiers
- **Safe (`<10 cm`)** (`#0b5e57` ink on `#e2f3f0` tint, `#86cfc5` border): Dry or passable roadbeds below watch threshold; also used for verified checklist completion and safe route clearance.
- **Watch (`10-19 cm`)** (`#7c4200` ink on `#fcf0da` tint, `#e5be73` border): Rising ponding approaching motorbike exhaust clearance; also marks drainage blockage readouts.
- **Bike Risk (`20-34 cm`)** (`#a3300d` ink on `#fdece5` tint, `#eba085` border): Exceeds the `20 cm` motorbike exhaust limit (`1 to 3M VND` repair risk) and drives the `20 cm Exhaust` gauge threshold line.
- **Critical (`35+ cm`)** (`#a6132f` ink on `#fbe5e9` tint, `#e48fa0` border): Severe flooding surpassing the `30 cm` ground-floor doorway threshold; anchors critical corridor badges and the `30 cm Doorway` gauge threshold line.

### Named Rules
**The Folio Datum Rule.** Reserve deep Shell Indigo (`#102a43`) strictly for the `48px` top navigation bar, active segmented toggles, and isolated primary action buttons; never wrap inspector bands or workspace sheets in dark cards.
**The Multi-Modal Risk Rule.** Always pair semantic risk colors with explicit centimeter values, threshold labels, or status icons so flood severity stays readable for color-vision-deficient users and under projector washout.

## Typography

**Display Font:** `Chivo Mono` (with `ui-monospace`, `SFMono-Regular`, `monospace`)
**Body Font:** `Work Sans` (with `ui-sans-serif`, `system-ui`, `sans-serif`)
**Label/Mono Font:** `Chivo Mono` (`tabular-nums`, weights `400`, `500`, `600`, `700`)

**Character:** Compact, humanist sans-serif prose meets crisp, fixed-width instrument numerals. `Work Sans` handles district names, street advisories, and controls with clean Vietnamese diacritic support, while `Chivo Mono` keeps rapidly changing water depths, onset countdowns, and percentages vertically locked during slider interaction.

### Hierarchy
- **Display** (`700`, `32px-36px` / `2.125rem` base, line-height `1`, letter-spacing `-0.03em`): Monumental `Chivo Mono` water-depth and metric readouts (`39 cm`) placed beside the calibrated vertical gauge; route ETA headers use a compact `22px` (`-0.02em`) ledger variant.
- **Headline** (`700`, `19px` / `1.1875rem`, line-height `1.25`, letter-spacing `-0.02em`): Selected street profile title inside the 3D hotspot inspector.
- **Title** (`600`, `15px` / `0.9375rem`, line-height `1.375`, letter-spacing `-0.015em`): Band headings, resident alert header, and `FloodSafe HCMC` brand wordmark; navigation ledger bands step down slightly to `14px` semibold.
- **Body** (`400-500`, `12px` / `0.75rem`, line-height `1.625`, letter-spacing `0em`): Operational summaries, corridor impact notes, checklist items, and advisory steps (`13px-13.5px` semibold/medium for primary buttons, select controls, and desktop folio tabs).
- **Label** (`600`, `11px` / `0.6875rem`, line-height `1.2`, letter-spacing `0em`): `Chivo Mono` risk badges, table column metrics (`11.5px`), floating HUD counters, sensor IDs, and `10px` ruler ticks.

### Named Rules
**The Tabular Telemetry Rule.** Apply `Chivo Mono` with `font-variant-numeric: tabular-nums` to every centimeter depth, countdown (`+15m`, `Now`), percentage, and coordinate metric so scrubbing forecast sliders never shifts column alignment.
**The Dual-Voice Pairing Rule.** Keep corridor titles, driver tags, and resident guidance in `Work Sans` and restrict `Chivo Mono` to quantitative telemetry, risk pills, and calibrated instrument scales.

## Layout

On desktop (`>= 1024px`), every page fills the exact remaining viewport height (`calc(100vh - 48px)`) beneath the sticky `48px` Indigo Folio Navigation Bar with zero outer page scroll (`overflow-hidden`). On `/` and `/hotspots`, an edge-to-edge interactive map commands the left column (`minmax(0, 1fr)`, ~`66%` at `1440px`) beside a docked `460px` scrollable almanac rail on the right. On `/navigate`, the split mirrors (`460px` route planner rail on the left, edge-to-edge route map on the right) to support left-to-right origin selection into route visualization.

Floating map HUD strips sit `10px` inside the map canvas (`top-2.5 left-2.5`) with a `52px` right margin (`right-[52px]`) so Leaflet and MapLibre zoom controls stay completely unobstructed, and a `28px` bottom offset (`bottom-7`) clears attribution strips. Below `1024px`, the layout stacks vertically with a bounded map canvas (`420px` default, `500px` at `>= 640px`, `440px-500px` on `/hotspots`) above the full-width inspector sheet. Below `640px`, forecast range sliders dock directly beneath the map canvas so small phone viewports keep the map clear.

Inside the `460px` rail, bands use uniform `16px` (`p-4`) padding, `12px-14px` internal vertical rhythm, and alternating `#fcfaf5` and `#f5f1e8` surfaces separated by `1px` rules.

### Named Rules
**The Map-First Split Rule.** Never box the city map inside padded grid cards on desktop; dock it full-bleed against the `460px` inspector rail across `calc(100vh - 48px)`.

## Elevation & Depth

FloodSafe HCMC is a flat, hairline-ruled paper workspace. Docked inspector bands, telemetry ledgers, segmented controls, route comparison cards, and floating map HUD bars carry zero drop shadows (`box-shadow: none`), communicating depth instead through warm tonal shifts (`#fcfaf5` active sheet over `#f5f1e8` ground over `#ebe5d8` recessed well) and explicit `1px` structural borders (`#d4cbb9` and `#9e937f`).

Crisp, tight indigo-tinted shadows appear strictly on map-canvas overlays and transient header dialogs so controls lift cleanly off detailed street tiles without blurred SaaS glow.

### Shadow Vocabulary
- **Sheet Flat** (`box-shadow: none`): Default elevation for all inspector bands, table rows, gauges, route cards, and floating HUD control bars.
- **Map Control Crisp** (`box-shadow: 0 2px 8px rgba(16, 42, 67, 0.1)`): Applied to Leaflet zoom stacks (`.leaflet-control-zoom`) and MapLibre navigation groups (`.maplibregl-ctrl-group`) framed by `1px solid #9e937f`.
- **Map Popup Crisp** (`box-shadow: 0 4px 12px rgba(16, 42, 67, 0.14)`): Applied to Leaflet street and parking popups (`.leaflet-popup-content-wrapper`) on `#fcfaf5` with a `1px solid #9e937f` border.

### Named Rules
**The Flat-Sheet Rule.** Inspector bands, corridor rows, and floating HUD bars stay flat (`box-shadow: none`) and separate via `1px` rules and paper contrast; reserve tight indigo-tinted shadows (`<= 12px` blur) exclusively for map zoom controls, map popups, and the transient resident popover.

## Shapes

Every interactive element, container, and data chip uses sharp architectural corners between `1px` and `4px`:
- `1px` radius for square color-key swatches and row selection markers.
- `2px` radius for risk tier badges, sensor ID chips, driver tags, segmented control buttons, scrollbar thumbs, and the vertical gauge chamber.
- `3px` radius for primary action buttons, route comparison rows, select dropdowns, floating map HUD strips, and Leaflet/MapLibre control frames.
- `4px` radius reserved for top-bound active folio folder tabs (`rounded-t-[4px]`) and the resident alert popover.

### Named Rules
**The Architectural Edge Rule.** Keep corner radii strictly between `1px` and `4px` across all buttons, badges, inputs, and panels; never introduce pill radii (`9999px`) or soft `>= 8px` SaaS card rounding.

## Components

### Indigo Folio Nav Bar
Full-width `48px` (`h-12`) sticky top datum bar (`#102a43` background, `1px solid #081726` bottom border) housing the `FloodSafe HCMC` brand mark, bottom-aligned folder tabs, a `Simulated Prototype` mono tag, and the resident profile popover trigger.
- **Shape:** Active desktop tab uses top-only `4px` radii (`rounded-t-[4px]`) with `-1px` bottom overlap so `#f5f1e8` opens seamlessly into the workspace canvas; inactive tabs use `3px` top radii; mobile wraps onto a `4px`-padded `#163654` sub-strip with `3px` tabs.
- **Colors:** Active tab fills `#f5f1e8` with `#141c24` semibold ink and `1px` `#9e937f` top/side border; inactive tabs use `#d5e0eb` medium ink hovering to `#1b3d5c` background and white text.
- **Focus:** `2px solid #f7f4ec` focus-visible outline to stay legible against the dark indigo bar.

### Primary Action Button
Isolated full-width action trigger (`Route around ...` on `/` and `/hotspots`, `Report Flood on Active Route` on `/navigate`) positioned cleanly at the foot of its decision band.
- **Shape:** Sharp rectangular `3px` radius, full column width (`100%`), `10px 16px` padding (`12px 16px` on the live flood report trigger).
- **Colors:** `#102a43` fill with `#f7f4ec` `13px` semibold label and `16px` inline icons; hover shifts smoothly (`150ms`) to `#1b3d5c`.
- **Secondary Counterpart:** Clearing or secondary actions use `#fcfaf5` fill, `#141c24` text, `1px solid #9e937f` border, hovering to `#ebe5d8` or `#f5f1e8`.

### Segmented Control
Compact single-choice track used for scenario presets, forecast time horizons (`Now` to `+6h`), corridor filters, 3D metric/season selectors, and flood conditions.
- **Shape:** Outer track uses `2px` (`p-0.5`, `gap-0.5`) padding with `2px` (or `3px` on `/navigate`) corner radius and `1px solid #d4cbb9` or `#9e937f` border; inner options use `2px` radius.
- **Colors:** Track sits on `#f5f1e8` or `#ebe5d8`; selected option flips to `#102a43` fill with `#f7f4ec` semibold text (flood condition toggles on `/navigate` switch to semantic `#0b5e57`, `#a3300d`, or `#a6132f` fills). Unselected items sit in `#3c4a57` and hover onto `#ebe5d8` or `#fcfaf5`.

### FloodDepthGauge
Calibrated vertical `0-60 cm` hydrological column paired beside monumental depth readouts for single-street inspection or dual-column direct-vs-detour comparison.
- **Shape:** `44px` wide (`80px` dual-column) by `160px` tall (`128px` compact) chamber with `2px` corners, `1px solid #9e937f` border, and `#ebe5d8` recessed background.
- **Calibration & Motion:** Right-aligned `10px` `Chivo Mono` ruler ticks (`60` down to `0`) highlight `20` (`#a3300d`) and `30` (`#a6132f`); horizontal `1px` dashed threshold lines and callouts (`20 cm Exhaust`, `30 cm Doorway`) span the chamber while the semantic fill scales from the bottom over `200ms ease-out`.

### Corridor Forecast Row
Uniform hairline-ruled table row inside the synchronized `10`-corridor index (`/` and `/hotspots`), locking street title, district, onset countdown, probability, and depth badge into crisp tabular alignment.
- **Shape:** Full-width horizontal band separated strictly by `1px solid #d4cbb9` bottom borders and `10px 8px` (`py-2.5`) cell rhythm.
- **States:** Default rows sit transparently on `#f5f1e8` and hover to `#fcfaf5`; the active row adopts `65%` `#e4eff8` tint with an `8px` (`1px` radius) `#102a43` marker square beside the street name. District 7 home carries an inline `Home` `#102a43` pill; onset text highlights `Now` in `#a6132f` and pending countdowns in `#a3300d`.

### Floating Map HUD Strip
Translucent daylight paper instrument bar anchored inside the map canvas (`top-2.5 left-2.5` or `bottom-7 left-2.5`) without drop shadow.
- **Shape:** `3px` radius, `1px solid #9e937f` border, `6px 10px` padding, leaving `52px` top-right clearance for Leaflet/MapLibre zoom controls.
- **Colors & Content:** `95%` `#fcfaf5` surface holding embedded segmented preset/horizon tracks, `1px` vertical `#d4cbb9` hairlines, `11px` `Chivo Mono` counters (`Critical`, `Bike Risk`), a clickable `D7 Home` focus chip, and collapsible `3`-slider driver controls (`Rain`, `Tide`, `Drains`).

### Named Rules
**The Isolated Action Rule.** Present at most one full-width `#102a43` primary action button per inspector band so high-urgency detour triggers stand out cleanly from hairline-ruled telemetry.

## Do's and Don'ts

### Do:
- **Do** dock the edge-to-edge HCMC map beside the `460px` almanac rail inside `calc(100vh - 48px)` on desktop (`>= 1024px`).
- **Do** separate adjacent bands, table rows, and HUD controls using `1px` `#d4cbb9` or `#9e937f` rules and `#fcfaf5` / `#f5f1e8` / `#ebe5d8` paper value steps.
- **Do** render every depth, tide, rainfall, percentage, and onset countdown in `Chivo Mono` with `tabular-nums`.
- **Do** anchor flood severity encodings and gauge thresholds directly to `20 cm` motorbike exhaust risk (`#a3300d`) and `30 cm` doorway breach (`#a6132f`).
- **Do** respect `@media (prefers-reduced-motion: reduce)` by collapsing transitions and animations across gauges, maps, and controls.

### Don't:
- **Don't** wrap workspace panels or KPI metrics in multi-column SaaS card grids with blurred drop shadows (`box-shadow` > `12px` blur or gray outer glow).
- **Don't** apply pill radii (`9999px`) or large soft corners (`>= 8px`) to buttons, risk badges, segmented controls, or HUD strips.
- **Don't** place dark `#102a43` fills on workspace inspector panels or telemetry tables; keep `#102a43` confined to the top datum bar, active toggles, and primary CTA triggers.
- **Don't** overlap top floating map HUD bars across the `52px` top-right map zoom control corridor.
- **Don't** encode flood risk by color alone without pairing explicit centimeter figures, risk labels, or icons.
