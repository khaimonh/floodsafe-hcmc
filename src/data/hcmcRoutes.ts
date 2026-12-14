export type TravelMode = "motorbike" | "car" | "shuttle";
export type FloodCondition = "dry" | "active" | "peak";
export type RouteOptionId = "safe" | "direct" | "shuttle";

export interface SafeParkingLot {
  id: string;
  name: string;
  district: string;
  coords: [number, number];
  elevationAboveStreetM: number;
  availableSlots: number;
  totalSlots: number;
  rateVnd: string;
  covered: boolean;
  nearCorridor: string;
}

export interface RouteVariantMetrics {
  etaMin: number;
  distanceKm: number;
  maxDepthCm: number;
  passableForMode: boolean;
  summaryNote: string;
}

export interface CommuteRouteOption {
  id: RouteOptionId;
  title: string;
  subtitle: string;
  coordinates: [number, number][];
  shuttleLegCoordinates?: [number, number][];
  parkingLotId?: string;
  avoidedStreetIds: string[];
  crossedFloodStreetIds: string[];
  metricsByCondition: Record<FloodCondition, RouteVariantMetrics>;
  repairRiskTag: string;
  advisories: string[];
}

export interface CommutePreset {
  id: string;
  label: string;
  originLabel: string;
  originCoords: [number, number];
  destinationLabel: string;
  destinationCoords: [number, number];
  corridorSummary: string;
  options: Record<RouteOptionId, CommuteRouteOption>;
  secondaryDetour: {
    title: string;
    subtitle: string;
    coordinates: [number, number][];
    reportedPoint: [number, number];
    reportedStreetName: string;
    addedMinutes: number;
    maxDepthCmByCondition: Record<FloodCondition, number>;
    advisories: string[];
  };
}

export const SAFE_PARKING_LOTS: SafeParkingLot[] = [
  {
    id: "lotte-d7",
    name: "Lotte Mart D7 Elevated Deck",
    district: "District 7",
    coords: [10.7408, 106.7021],
    elevationAboveStreetM: 2.4,
    availableSlots: 42,
    totalSlots: 120,
    rateVnd: "10,000 VND / day",
    covered: true,
    nearCorridor: "Nguyen Huu Tho / Kenh Te approach",
  },
  {
    id: "crescent-d7",
    name: "Crescent Mall Upper Bike Deck",
    district: "District 7",
    coords: [10.7292, 106.7185],
    elevationAboveStreetM: 2.1,
    availableSlots: 64,
    totalSlots: 160,
    rateVnd: "15,000 VND / day",
    covered: true,
    nearCorridor: "Phu My Hung / Nguyen Van Linh",
  },
  {
    id: "landmark-podium",
    name: "Vinhomes Central Elevated Podium",
    district: "Binh Thanh",
    coords: [10.7949, 106.7219],
    elevationAboveStreetM: 2.8,
    availableSlots: 29,
    totalSlots: 110,
    rateVnd: "20,000 VND / day",
    covered: true,
    nearCorridor: "Landmark 81 / Nguyen Huu Canh",
  },
  {
    id: "vincom-d1",
    name: "Vincom Dong Khoi Upper Ramp",
    district: "District 1",
    coords: [10.7781, 106.7019],
    elevationAboveStreetM: 1.9,
    availableSlots: 18,
    totalSlots: 90,
    rateVnd: "20,000 VND / day",
    covered: true,
    nearCorridor: "Le Thanh Ton / Nguyen Hue",
  },
  {
    id: "nowzone-d5",
    name: "Nowzone Plaza High Deck",
    district: "District 5",
    coords: [10.7634, 106.6828],
    elevationAboveStreetM: 2.2,
    availableSlots: 51,
    totalSlots: 140,
    rateVnd: "10,000 VND / day",
    covered: true,
    nearCorridor: "Nguyen Van Cu Bridge Corridor",
  },
  {
    id: "etowne-tb",
    name: "Etown Cong Hoa Elevated Garage",
    district: "Tan Binh",
    coords: [10.8025, 106.6416],
    elevationAboveStreetM: 2.5,
    availableSlots: 73,
    totalSlots: 180,
    rateVnd: "12,000 VND / day",
    covered: true,
    nearCorridor: "Tan Binh Campus Corridor",
  },
];

export const COMMUTE_PRESETS: CommutePreset[] = [
  {
    id: "d7-to-campus",
    label: "D7 Home -> University Campus (Tan Binh)",
    originLabel: "D7 Apartment (Huynh Tan Phat)",
    originCoords: [10.7345, 106.7332],
    destinationLabel: "University Campus (Tan Binh)",
    destinationCoords: [10.8012, 106.6545],
    corridorSummary: "7.8 km daily motorbike commute outside Metro Line 1 coverage",
    options: {
      safe: {
        id: "safe",
        title: "AI Flood-Safe Route",
        subtitle: "Via Nguyen Thi Thap -> Kenh Te Bridge -> Nguyen Van Cu -> Ly Thuong Kiet",
        coordinates: [
          [10.7345, 106.7332],
          [10.7392, 106.7265],
          [10.7408, 106.7142],
          [10.7418, 106.7018],
          [10.7525, 106.6952],
          [10.7634, 106.6828],
          [10.7745, 106.6695],
          [10.7885, 106.6598],
          [10.8012, 106.6545],
        ],
        avoidedStreetIds: ["tran-xuan-soan", "nguyen-bieu-vo-van-kiet", "truong-chinh-cong-hoa"],
        crossedFloodStreetIds: [],
        metricsByCondition: {
          dry: {
            etaMin: 29,
            distanceKm: 8.4,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Dry baseline along higher inner-district arterial lanes.",
          },
          active: {
            etaMin: 39,
            distanceKm: 8.6,
            maxDepthCm: 7,
            passableForMode: true,
            summaryNote: "Bypasses Tran Xuan Soan & Nguyen Bieu pockets; stays well under 20 cm exhaust limit.",
          },
          peak: {
            etaMin: 46,
            distanceKm: 8.9,
            maxDepthCm: 11,
            passableForMode: true,
            summaryNote: "Keeps motorbike exhaust dry while lower riverfront lanes exceed 40 cm.",
          },
        },
        repairRiskTag: "1-3M VND engine repair risk avoided",
        advisories: [
          "Turn inland early at Nguyen Thi Thap before Huynh Tan Phat tide pocket deepens.",
          "Cross Kenh Te Bridge on elevated center lane; avoid Tran Xuan Soan canal frontage.",
          "Continue via Nguyen Van Cu and Ly Thuong Kiet to bypass Cong Hoa surface runoff.",
        ],
      },
      direct: {
        id: "direct",
        title: "Standard Direct Route",
        subtitle: "Via Huynh Tan Phat -> Tran Xuan Soan -> Vo Van Kiet -> Truong Chinh",
        coordinates: [
          [10.7345, 106.7332],
          [10.7448, 106.7245],
          [10.7522, 106.7118],
          [10.7565, 106.6895],
          [10.7732, 106.6785],
          [10.7932, 106.6635],
          [10.8012, 106.6545],
        ],
        avoidedStreetIds: [],
        crossedFloodStreetIds: ["huynh-tan-phat", "tran-xuan-soan", "nguyen-bieu-vo-van-kiet", "truong-chinh-cong-hoa"],
        metricsByCondition: {
          dry: {
            etaMin: 28,
            distanceKm: 7.8,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Fastest path in dry weather.",
          },
          active: {
            etaMin: 118,
            distanceKm: 7.8,
            maxDepthCm: 41,
            passableForMode: false,
            summaryNote: "Crosses 41 cm water on Tran Xuan Soan; buses occupy bike lanes causing 2+ hr delay.",
          },
          peak: {
            etaMin: 145,
            distanceKm: 7.8,
            maxDepthCm: 52,
            passableForMode: false,
            summaryNote: "Impassable for motorbikes and sedans; severe risk of engine hydro-lock.",
          },
        },
        repairRiskTag: "High engine stall & 1-3M VND repair risk",
        advisories: [
          "Warning: Tran Xuan Soan sensor reports 36-41 cm standing water.",
          "Grab Bikes unavailable or 3x surge pricing along this corridor.",
          "Buses pushing into motorbike lanes reduce single-lane flow to walking speed.",
        ],
      },
      shuttle: {
        id: "shuttle",
        title: "Elevated Park + Emergency Shuttle",
        subtitle: "1.9 km bike to Lotte D7 High Deck -> High-Clearance Shuttle to Tan Binh",
        coordinates: [
          [10.7345, 106.7332],
          [10.7385, 106.7190],
          [10.7408, 106.7021],
        ],
        shuttleLegCoordinates: [
          [10.7408, 106.7021],
          [10.7542, 106.6932],
          [10.7688, 106.6812],
          [10.7845, 106.6675],
          [10.8012, 106.6545],
        ],
        parkingLotId: "lotte-d7",
        avoidedStreetIds: ["tran-xuan-soan", "nguyen-bieu-vo-van-kiet"],
        crossedFloodStreetIds: [],
        metricsByCondition: {
          dry: {
            etaMin: 36,
            distanceKm: 8.7,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Park dry at Lotte D7 (+2.4 m deck) and board high-clearance shuttle.",
          },
          active: {
            etaMin: 43,
            distanceKm: 8.7,
            maxDepthCm: 5,
            passableForMode: true,
            summaryNote: "Short 7-min dry bike hop + flood-capable shuttle bridging Metro Line 1 gaps.",
          },
          peak: {
            etaMin: 48,
            distanceKm: 8.7,
            maxDepthCm: 8,
            passableForMode: true,
            summaryNote: "Guaranteed safe elevated bike storage (+2.4 m); shuttle clears 45 cm water.",
          },
        },
        repairRiskTag: "Motorbike parked dry (+2.4 m elevation)",
        advisories: [
          "Ride 1.9 km inland to Lotte Mart D7 Elevated Deck (42 free spots).",
          "Board Route S2 Emergency Shuttle departing every 12 minutes.",
          "Covers District 7 to Tan Binh corridor where Metro Line 1 has no stations.",
        ],
      },
    },
    secondaryDetour: {
      title: "Live Reroute: Elevated Inner Detour",
      subtitle: "Auto-bypass around user-reported blockage via Khanh Hoi & District 5 ridge",
      coordinates: [
        [10.7345, 106.7332],
        [10.7392, 106.7265],
        [10.7408, 106.7142],
        [10.7418, 106.7018],
        [10.7568, 106.6992],
        [10.7634, 106.6828],
        [10.7795, 106.6725],
        [10.7938, 106.6632],
        [10.8012, 106.6545],
      ],
      reportedPoint: [10.7525, 106.6952],
      reportedStreetName: "Nguyen Van Cu Approach Ramp",
      addedMinutes: 6,
      maxDepthCmByCondition: {
        dry: 0,
        active: 8,
        peak: 12,
      },
      advisories: [
        "Live detour active: avoiding reported 28 cm ponding at Nguyen Van Cu ramp.",
        "Shifted 450 m east via elevated bridge connector (+6 min).",
        "All remaining segments report < 12 cm water depth.",
      ],
    },
  },
  {
    id: "d1-to-landmark",
    label: "District 1 (Ben Thanh) -> Landmark 81",
    originLabel: "Ben Thanh Central (District 1)",
    originCoords: [10.7721, 106.6983],
    destinationLabel: "Landmark 81 (Binh Thanh)",
    destinationCoords: [10.7950, 106.7218],
    corridorSummary: "4.5 km CBD to Binh Thanh corridor crossing flood-prone Nguyen Huu Canh",
    options: {
      safe: {
        id: "safe",
        title: "AI Flood-Safe Route",
        subtitle: "Via Hai Ba Trung -> Dien Bien Phu Overpass -> Vinhomes Side Entry",
        coordinates: [
          [10.7721, 106.6983],
          [10.7795, 106.6992],
          [10.7888, 106.6975],
          [10.7962, 106.7068],
          [10.7995, 106.7165],
          [10.7950, 106.7218],
        ],
        avoidedStreetIds: ["calmette-nguyen-thai-binh", "nguyen-huu-canh"],
        crossedFloodStreetIds: [],
        metricsByCondition: {
          dry: {
            etaMin: 17,
            distanceKm: 4.9,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Smooth upland corridor via Dien Bien Phu overpass.",
          },
          active: {
            etaMin: 24,
            distanceKm: 5.1,
            maxDepthCm: 6,
            passableForMode: true,
            summaryNote: "Stays above Nguyen Huu Canh overpass basin; avoids Landmark 81 lower pocket.",
          },
          peak: {
            etaMin: 29,
            distanceKm: 5.2,
            maxDepthCm: 9,
            passableForMode: true,
            summaryNote: "Passable for all bikes while Nguyen Huu Canh hits 46 cm.",
          },
        },
        repairRiskTag: "1-3M VND engine repair risk avoided",
        advisories: [
          "Take Hai Ba Trung north rather than Ton Duc Thang riverfront.",
          "Stay on Dien Bien Phu overpass ramp before entering Binh Thanh upper lane.",
        ],
      },
      direct: {
        id: "direct",
        title: "Standard Direct Route",
        subtitle: "Via Ton Duc Thang -> Nguyen Huu Canh Overpass Pocket",
        coordinates: [
          [10.7721, 106.6983],
          [10.7755, 106.7062],
          [10.7865, 106.7102],
          [10.7928, 106.7188],
          [10.7950, 106.7218],
        ],
        avoidedStreetIds: [],
        crossedFloodStreetIds: ["nguyen-huu-canh"],
        metricsByCondition: {
          dry: {
            etaMin: 16,
            distanceKm: 4.5,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Direct waterfront route in dry weather.",
          },
          active: {
            etaMin: 84,
            distanceKm: 4.5,
            maxDepthCm: 38,
            passableForMode: false,
            summaryNote: "Nguyen Huu Canh underpass pocket stalls motorbikes at 38 cm.",
          },
          peak: {
            etaMin: 112,
            distanceKm: 4.5,
            maxDepthCm: 46,
            passableForMode: false,
            summaryNote: "Submerged lower roadway near Landmark 81 approach.",
          },
        },
        repairRiskTag: "High Landmark 81 basin stall risk",
        advisories: [
          "Sensor IOT-BT-01 reports rapid runoff pooling near Landmark 81.",
          "Buses and cars push large wakes across motorbike lanes.",
        ],
      },
      shuttle: {
        id: "shuttle",
        title: "Elevated Park + Emergency Shuttle",
        subtitle: "Park at Vincom D1 Upper Ramp -> Direct Flood Shuttle to Landmark Podium",
        coordinates: [
          [10.7721, 106.6983],
          [10.7781, 106.7019],
        ],
        shuttleLegCoordinates: [
          [10.7781, 106.7019],
          [10.7892, 106.7012],
          [10.7985, 106.7145],
          [10.7949, 106.7219],
        ],
        parkingLotId: "vincom-d1",
        avoidedStreetIds: ["nguyen-huu-canh"],
        crossedFloodStreetIds: [],
        metricsByCondition: {
          dry: {
            etaMin: 22,
            distanceKm: 4.8,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Store bike at Vincom D1 (+1.9 m) and ride shuttle.",
          },
          active: {
            etaMin: 26,
            distanceKm: 4.8,
            maxDepthCm: 4,
            passableForMode: true,
            summaryNote: "Zero flood exposure for your motorbike.",
          },
          peak: {
            etaMin: 30,
            distanceKm: 4.8,
            maxDepthCm: 6,
            passableForMode: true,
            summaryNote: "High-clearance shuttle bypasses storm basin delays.",
          },
        },
        repairRiskTag: "Motorbike parked dry (+1.9 m elevation)",
        advisories: [
          "Leave motorbike at Vincom Dong Khoi Upper Ramp (18 spots open).",
          "Shuttle drops directly at Vinhomes elevated podium.",
        ],
      },
    },
    secondaryDetour: {
      title: "Live Reroute: Phan Xich Long Upper Loop",
      subtitle: "Auto-rerouted around reported storm drainage blockage near Dien Bien Phu",
      coordinates: [
        [10.7721, 106.6983],
        [10.7815, 106.6945],
        [10.7928, 106.6922],
        [10.8004, 106.7095],
        [10.7950, 106.7218],
      ],
      reportedPoint: [10.7962, 106.7068],
      reportedStreetName: "Dien Bien Phu / Hang Xanh Approach",
      addedMinutes: 5,
      maxDepthCmByCondition: {
        dry: 0,
        active: 7,
        peak: 11,
      },
      advisories: [
        "Live detour active: avoiding reported Hang Xanh culvert overflow.",
        "Routed north via Phu Nhuan high ground (+5 min).",
      ],
    },
  },
  {
    id: "d7-to-d1",
    label: "District 7 (Tran Xuan Soan) -> District 1 Core",
    originLabel: "Tran Xuan Soan (District 7)",
    originCoords: [10.7522, 106.7118],
    destinationLabel: "Nguyen Hue Walk (District 1)",
    destinationCoords: [10.7745, 106.7035],
    corridorSummary: "6.2 km cross-canal commute dodging severe District 7 tidal spillover",
    options: {
      safe: {
        id: "safe",
        title: "AI Flood-Safe Route",
        subtitle: "Via Nguyen Thi Thap Ridge -> Tan Thuan High Span -> Khanh Hoi",
        coordinates: [
          [10.7522, 106.7118],
          [10.7445, 106.7145],
          [10.7465, 106.7265],
          [10.7568, 106.7195],
          [10.7662, 106.7092],
          [10.7745, 106.7035],
        ],
        avoidedStreetIds: ["tran-xuan-soan", "calmette-nguyen-thai-binh"],
        crossedFloodStreetIds: [],
        metricsByCondition: {
          dry: {
            etaMin: 21,
            distanceKm: 6.4,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Fast high-bridge crossing into District 1.",
          },
          active: {
            etaMin: 28,
            distanceKm: 6.5,
            maxDepthCm: 7,
            passableForMode: true,
            summaryNote: "Avoids Tran Xuan Soan canal overflow and Calmette CBD pocket.",
          },
          peak: {
            etaMin: 34,
            distanceKm: 6.6,
            maxDepthCm: 10,
            passableForMode: true,
            summaryNote: "Maintains safe 10 cm clearance through Khanh Hoi high spine.",
          },
        },
        repairRiskTag: "1-3M VND engine repair risk avoided",
        advisories: [
          "Exit Tran Xuan Soan immediately south to Nguyen Thi Thap ridge.",
          "Cross via elevated Tan Thuan bridge span into District 4 spine.",
        ],
      },
      direct: {
        id: "direct",
        title: "Standard Direct Route",
        subtitle: "Via Tran Xuan Soan Canal -> Ong Lanh Bridge -> Calmette D1",
        coordinates: [
          [10.7522, 106.7118],
          [10.7528, 106.7035],
          [10.7615, 106.6978],
          [10.7685, 106.6982],
          [10.7745, 106.7035],
        ],
        avoidedStreetIds: [],
        crossedFloodStreetIds: ["tran-xuan-soan", "calmette-nguyen-thai-binh"],
        metricsByCondition: {
          dry: {
            etaMin: 20,
            distanceKm: 5.8,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Shortest path during low tide.",
          },
          active: {
            etaMin: 92,
            distanceKm: 5.8,
            maxDepthCm: 39,
            passableForMode: false,
            summaryNote: "Canal tide + Calmette pocket create two consecutive stall zones.",
          },
          peak: {
            etaMin: 122,
            distanceKm: 5.8,
            maxDepthCm: 50,
            passableForMode: false,
            summaryNote: "Deep tidal inundation along entire Tran Xuan Soan strip.",
          },
        },
        repairRiskTag: "High tide stall & mud debris risk",
        advisories: [
          "Canal water overtops unraised curbs along Tran Xuan Soan.",
          "Calmette intersection stalls low-clearance bikes.",
        ],
      },
      shuttle: {
        id: "shuttle",
        title: "Elevated Park + Emergency Shuttle",
        subtitle: "Park at Crescent / Lotte D7 -> High-Clearance Shuttle to Ben Thanh",
        coordinates: [
          [10.7522, 106.7118],
          [10.7408, 106.7021],
        ],
        shuttleLegCoordinates: [
          [10.7408, 106.7021],
          [10.7568, 106.7012],
          [10.7705, 106.7028],
          [10.7745, 106.7035],
        ],
        parkingLotId: "lotte-d7",
        avoidedStreetIds: ["tran-xuan-soan", "calmette-nguyen-thai-binh"],
        crossedFloodStreetIds: [],
        metricsByCondition: {
          dry: {
            etaMin: 25,
            distanceKm: 6.5,
            maxDepthCm: 0,
            passableForMode: true,
            summaryNote: "Convenient bike drop + express civic shuttle.",
          },
          active: {
            etaMin: 31,
            distanceKm: 6.5,
            maxDepthCm: 5,
            passableForMode: true,
            summaryNote: "Keeps bike dry above peak tide while shuttle bridges flooded CBD.",
          },
          peak: {
            etaMin: 35,
            distanceKm: 6.5,
            maxDepthCm: 7,
            passableForMode: true,
            summaryNote: "Reliable arrival even during extreme peak tide.",
          },
        },
        repairRiskTag: "Motorbike parked dry (+2.4 m elevation)",
        advisories: [
          "Park inland at Lotte Mart D7 Elevated Deck before tide crests.",
          "High-clearance shuttle runs directly to District 1 core.",
        ],
      },
    },
    secondaryDetour: {
      title: "Live Reroute: Nguyen Tat Thanh High Viaduct",
      subtitle: "Auto-bypass around reported Khanh Hoi intersection flooding",
      coordinates: [
        [10.7522, 106.7118],
        [10.7465, 106.7265],
        [10.7618, 106.7148],
        [10.7708, 106.7082],
        [10.7745, 106.7035],
      ],
      reportedPoint: [10.7662, 106.7092],
      reportedStreetName: "Khanh Hoi / District 4 Spine",
      addedMinutes: 5,
      maxDepthCmByCondition: {
        dry: 0,
        active: 8,
        peak: 11,
      },
      advisories: [
        "Live detour active: shifted east along elevated Khanh Hoi Bridge ramp (+5 min).",
        "Avoids reported blockage and stays clear of Calmette drain.",
      ],
    },
  },
];
