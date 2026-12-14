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
  homeCoords: [10.7336, 106.73107],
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
    hex: "#0b5e57",
    fillHex: "#e2f3f0",
    textClass: "text-[var(--risk-safe)]",
    bgClass: "bg-[var(--risk-safe-bg)]",
    borderClass: "border-[var(--risk-safe-border)]",
  },
  watch: {
    label: "Watch (10-19 cm)",
    hex: "#7c4200",
    fillHex: "#fcf0da",
    textClass: "text-[var(--risk-watch)]",
    bgClass: "bg-[var(--risk-watch-bg)]",
    borderClass: "border-[var(--risk-watch-border)]",
  },
  warning: {
    label: "Bike Risk (20-34 cm)",
    hex: "#a3300d",
    fillHex: "#fdece5",
    textClass: "text-[var(--risk-warning)]",
    bgClass: "bg-[var(--risk-warning-bg)]",
    borderClass: "border-[var(--risk-warning-border)]",
  },
  critical: {
    label: "Critical (35+ cm)",
    hex: "#a6132f",
    fillHex: "#fbe5e9",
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
    center: [10.7336, 106.73107],
    path: [
      [10.74525, 106.7293],
      [10.74515, 106.72932],
      [10.73771, 106.73046],
      [10.734, 106.73098],
      [10.73355, 106.73108],
      [10.7281, 106.73297],
      [10.72734, 106.73327],
      [10.72274, 106.73566],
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
    center: [10.75184, 106.71311],
    path: [
      [10.75179, 106.70501],
      [10.75186, 106.7164],
      [10.75189, 106.71725],
      [10.75197, 106.71758],
      [10.75212, 106.71791],
      [10.75298, 106.71935],
      [10.75329, 106.71972],
      [10.75413, 106.72038],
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
    center: [10.72081, 106.69866],
    path: [
      [10.72808, 106.69929],
      [10.72622, 106.69847],
      [10.72527, 106.69814],
      [10.72488, 106.69804],
      [10.72408, 106.69794],
      [10.72304, 106.69799],
      [10.7216, 106.69839],
      [10.71359, 106.70109],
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
    center: [10.80569, 106.73121],
    path: [
      [10.80072, 106.73262],
      [10.80109, 106.73273],
      [10.80161, 106.73271],
      [10.80199, 106.73265],
      [10.80332, 106.73231],
      [10.80393, 106.73178],
      [10.80458, 106.73155],
      [10.80573, 106.7312],
      [10.80589, 106.73118],
      [10.80615, 106.73121],
      [10.80819, 106.73068],
      [10.80937, 106.73027],
      [10.81026, 106.73013],
      [10.81029, 106.72952],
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
    center: [10.78951, 106.71677],
    path: [
      [10.78821, 106.70981],
      [10.78858, 106.70999],
      [10.78903, 106.71039],
      [10.78934, 106.71086],
      [10.78943, 106.71104],
      [10.78952, 106.71137],
      [10.78951, 106.71201],
      [10.78921, 106.71384],
      [10.78905, 106.71455],
      [10.78907, 106.71478],
      [10.78904, 106.71545],
      [10.78909, 106.71585],
      [10.78919, 106.71613],
      [10.78979, 106.71734],
      [10.79008, 106.71769],
      [10.79034, 106.71791],
      [10.79059, 106.71806],
      [10.79091, 106.71817],
      [10.79123, 106.71823],
      [10.79426, 106.71827],
      [10.795, 106.71832],
      [10.79549, 106.71849],
      [10.79578, 106.7187],
      [10.79617, 106.71908],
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
    center: [10.72847, 106.70685],
    path: [
      [10.72827, 106.69512],
      [10.72834, 106.69642],
      [10.72833, 106.70084],
      [10.72866, 106.71514],
      [10.72876, 106.71588],
      [10.72897, 106.7167],
      [10.72936, 106.71764],
      [10.72972, 106.71838],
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
    center: [10.76765, 106.69946],
    path: [
      [10.76585, 106.70063],
      [10.76609, 106.70051],
      [10.76708, 106.69975],
      [10.76725, 106.69977],
      [10.76938, 106.6981],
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
    center: [10.80159, 106.65117],
    path: [
      [10.80084, 106.6607],
      [10.80125, 106.65622],
      [10.8024, 106.64163],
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
    center: [10.75747, 106.69091],
    path: [
      [10.75298, 106.6863],
      [10.75332, 106.68648],
      [10.75371, 106.6868],
      [10.75582, 106.68896],
      [10.75682, 106.6901],
      [10.75778, 106.69129],
      [10.75861, 106.6924],
      [10.75976, 106.69431],
      [10.76048, 106.69539],
      [10.76127, 106.69612],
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
    center: [10.7955, 106.68816],
    path: [
      [10.79277, 106.68596],
      [10.79301, 106.68602],
      [10.79314, 106.68598],
      [10.79398, 106.68501],
      [10.79431, 106.6848],
      [10.79457, 106.68471],
      [10.79615, 106.68448],
      [10.79655, 106.68455],
      [10.79683, 106.6847],
      [10.7971, 106.68499],
      [10.79721, 106.68519],
      [10.79729, 106.68546],
      [10.79729, 106.68569],
      [10.79718, 106.68606],
      [10.79711, 106.68619],
      [10.79686, 106.68644],
      [10.79648, 106.68666],
      [10.7955, 106.6871],
      [10.79536, 106.6879],
      [10.79585, 106.68881],
      [10.79595, 106.68927],
      [10.796, 106.68976],
      [10.79598, 106.68986],
      [10.7961, 106.69073],
      [10.79609, 106.69095],
      [10.79599, 106.69135],
      [10.79586, 106.69167],
      [10.79528, 106.69243],
      [10.79511, 106.69282],
      [10.79517, 106.69346],
      [10.79536, 106.69412],
      [10.79537, 106.69445],
      [10.79528, 106.69472],
      [10.79503, 106.6949],
      [10.79491, 106.69492],
      [10.79476, 106.69493],
      [10.79431, 106.69486],
      [10.79396, 106.69492],
      [10.79386, 106.69501],
      [10.79378, 106.69523],
      [10.79381, 106.69584],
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

function buildRegularPolygonRingLngLat(
  centerLatLng: [number, number],
  radiusMeters: number,
  sides = 24
): [number, number][] {
  const [lat, lng] = centerLatLng;
  const latRad = (lat * Math.PI) / 180;
  const dLat = radiusMeters / 111320;
  const dLng = radiusMeters / (111320 * Math.cos(latRad));

  const ring: [number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i * Math.PI * 2) / sides;
    ring.push([
      Number((lng + Math.cos(angle) * dLng).toFixed(6)),
      Number((lat + Math.sin(angle) * dLat).toFixed(6)),
    ]);
  }
  ring.push(ring[0]);
  return ring;
}

const PILLAR_TIER_PALETTE: Record<
  RiskLevel,
  { base: string; lower: string; upper: string; crown: string }
> = {
  safe: {
    base: "#1e3a4c",
    lower: "#094c46",
    upper: "#0b5e57",
    crown: "#2f8c83",
  },
  watch: {
    base: "#3d2d1d",
    lower: "#663600",
    upper: "#7c4200",
    crown: "#c47c24",
  },
  warning: {
    base: "#47241a",
    lower: "#84260a",
    upper: "#a3300d",
    crown: "#d9623b",
  },
  critical: {
    base: "#451624",
    lower: "#820e24",
    upper: "#a6132f",
    crown: "#dc4764",
  },
};

function buildCorridorRibbonRingLngLat(
  pathLatLng: [number, number][],
  halfWidthMeters: number
): [number, number][] {
  if (pathLatLng.length < 2) {
    return [];
  }

  const avgLat =
    pathLatLng.reduce((sum, pt) => sum + pt[0], 0) / pathLatLng.length;
  const avgLatRad = (avgLat * Math.PI) / 180;
  const metersPerDegLng = 111320 * Math.cos(avgLatRad);

  const toMeters = (pt: [number, number]): [number, number] => [
    pt[1] * metersPerDegLng,
    pt[0] * 111320,
  ];
  const toLngLatFromMeters = (xy: [number, number]): [number, number] => [
    Number((xy[0] / metersPerDegLng).toFixed(6)),
    Number((xy[1] / 111320).toFixed(6)),
  ];

  // Filter out consecutive near-duplicate vertices (< 0.5 m) to keep joins well-conditioned
  const pts: [number, number][] = [toMeters(pathLatLng[0])];
  for (let i = 1; i < pathLatLng.length; i++) {
    const curr = toMeters(pathLatLng[i]);
    const prev = pts[pts.length - 1];
    if (Math.hypot(curr[0] - prev[0], curr[1] - prev[1]) >= 0.5) {
      pts.push(curr);
    }
  }
  if (pts.length < 2) {
    return [];
  }

  const tangents: [number, number][] = [];
  const normals: [number, number][] = [];
  const segLens: number[] = [];

  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    tangents.push([tx, ty]);
    normals.push([-ty, tx]);
    segLens.push(len);
  }

  const miterLimit = 1.6;
  const leftSide: [number, number][] = [];
  const rightSide: [number, number][] = [];

  // Start cap
  leftSide.push(
    toLngLatFromMeters([
      pts[0][0] + normals[0][0] * halfWidthMeters,
      pts[0][1] + normals[0][1] * halfWidthMeters,
    ])
  );
  rightSide.push(
    toLngLatFromMeters([
      pts[0][0] - normals[0][0] * halfWidthMeters,
      pts[0][1] - normals[0][1] * halfWidthMeters,
    ])
  );

  // Interior joins with constant-width miters and bevels on sharp bends
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const t1 = tangents[i - 1];
    const t2 = tangents[i];
    const n1 = normals[i - 1];
    const n2 = normals[i];
    const cross = t1[0] * t2[1] - t1[1] * t2[0];

    const mxRaw = n1[0] + n2[0];
    const myRaw = n1[1] + n2[1];
    const mLen = Math.hypot(mxRaw, myRaw);

    if (mLen < 1e-6) {
      leftSide.push(
        toLngLatFromMeters([
          p[0] + n1[0] * halfWidthMeters,
          p[1] + n1[1] * halfWidthMeters,
        ]),
        toLngLatFromMeters([
          p[0] + n2[0] * halfWidthMeters,
          p[1] + n2[1] * halfWidthMeters,
        ])
      );
      rightSide.push(
        toLngLatFromMeters([
          p[0] - n1[0] * halfWidthMeters,
          p[1] - n1[1] * halfWidthMeters,
        ]),
        toLngLatFromMeters([
          p[0] - n2[0] * halfWidthMeters,
          p[1] - n2[1] * halfWidthMeters,
        ])
      );
      continue;
    }

    const mx = mxRaw / mLen;
    const my = myRaw / mLen;
    const denom = Math.max(0.01, mx * n1[0] + my * n1[1]);
    const miterScale = 1 / denom;
    const clampedMiterDist = halfWidthMeters * Math.min(miterScale, miterLimit);
    const maxInnerDist = Math.min(segLens[i - 1], segLens[i]) * 0.9;
    const innerDist = Math.min(clampedMiterDist, maxInnerDist);

    if (cross >= 0) {
      // Left turn: left side is inner, right side is outer
      leftSide.push(
        toLngLatFromMeters([p[0] + mx * innerDist, p[1] + my * innerDist])
      );
      if (miterScale <= miterLimit) {
        rightSide.push(
          toLngLatFromMeters([
            p[0] - mx * halfWidthMeters * miterScale,
            p[1] - my * halfWidthMeters * miterScale,
          ])
        );
      } else {
        rightSide.push(
          toLngLatFromMeters([
            p[0] - n1[0] * halfWidthMeters,
            p[1] - n1[1] * halfWidthMeters,
          ]),
          toLngLatFromMeters([
            p[0] - n2[0] * halfWidthMeters,
            p[1] - n2[1] * halfWidthMeters,
          ])
        );
      }
    } else {
      // Right turn: left side is outer, right side is inner
      if (miterScale <= miterLimit) {
        leftSide.push(
          toLngLatFromMeters([
            p[0] + mx * halfWidthMeters * miterScale,
            p[1] + my * halfWidthMeters * miterScale,
          ])
        );
      } else {
        leftSide.push(
          toLngLatFromMeters([
            p[0] + n1[0] * halfWidthMeters,
            p[1] + n1[1] * halfWidthMeters,
          ]),
          toLngLatFromMeters([
            p[0] + n2[0] * halfWidthMeters,
            p[1] + n2[1] * halfWidthMeters,
          ])
        );
      }
      rightSide.push(
        toLngLatFromMeters([p[0] - mx * innerDist, p[1] - my * innerDist])
      );
    }
  }

  // End cap
  const lastIdx = pts.length - 1;
  const lastNormal = normals[normals.length - 1];
  leftSide.push(
    toLngLatFromMeters([
      pts[lastIdx][0] + lastNormal[0] * halfWidthMeters,
      pts[lastIdx][1] + lastNormal[1] * halfWidthMeters,
    ])
  );
  rightSide.push(
    toLngLatFromMeters([
      pts[lastIdx][0] - lastNormal[0] * halfWidthMeters,
      pts[lastIdx][1] - lastNormal[1] * halfWidthMeters,
    ])
  );

  return [...leftSide, ...rightSide.reverse(), leftSide[0]];
}

export function buildHotspotExtrusionGeoJson(
  metric: HotspotMetric,
  season: HotspotSeason,
  selectedStreetId?: string | null
): {
  basins: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  selectionRings: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  corridors: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  pillars: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
} {
  const basinFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const selectionRingFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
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

    const isSelected = selectedStreetId === street.id;
    const palette = PILLAR_TIER_PALETTE[stat.riskLevel];
    const color = RISK_META[stat.riskLevel].hex;

    const totalHeight = Math.round(
      170 + normalized * 760 + (isSelected ? 75 : 0)
    );
    const corridorHeight = Math.round(
      18 + normalized * 58 + (isSelected ? 14 : 0)
    );
    const plinthHeight = isSelected ? 46 : 34;
    const crownThickness = 20;
    const hasDatumCollar = totalHeight >= 250;
    const datumCollarBase = Math.round(plinthHeight + (totalHeight - plinthHeight) * 0.44);
    const datumCollarTop = datumCollarBase + 18;
    const upperBottom = hasDatumCollar ? datumCollarTop : plinthHeight;
    const upperTop = Math.max(upperBottom + 24, totalHeight - crownThickness);

    // 1. Ground-plane flood catchment apron for crisp spatial anchoring
    basinFeatures.push({
      type: "Feature",
      id: `${street.id}-basin-corridor`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        color,
        isSelected,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          buildCorridorRibbonRingLngLat(street.path, isSelected ? 56 : 42),
        ],
      },
    });

    basinFeatures.push({
      type: "Feature",
      id: `${street.id}-basin-node`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        color,
        isSelected,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          buildRegularPolygonRingLngLat(
            street.center,
            isSelected ? 204 : 164,
            24
          ),
        ],
      },
    });

    // 2. Selection target ring on ground plane around active street
    if (isSelected) {
      selectionRingFeatures.push({
        type: "Feature",
        id: `${street.id}-selection-ring`,
        properties: {
          id: street.id,
          name: street.name,
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            buildRegularPolygonRingLngLat(street.center, 224, 32),
          ],
        },
      });
    }

    // 3. Stepped 3D street corridor volume
    corridorFeatures.push({
      type: "Feature",
      id: `${street.id}-corridor`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        baseMeters: 0,
        heightMeters: corridorHeight,
        color,
        isSelected,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          buildCorridorRibbonRingLngLat(street.path, isSelected ? 28 : 20),
        ],
      },
    });

    // 4. Sculpted multi-tier 24-sided architectural flood-gauge tower
    const plinthRadius = isSelected ? 168 : 136;
    const shaftRadius = isSelected ? 120 : 96;
    const collarRadius = isSelected ? 132 : 106;
    const crownRadius = isSelected ? 100 : 80;

    // Tier A: Stepped base plinth
    pillarFeatures.push({
      type: "Feature",
      id: `${street.id}-plinth`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        baseMeters: 0,
        heightMeters: plinthHeight,
        color: isSelected ? "#102a43" : palette.base,
        isSelected,
        formattedValue: stat.formatted,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          buildRegularPolygonRingLngLat(street.center, plinthRadius, 24),
        ],
      },
    });

    // Tier B: Lower shaft below datum collar
    if (hasDatumCollar) {
      pillarFeatures.push({
        type: "Feature",
        id: `${street.id}-lower-shaft`,
        properties: {
          id: street.id,
          name: street.name,
          district: street.district,
          baseMeters: plinthHeight,
          heightMeters: datumCollarBase,
          color: palette.lower,
          isSelected,
          formattedValue: stat.formatted,
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            buildRegularPolygonRingLngLat(street.center, shaftRadius, 24),
          ],
        },
      });

      // Tier C: Crisp ivory threshold datum collar ring
      pillarFeatures.push({
        type: "Feature",
        id: `${street.id}-datum-collar`,
        properties: {
          id: street.id,
          name: street.name,
          district: street.district,
          baseMeters: datumCollarBase,
          heightMeters: datumCollarTop,
          color: isSelected ? "#fcfaf5" : "#ebe5d8",
          isSelected,
          formattedValue: stat.formatted,
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            buildRegularPolygonRingLngLat(street.center, collarRadius, 24),
          ],
        },
      });
    }

    // Tier D: Upper peak shaft
    pillarFeatures.push({
      type: "Feature",
      id: `${street.id}-upper-shaft`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        baseMeters: upperBottom,
        heightMeters: upperTop,
        color: palette.upper,
        isSelected,
        formattedValue: stat.formatted,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          buildRegularPolygonRingLngLat(street.center, shaftRadius, 24),
        ],
      },
    });

    // Tier E: Sunlit bevel crown cap
    pillarFeatures.push({
      type: "Feature",
      id: `${street.id}-crown`,
      properties: {
        id: street.id,
        name: street.name,
        district: street.district,
        baseMeters: upperTop,
        heightMeters: totalHeight,
        color: palette.crown,
        isSelected,
        formattedValue: stat.formatted,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          buildRegularPolygonRingLngLat(street.center, crownRadius, 24),
        ],
      },
    });
  }

  return {
    basins: {
      type: "FeatureCollection",
      features: basinFeatures,
    },
    selectionRings: {
      type: "FeatureCollection",
      features: selectionRingFeatures,
    },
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
