export type RiskLevel = "safe" | "watch" | "warning" | "critical";
export type HotspotMetric = "frequency" | "depth" | "risk";
export type HotspotSeason = "all" | "jul-aug" | "sep-oct" | "el-nino";
export type TimeHorizonHours = 0 | 1 | 2 | 3 | 6;

export interface ResidentProfile {
  name: string;
  role: string;
  homeLabel: string;
  homeAddress: string;
  homeStreetId: string;
  homeCoords: [number, number];
  campusLabel: string;
  campusAddress: string;
  campusCoords: [number, number];
  commuteDistanceKm: number;
  motorbikeSafeDepthCm: number;
  homeEntryDepthCm: number;
  repairCostRangeVnd: string;
  metroNote: string;
}

export interface HcmcStreetHotspot {
  id: string;
  name: string;
  shortName: string;
  district: string;
  center: [number, number];
  path: [number, number][];
  elevationM: number;
  curbStatus: string;
  historicalEventsPerYear: number;
  peakDepthCm: number;
  tideSensitivity: number;
  rainSensitivity: number;
  drainageScore: number;
  monthlyFrequency: number[];
  seasonMultipliers: Record<HotspotSeason, number>;
  sensorId: string;
  primaryDrivers: string[];
  impactSummary: string;
  motorbikeRepairExposure: string;
  commuteDelayRange: string;
  postFloodNote: string;
}

export interface ForecastScenario {
  id: "normal" | "monsoon" | "severe";
  label: string;
  summary: string;
  rainfallMmHr: number;
  tideMeters: number;
  drainLoadPct: number;
}

export interface ForecastParams {
  rainfallMmHr: number;
  tideMeters: number;
  drainLoadPct: number;
  horizonHours: TimeHorizonHours;
}

export interface StreetForecastResult {
  street: HcmcStreetHotspot;
  probabilityPct: number;
  predictedDepthCm: number;
  riskLevel: RiskLevel;
  contributions: {
    rainPct: number;
    tidePct: number;
    historyDrainPct: number;
  };
  minutesToFlood: number | null;
  sensorCurrentCm: number;
  risingCmPerHr: number;
  exceedsBikeLimit: boolean;
  exceedsHomeEntry: boolean;
}

export interface HourlyForecastPoint {
  hourOffset: number;
  label: string;
  rainfallMmHr: number;
  tideMeters: number;
  homeDepthCm: number;
  cityPeakDepthCm: number;
}

export interface DistrictCameraPreset {
  id: string;
  label: string;
  centerLngLat: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  focusStreetId?: string;
}

export const RESIDENT_PROFILE: ResidentProfile = {
  name: "Minh Tran",
  role: "HCMC University Student & Motorbike Commuter",
  homeLabel: "D7 Ground-Floor Apartment",
  homeAddress: "Huynh Tan Phat St, District 7, HCMC",
  homeStreetId: "huynh-tan-phat",
  homeCoords: [10.7345, 106.7332],
  campusLabel: "University Campus (Tan Binh)",
  campusAddress: "Cong Hoa Corridor, Tan Binh District, HCMC",
  campusCoords: [10.8012, 106.6545],
  commuteDistanceKm: 7.8,
  motorbikeSafeDepthCm: 20,
  homeEntryDepthCm: 30,
  repairCostRangeVnd: "1 to 3 million VND",
  metroNote: "Metro Line 1 does not pass near D7 home or Tan Binh campus",
};

export const RISK_META: Record<
  RiskLevel,
  {
    label: string;
    hex: string;
    fillHex: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
  }
> = {
  safe: {
    label: "Safe (<10 cm)",
    hex: "#0f766e",
    fillHex: "#ccfbf1",
    textClass: "text-[var(--risk-safe)]",
    bgClass: "bg-[var(--risk-safe-bg)]",
    borderClass: "border-[var(--risk-safe-border)]",
  },
  watch: {
    label: "Watch (10-19 cm)",
    hex: "#b45309",
    fillHex: "#fef3c7",
    textClass: "text-[var(--risk-watch)]",
    bgClass: "bg-[var(--risk-watch-bg)]",
    borderClass: "border-[var(--risk-watch-border)]",
  },
  warning: {
    label: "Bike Risk (20-34 cm)",
    hex: "#c2410c",
    fillHex: "#ffedd5",
    textClass: "text-[var(--risk-warning)]",
    bgClass: "bg-[var(--risk-warning-bg)]",
    borderClass: "border-[var(--risk-warning-border)]",
  },
  critical: {
    label: "Critical (35+ cm)",
    hex: "#be123c",
    fillHex: "#ffe4e6",
    textClass: "text-[var(--risk-critical)]",
    bgClass: "bg-[var(--risk-critical-bg)]",
    borderClass: "border-[var(--risk-critical-border)]",
  },
};

export const FORECAST_SCENARIOS: ForecastScenario[] = [
  {
    id: "normal",
    label: "Normal Afternoon",
    summary: "Light rain 18 mm/h, low Saigon tide 1.15 m, drains mostly clear.",
    rainfallMmHr: 18,
    tideMeters: 1.15,
    drainLoadPct: 35,
  },
  {
    id: "monsoon",
    label: "Sep Monsoon + High Tide",
    summary: "Heavy evening rain 68 mm/h coinciding with 1.58 m Saigon River tide.",
    rainfallMmHr: 68,
    tideMeters: 1.58,
    drainLoadPct: 72,
  },
  {
    id: "severe",
    label: "Severe Peak Tide",
    summary: "Extreme 96 mm/h storm burst with 1.72 m peak tide and blocked sewers.",
    rainfallMmHr: 96,
    tideMeters: 1.72,
    drainLoadPct: 88,
  },
];

export const HCMC_STREETS: HcmcStreetHotspot[] = [
  {
    id: "huynh-tan-phat",
    name: "Huynh Tan Phat St",
    shortName: "Huynh Tan Phat",
    district: "District 7",
    center: [10.7345, 106.7332],
    path: [
      [10.7435, 106.7302],
      [10.7378, 106.7321],
      [10.7345, 106.7332],
      [10.7275, 106.7358],
    ],
    elevationM: 0.9,
    curbStatus: "Unraised 12 cm curbs",
    historicalEventsPerYear: 28,
    peakDepthCm: 54,
    tideSensitivity: 0.95,
    rainSensitivity: 0.86,
    drainageScore: 0.28,
    monthlyFrequency: [0, 0, 1, 1, 2, 3, 5, 3, 6, 5, 2, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 0.92,
      "sep-oct": 1.32,
      "el-nino": 1.24,
    },
    sensorId: "IOT-D7-01",
    primaryDrivers: ["Low riverbank elevation (0.9 m)", "Saigon River tide backflow", "Blocked storm sewers"],
    impactSummary: "Ground-floor apartments face doorway water intrusion while stalled bikes incur 1 to 3M VND engine repairs.",
    motorbikeRepairExposure: "1 to 3M VND engine hydro-lock risk",
    commuteDelayRange: "30 min -> 2 hr 10 min",
    postFloodNote: "Heavy mud and debris remain for 24 to 48 hours after tide recession.",
  },
  {
    id: "tran-xuan-soan",
    name: "Tran Xuan Soan St",
    shortName: "Tran Xuan Soan",
    district: "District 7",
    center: [10.7522, 106.7118],
    path: [
      [10.7518, 106.7015],
      [10.7524, 106.7075],
      [10.7522, 106.7118],
      [10.7514, 106.7192],
    ],
    elevationM: 0.85,
    curbStatus: "Canal-level roadbed",
    historicalEventsPerYear: 26,
    peakDepthCm: 50,
    tideSensitivity: 0.98,
    rainSensitivity: 0.78,
    drainageScore: 0.3,
    monthlyFrequency: [0, 0, 0, 1, 2, 2, 4, 3, 6, 5, 3, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 0.88,
      "sep-oct": 1.38,
      "el-nino": 1.26,
    },
    sensorId: "IOT-D7-02",
    primaryDrivers: ["Kenh Te canal overtopping", "Unraised curb height", "Rapid tide surge"],
    impactSummary: "Direct canal spillover blocks east-west motorbike lanes linking District 7 toward Kenh Te Bridge.",
    motorbikeRepairExposure: "1.5 to 3M VND electrical & exhaust damage",
    commuteDelayRange: "25 min -> 2 hr 00 min",
    postFloodNote: "Canal silt and strong odor persist along roadside stalls.",
  },
  {
    id: "le-van-luong",
    name: "Le Van Luong St (South)",
    shortName: "Le Van Luong",
    district: "District 7",
    center: [10.7215, 106.7032],
    path: [
      [10.7292, 106.7024],
      [10.7248, 106.7029],
      [10.7215, 106.7032],
      [10.7145, 106.7041],
    ],
    elevationM: 0.8,
    curbStatus: "Low-land drainage basin",
    historicalEventsPerYear: 25,
    peakDepthCm: 52,
    tideSensitivity: 0.9,
    rainSensitivity: 0.9,
    drainageScore: 0.25,
    monthlyFrequency: [0, 0, 0, 1, 2, 3, 4, 3, 5, 5, 2, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 0.95,
      "sep-oct": 1.28,
      "el-nino": 1.22,
    },
    sensorId: "IOT-D7-04",
    primaryDrivers: ["0.8 m lowland basin", "Slow drainage outflow", "Urban sprawl runoff"],
    impactSummary: "Strands residential alleys and prevents Grab Bike pickups when water stays above 30 cm for hours.",
    motorbikeRepairExposure: "1 to 2.8M VND stator & air-filter damage",
    commuteDelayRange: "35 min -> 2 hr 15 min",
    postFloodNote: "Standing puddles remain past next morning rush hour.",
  },
  {
    id: "quoc-huong",
    name: "Quoc Huong St (Thao Dien)",
    shortName: "Quoc Huong",
    district: "Thu Duc / D2",
    center: [10.8072, 106.7335],
    path: [
      [10.8032, 106.7322],
      [10.8058, 106.7330],
      [10.8072, 106.7335],
      [10.8118, 106.7351],
    ],
    elevationM: 0.95,
    curbStatus: "River bend depression",
    historicalEventsPerYear: 23,
    peakDepthCm: 48,
    tideSensitivity: 0.88,
    rainSensitivity: 0.84,
    drainageScore: 0.34,
    monthlyFrequency: [0, 0, 0, 1, 2, 2, 4, 3, 5, 4, 2, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 0.9,
      "sep-oct": 1.26,
      "el-nino": 1.18,
    },
    sensorId: "IOT-TD-01",
    primaryDrivers: ["Saigon River bend tide", "Impervious urban infill", "Undersized culverts"],
    impactSummary: "Cuts off motorbike feeders around Thao Dien even when nearby elevated Metro Line 1 stays dry.",
    motorbikeRepairExposure: "1 to 2.5M VND drivetrain & belt wear",
    commuteDelayRange: "20 min -> 1 hr 40 min",
    postFloodNote: "Leaves debris across narrow two-way intersections.",
  },
  {
    id: "nguyen-huu-canh",
    name: "Nguyen Huu Canh (Landmark 81)",
    shortName: "Nguyen Huu Canh",
    district: "Binh Thanh",
    center: [10.7928, 106.7188],
    path: [
      [10.7885, 106.7115],
      [10.7912, 106.7155],
      [10.7928, 106.7188],
      [10.7962, 106.7235],
    ],
    elevationM: 1.0,
    curbStatus: "Overpass low pocket",
    historicalEventsPerYear: 21,
    peakDepthCm: 46,
    tideSensitivity: 0.78,
    rainSensitivity: 0.92,
    drainageScore: 0.38,
    monthlyFrequency: [0, 0, 0, 1, 2, 2, 4, 2, 5, 4, 1, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 1.04,
      "sep-oct": 1.22,
      "el-nino": 1.25,
    },
    sensorId: "IOT-BT-01",
    primaryDrivers: ["High-density runoff around Landmark 81", "Pump station overload", "Tide-locked outfall"],
    impactSummary: "Buses crowd bike lanes during heavy storms while Landmark 81 ground approaches face rapid ponding.",
    motorbikeRepairExposure: "1.2 to 3M VND engine stall risk",
    commuteDelayRange: "20 min -> 1 hr 50 min",
    postFloodNote: "Heavy traffic congestion spills onto Saigon Bridge ramps.",
  },
  {
    id: "nguyen-van-linh-d7",
    name: "Nguyen Van Linh Crossing",
    shortName: "Nguyen Van Linh",
    district: "District 7",
    center: [10.7318, 106.7060],
    path: [
      [10.7322, 106.6975],
      [10.7319, 106.7022],
      [10.7318, 106.7060],
      [10.7315, 106.7145],
    ],
    elevationM: 1.1,
    curbStatus: "Wide boulevard dip",
    historicalEventsPerYear: 19,
    peakDepthCm: 38,
    tideSensitivity: 0.72,
    rainSensitivity: 0.85,
    drainageScore: 0.44,
    monthlyFrequency: [0, 0, 0, 1, 1, 2, 4, 2, 4, 4, 1, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 1.02,
      "sep-oct": 1.18,
      "el-nino": 1.15,
    },
    sensorId: "IOT-D7-03",
    primaryDrivers: ["Truck-lane storm grates clogged", "High runoff volume", "Moderate tidal backpressure"],
    impactSummary: "Deep water pools on outer motorbike lanes force riders into fast bus/truck lanes.",
    motorbikeRepairExposure: "1 to 2M VND spark & CVT water ingress",
    commuteDelayRange: "25 min -> 1 hr 35 min",
    postFloodNote: "Grate leaf litter slows post-storm drainage.",
  },
  {
    id: "calmette-nguyen-thai-binh",
    name: "Calmette & Nguyen Thai Binh",
    shortName: "Calmette D1",
    district: "District 1",
    center: [10.7685, 106.6982],
    path: [
      [10.7652, 106.6968],
      [10.7672, 106.6976],
      [10.7685, 106.6982],
      [10.7715, 106.6994],
    ],
    elevationM: 1.3,
    curbStatus: "Historic core drain bottleneck",
    historicalEventsPerYear: 16,
    peakDepthCm: 34,
    tideSensitivity: 0.65,
    rainSensitivity: 0.88,
    drainageScore: 0.42,
    monthlyFrequency: [0, 0, 0, 0, 1, 2, 3, 2, 4, 3, 1, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 1.06,
      "sep-oct": 1.15,
      "el-nino": 1.16,
    },
    sensorId: "IOT-D1-01",
    primaryDrivers: ["Aging CBD sewer mains", "Ben Nghe canal surge", "Peak rush-hour runoff"],
    impactSummary: "Disrupts central District 1 office commuters and raises ride-hail surge prices when bikes stall.",
    motorbikeRepairExposure: "1 to 2.2M VND engine & brake service",
    commuteDelayRange: "15 min -> 1 hr 20 min",
    postFloodNote: "Sidewalk curb wash leaves slippery grime near Ben Thanh.",
  },
  {
    id: "truong-chinh-cong-hoa",
    name: "Truong Chinh & Cong Hoa",
    shortName: "Truong Chinh",
    district: "Tan Binh",
    center: [10.8012, 106.6520],
    path: [
      [10.7978, 106.6585],
      [10.7998, 106.6550],
      [10.8012, 106.6520],
      [10.8045, 106.6458],
    ],
    elevationM: 1.8,
    curbStatus: "Surface runoff bottleneck",
    historicalEventsPerYear: 15,
    peakDepthCm: 32,
    tideSensitivity: 0.35,
    rainSensitivity: 0.95,
    drainageScore: 0.46,
    monthlyFrequency: [0, 0, 0, 1, 1, 2, 4, 2, 3, 2, 0, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 1.24,
      "sep-oct": 1.02,
      "el-nino": 1.2,
    },
    sensorId: "IOT-TB-01",
    primaryDrivers: ["Intense cloudburst runoff", "Blocked curb inlets", "No nearby Metro feeder"],
    impactSummary: "Delays student commutes to Tan Binh campuses from 30 minutes to over 2 hours during intense rain bursts.",
    motorbikeRepairExposure: "0.8 to 2M VND muffler & ignition risk",
    commuteDelayRange: "30 min -> 2 hr 05 min",
    postFloodNote: "Clears faster than river districts once rain stops, but gridlock lingers.",
  },
  {
    id: "nguyen-bieu-vo-van-kiet",
    name: "Vo Van Kiet & Nguyen Bieu",
    shortName: "Nguyen Bieu",
    district: "D1 / D5 Border",
    center: [10.7565, 106.6895],
    path: [
      [10.7542, 106.6852],
      [10.7556, 106.6878],
      [10.7565, 106.6895],
      [10.7582, 106.6932],
    ],
    elevationM: 1.2,
    curbStatus: "Bridge ramp underpass",
    historicalEventsPerYear: 14,
    peakDepthCm: 31,
    tideSensitivity: 0.7,
    rainSensitivity: 0.78,
    drainageScore: 0.5,
    monthlyFrequency: [0, 0, 0, 0, 1, 2, 3, 2, 3, 2, 1, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 0.96,
      "sep-oct": 1.18,
      "el-nino": 1.14,
    },
    sensorId: "IOT-D5-01",
    primaryDrivers: ["Tau Hu canal high water", "Ramp dip ponding", "Inter-district bottleneck"],
    impactSummary: "Impacts north-south detour corridors when commuters bypass District 7 canal bridges.",
    motorbikeRepairExposure: "0.8 to 1.8M VND splash & electrical fault",
    commuteDelayRange: "20 min -> 1 hr 15 min",
    postFloodNote: "Passable via elevated bridge deck once warned early.",
  },
  {
    id: "phan-xich-long-nhieu-loc",
    name: "Truong Sa / Nhieu Loc Canal",
    shortName: "Nhieu Loc Canal",
    district: "Phu Nhuan / Binh Thanh",
    center: [10.7942, 106.6915],
    path: [
      [10.7924, 106.6854],
      [10.7935, 106.6888],
      [10.7942, 106.6915],
      [10.7955, 106.6968],
    ],
    elevationM: 1.4,
    curbStatus: "Canal wall seepage pocket",
    historicalEventsPerYear: 13,
    peakDepthCm: 29,
    tideSensitivity: 0.55,
    rainSensitivity: 0.84,
    drainageScore: 0.54,
    monthlyFrequency: [0, 0, 0, 0, 1, 2, 3, 2, 3, 2, 0, 0],
    seasonMultipliers: {
      all: 1.0,
      "jul-aug": 1.08,
      "sep-oct": 1.1,
      "el-nino": 1.15,
    },
    sensorId: "IOT-PN-01",
    primaryDrivers: ["Stormwater canal surge", "Storm grate debris", "High bike density"],
    impactSummary: "Moderate flooding forces bikes to slow down, compounding evening travel time across central bridges.",
    motorbikeRepairExposure: "Low to 1.5M VND prolonged splash risk",
    commuteDelayRange: "20 min -> 1 hr 05 min",
    postFloodNote: "Drainage recovers within 90 minutes post-storm.",
  },
];

export const DISTRICT_CAMERA_PRESETS: DistrictCameraPreset[] = [
  {
    id: "overview",
    label: "HCMC Overview",
    centerLngLat: [106.705, 10.764],
    zoom: 12.1,
    pitch: 56,
    bearing: -22,
  },
  {
    id: "district-7",
    label: "District 7 Lowlands",
    centerLngLat: [106.721, 10.737],
    zoom: 13.4,
    pitch: 60,
    bearing: -16,
    focusStreetId: "huynh-tan-phat",
  },
  {
    id: "landmark-81",
    label: "Landmark 81 / Binh Thanh",
    centerLngLat: [106.720, 10.794],
    zoom: 13.7,
    pitch: 58,
    bearing: 18,
    focusStreetId: "nguyen-huu-canh",
  },
  {
    id: "district-1",
    label: "District 1 Core",
    centerLngLat: [106.697, 10.768],
    zoom: 13.8,
    pitch: 54,
    bearing: -28,
    focusStreetId: "calmette-nguyen-thai-binh",
  },
  {
    id: "tan-binh",
    label: "Tan Binh Corridor",
    centerLngLat: [106.652, 10.801],
    zoom: 13.6,
    pitch: 52,
    bearing: 12,
    focusStreetId: "truong-chinh-cong-hoa",
  },
];

export function toLngLat(coords: [number, number]): [number, number] {
  return [coords[1], coords[0]];
}

export function classifyRisk(depthCm: number): RiskLevel {
  if (depthCm < 10) return "safe";
  if (depthCm < 20) return "watch";
  if (depthCm < 35) return "warning";
  return "critical";
}

function horizonMultiplier(horizonHours: TimeHorizonHours): number {
  switch (horizonHours) {
    case 0:
      return 0.56;
    case 1:
      return 0.78;
    case 2:
      return 0.96;
    case 3:
      return 1.05;
    case 6:
      return 0.82;
  }
}

export function computeStreetForecast(
  street: HcmcStreetHotspot,
  params: ForecastParams
): StreetForecastResult {
  const elevFactor = Math.max(0.68, 1.85 - street.elevationM);
  const drainFactor = 0.62 + (params.drainLoadPct / 100) * 0.75 + (1 - street.drainageScore) * 0.42;

  const rawRain = (params.rainfallMmHr / 72) * 20 * street.rainSensitivity * drainFactor;
  const tideAboveSafe = Math.max(0, params.tideMeters - 1.05);
  const rawTide = (tideAboveSafe / 0.65) * 22 * street.tideSensitivity * elevFactor;
  const rawHistory = (street.historicalEventsPerYear / 28) * 6.5 * (0.65 + (params.drainLoadPct / 100) * 0.55);

  const horizonScale = horizonMultiplier(params.horizonHours);
  const peakAtFullHorizon = rawRain + rawTide + rawHistory;
  const predictedDepthCm = Math.max(
    2,
    Math.min(64, Math.round(peakAtFullHorizon * horizonScale))
  );

  // Current live sensor reading (always reflects t = 0 baseline of current conditions)
  const sensorCurrentCm = Math.max(
    2,
    Math.min(54, Math.round(peakAtFullHorizon * 0.54))
  );

  const totalDriver = Math.max(1, rawRain + rawTide + rawHistory);
  const rainPct = Math.round((rawRain / totalDriver) * 100);
  const tidePct = Math.round((rawTide / totalDriver) * 100);
  const historyDrainPct = Math.max(0, 100 - rainPct - tidePct);

  const probabilityPct = Math.max(
    8,
    Math.min(98, Math.round((predictedDepthCm / 42) * 86 + (street.historicalEventsPerYear / 28) * 12))
  );

  const risingCmPerHr =
    params.horizonHours === 6
      ? -Math.max(1, Math.round((predictedDepthCm - sensorCurrentCm) * 0.25))
      : Math.max(1, Math.round((peakAtFullHorizon * 1.05 - sensorCurrentCm) / 3));

  let minutesToFlood: number | null = null;
  if (predictedDepthCm >= 20) {
    if (sensorCurrentCm >= 20) {
      minutesToFlood = 0;
    } else {
      const gap = 20 - sensorCurrentCm;
      const ratePerMin = Math.max(0.15, risingCmPerHr / 60);
      minutesToFlood = Math.min(240, Math.max(12, Math.round(gap / ratePerMin)));
    }
  }

  return {
    street,
    probabilityPct,
    predictedDepthCm,
    riskLevel: classifyRisk(predictedDepthCm),
    contributions: {
      rainPct,
      tidePct,
      historyDrainPct,
    },
    minutesToFlood,
    sensorCurrentCm,
    risingCmPerHr,
    exceedsBikeLimit: predictedDepthCm >= RESIDENT_PROFILE.motorbikeSafeDepthCm,
    exceedsHomeEntry: predictedDepthCm >= RESIDENT_PROFILE.homeEntryDepthCm,
  };
}

export function build12HourForecastSeries(
  params: ForecastParams,
  focusStreetId = RESIDENT_PROFILE.homeStreetId
): HourlyForecastPoint[] {
  const focusStreet =
    HCMC_STREETS.find((s) => s.id === focusStreetId) ?? HCMC_STREETS[0];

  const baseNow = computeStreetForecast(focusStreet, {
    ...params,
    horizonHours: 0,
  }).predictedDepthCm;
  const peakFactor = computeStreetForecast(focusStreet, {
    ...params,
    horizonHours: 3,
  }).predictedDepthCm;

  const curveWeights = [
    0.56, 0.78, 0.96, 1.05, 1.01, 0.91, 0.82, 0.72, 0.62, 0.53, 0.45, 0.39, 0.34,
  ];
  const rainCurve = [
    0.72, 0.92, 1.08, 1.0, 0.82, 0.64, 0.48, 0.35, 0.28, 0.22, 0.18, 0.15, 0.14,
  ];
  const tideCurve = [
    0.84, 0.91, 0.97, 1.02, 1.04, 0.98, 0.90, 0.81, 0.74, 0.70, 0.72, 0.77, 0.82,
  ];

  const allStreetsPeak3h = Math.max(
    ...HCMC_STREETS.map((s) =>
      computeStreetForecast(s, { ...params, horizonHours: 3 }).predictedDepthCm
    )
  );

  return curveWeights.map((weight, hourOffset) => {
    const homeDepthCm =
      hourOffset === 0
        ? baseNow
        : Math.max(2, Math.min(64, Math.round((peakFactor / 1.05) * weight)));
    const cityPeakDepthCm = Math.max(
      homeDepthCm,
      Math.min(68, Math.round((allStreetsPeak3h / 1.05) * weight))
    );
    const rainfallMmHr = Math.max(
      2,
      Math.round(params.rainfallMmHr * rainCurve[hourOffset])
    );
    const tideMeters = Number(
      Math.max(0.7, Math.min(1.9, params.tideMeters * tideCurve[hourOffset])).toFixed(2)
    );

    return {
      hourOffset,
      label: hourOffset === 0 ? "Now" : `+${hourOffset}h`,
      rainfallMmHr,
      tideMeters,
      homeDepthCm,
      cityPeakDepthCm,
    };
  });
}

export function getHotspotMetricValue(
  street: HcmcStreetHotspot,
  metric: HotspotMetric,
  season: HotspotSeason
): {
  value: number;
  unit: string;
  formatted: string;
  riskLevel: RiskLevel;
  riskScore: number;
} {
  const mult = street.seasonMultipliers[season];
  const adjustedFreq = Math.max(4, Math.round(street.historicalEventsPerYear * mult));
  const adjustedDepth = Math.min(
    68,
    Math.round(street.peakDepthCm * (0.72 + mult * 0.28))
  );
  const rawRiskScore = Math.min(
    99,
    Math.round(
      (adjustedFreq / 36) * 42 +
        (adjustedDepth / 64) * 40 +
        (1 - street.drainageScore) * 18
    )
  );

  if (metric === "frequency") {
    const riskLevel: RiskLevel =
      adjustedFreq >= 26
        ? "critical"
        : adjustedFreq >= 19
          ? "warning"
          : adjustedFreq >= 13
            ? "watch"
            : "safe";
    return {
      value: adjustedFreq,
      unit: "events/yr",
      formatted: `${adjustedFreq}/yr`,
      riskLevel,
      riskScore: rawRiskScore,
    };
  }

  if (metric === "depth") {
    return {
      value: adjustedDepth,
      unit: "cm",
      formatted: `${adjustedDepth} cm`,
      riskLevel: classifyRisk(adjustedDepth),
      riskScore: rawRiskScore,
    };
  }

  const riskLevel: RiskLevel =
    rawRiskScore >= 76
      ? "critical"
      : rawRiskScore >= 58
        ? "warning"
        : rawRiskScore >= 40
          ? "watch"
          : "safe";
  return {
    value: rawRiskScore,
    unit: "/ 100",
    formatted: `${rawRiskScore}/100`,
    riskLevel,
    riskScore: rawRiskScore,
  };
}

function buildOctagonRingLngLat(
  centerLatLng: [number, number],
  radiusMeters: number
): [number, number][] {
  const [lat, lng] = centerLatLng;
  const latRad = (lat * Math.PI) / 180;
  const dLat = radiusMeters / 111320;
  const dLng = radiusMeters / (111320 * Math.cos(latRad));

  const ring: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI * 2) / 8 + Math.PI / 8;
    ring.push([
      Number((lng + Math.cos(angle) * dLng).toFixed(6)),
      Number((lat + Math.sin(angle) * dLat).toFixed(6)),
    ]);
  }
  ring.push(ring[0]);
  return ring;
}

function buildCorridorRibbonRingLngLat(
  pathLatLng: [number, number][],
  halfWidthMeters: number
): [number, number][] {
  const first = pathLatLng[0];
  const last = pathLatLng[pathLatLng.length - 1];
  const avgLatRad = ((first[0] + last[0]) * 0.5 * Math.PI) / 180;

  const toMeters = (pt: [number, number]): [number, number] => [
    pt[1] * 111320 * Math.cos(avgLatRad),
    pt[0] * 111320,
  ];
  const toLngLatFromMeters = (xy: [number, number]): [number, number] => [
    Number((xy[0] / (111320 * Math.cos(avgLatRad))).toFixed(6)),
    Number((xy[1] / 111320).toFixed(6)),
  ];

  const leftSide: [number, number][] = [];
  const rightSide: [number, number][] = [];

  for (let i = 0; i < pathLatLng.length; i++) {
    const curr = toMeters(pathLatLng[i]);
    const prev = toMeters(pathLatLng[Math.max(0, i - 1)]);
    const next = toMeters(pathLatLng[Math.min(pathLatLng.length - 1, i + 1)]);
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    leftSide.push(toLngLatFromMeters([curr[0] + nx * halfWidthMeters, curr[1] + ny * halfWidthMeters]));
    rightSide.push(toLngLatFromMeters([curr[0] - nx * halfWidthMeters, curr[1] - ny * halfWidthMeters]));
  }

  const ring = [...leftSide, ...rightSide.reverse(), leftSide[0]];
  return ring;
}

export function buildHotspotExtrusionGeoJson(
  metric: HotspotMetric,
  season: HotspotSeason,
  selectedStreetId?: string | null
): {
  corridors: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  pillars: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
} {
  const corridorFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const pillarFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];

  for (const street of HCMC_STREETS) {
    const stat = getHotspotMetricValue(street, metric, season);
    const normalized =
      metric === "frequency"
        ? Math.min(1, stat.value / 36)
        : metric === "depth"
          ? Math.min(1, stat.value / 65)
          : Math.min(1, stat.value / 100);

    const pillarHeight = Math.round(180 + normalized * 780);
    const corridorHeight = Math.round(35 + normalized * 130);
    const isSelected = selectedStreetId === street.id;
    const color = RISK_META[stat.riskLevel].hex;

    corridorFeatures.push({
      type: "Feature",
      id: `${street.id}-corridor`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        heightMeters: corridorHeight,
        color,
        isSelected,
      },
      geometry: {
        type: "Polygon",
        coordinates: [buildCorridorRibbonRingLngLat(street.path, isSelected ? 68 : 48)],
      },
    });

    pillarFeatures.push({
      type: "Feature",
      id: `${street.id}-pillar`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        heightMeters: isSelected ? pillarHeight + 80 : pillarHeight,
        color,
        isSelected,
        formattedValue: stat.formatted,
      },
      geometry: {
        type: "Polygon",
        coordinates: [buildOctagonRingLngLat(street.center, isSelected ? 185 : 145)],
      },
    });
  }

  return {
    corridors: {
      type: "FeatureCollection",
      features: corridorFeatures,
    },
    pillars: {
      type: "FeatureCollection",
      features: pillarFeatures,
    },
  };
}
