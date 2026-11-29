// HK Retro Racer (v13) — 12 Circuits Across 3 Tiers with Progressive Difficulty & Cantopop Pairing
window.HK_TRACKS = [
  // ================= TIER 1 (Tracks 1-4) =================
  {
    id: 'iec',
    tier: 1,
    name: 'Island Eastern Corridor',
    stars: 1,
    starText: '★',
    songTitle: '紅日 • Hacken Lee',
    subtitle: 'Elevated harbour highway • Kowloon/ICC skyline, Lion Rock & Monster Building',
    roadHalfWidth: 9.0,
    aiPace: 0.92,
    checkpointTime: 36,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'NORTH POINT VIADUCT' },
      { t: 0.25, name: 'QUARRY BAY • MONSTER BLDG' },
      { t: 0.52, name: 'TAI KOO SHING' },
      { t: 0.76, name: 'VICTORIA HARBOUR VIEW' }
    ],
    controlPoints: [
      [0, 0], [160, 0], [320, 40], [450, 140], [500, 290],
      [440, 440], [300, 520], [120, 510], [-40, 430], [-110, 290],
      [-100, 140], [-55, 45]
    ]
  },
  {
    id: 'tko',
    tier: 1,
    name: 'TKO Cross Bay Link',
    stars: 2,
    starText: '★★',
    songTitle: '半斤八兩 • Sam Hui',
    subtitle: 'Sweeping Junk Bay sea-crossing curves • Harbour towers & coastal bridge',
    roadHalfWidth: 8.6,
    aiPace: 0.94,
    checkpointTime: 35,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'TSEUNG KWAN O SOUTH' },
      { t: 0.28, name: 'CROSS BAY BRIDGE' },
      { t: 0.58, name: 'LOHAS COASTAL CURVE' },
      { t: 0.82, name: 'JUNK BAY PROMENADE' }
    ],
    controlPoints: [
      [0, 0], [190, -10], [370, 55], [470, 195], [430, 370],
      [270, 480], [70, 470], [-95, 365], [-140, 185], [-75, 50]
    ]
  },
  {
    id: 'tst',
    tier: 1,
    name: 'TST · Jordan · West Kowloon',
    stars: 3,
    starText: '★★★',
    songTitle: '愛情陷阱 • Alan Tam',
    subtitle: 'Neon city avenues • Kowloon towers, Lion Rock & West Kowloon corridor',
    roadHalfWidth: 8.3,
    aiPace: 0.96,
    checkpointTime: 34,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'TSIM SHA TSUI EAST' },
      { t: 0.24, name: 'NATHAN ROAD NEON' },
      { t: 0.50, name: 'JORDAN INTERSECTION' },
      { t: 0.76, name: 'WEST KOWLOON HARBOUR' }
    ],
    controlPoints: [
      [0, 0], [175, 0], [235, 130], [390, 195], [430, 355],
      [285, 475], [115, 445], [55, 305], [-95, 240], [-115, 95]
    ]
  },
  {
    id: 'cwb',
    tier: 1,
    name: 'Central · Wan Chai · Causeway Bay',
    stars: 4,
    starText: '★★★★',
    songTitle: 'Monica • Leslie Cheung',
    subtitle: 'Technical 90° city corners • Ding Ding Trams, IFC/Bank of China & Monster Building',
    roadHalfWidth: 8.0,
    aiPace: 0.98,
    checkpointTime: 33,
    hasTrams: true,
    districts: [
      { t: 0.0, name: 'CAUSEWAY BAY SOGO' },
      { t: 0.25, name: 'WAN CHAI TRAMWAY' },
      { t: 0.52, name: 'ADMIRALTY FLYOVER' },
      { t: 0.78, name: 'CENTRAL FINANCIAL CORE' }
    ],
    controlPoints: [
      [0, 0], [180, 0], [180, 155], [350, 155], [350, 335],
      [175, 335], [175, 485], [-25, 485], [-25, 290], [-130, 290],
      [-130, 115], [0, 115]
    ]
  },

  // ================= TIER 2 (Tracks 5-8) =================
  {
    id: 'tsingma',
    tier: 2,
    name: 'Tsing Ma Bridge & Lantau Link',
    stars: 5,
    starText: '★★★★★',
    songTitle: '壞女孩 • Anita Mui',
    subtitle: 'High-speed suspension span • Long sea straights, sweeping towers & brisk gusts',
    roadHalfWidth: 7.9,
    aiPace: 1.00,
    checkpointTime: 33,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'TSING YI APPROACH' },
      { t: 0.27, name: 'TSING MA MAIN SPAN' },
      { t: 0.56, name: 'MA WAN CHANNEL' },
      { t: 0.80, name: 'LANTAU LINK CAUSEWAY' }
    ],
    controlPoints: [
      [0, 0], [230, 0], [450, 35], [560, 175], [510, 360],
      [320, 470], [110, 455], [-55, 335], [-115, 165], [-50, 45]
    ]
  },
  {
    id: 'tuenmun',
    tier: 2,
    name: 'Tuen Mun Road & Ting Kau Bridge',
    stars: 6,
    starText: '★★★★★★',
    songTitle: '夢中人 • Faye Wong',
    subtitle: 'Fast coastal expressway • Cable-stayed bridge bends & rolling highway traffic',
    roadHalfWidth: 7.7,
    aiPace: 1.02,
    checkpointTime: 32,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'TING KAU CABLE BRIDGE' },
      { t: 0.26, name: 'SO KWUN WAT COAST' },
      { t: 0.54, name: 'TUEN MUN EXPRESSWAY' },
      { t: 0.80, name: 'CASTLE PEAK BAY' }
    ],
    controlPoints: [
      [0, 0], [210, -20], [395, 70], [485, 225], [380, 385],
      [445, 520], [260, 575], [85, 470], [-65, 340], [-95, 130]
    ]
  },
  {
    id: 'lionrock',
    tier: 2,
    name: 'Lion Rock Tunnel & Sha Tin Expressway',
    stars: 7,
    starText: '★★★★★★★',
    songTitle: '對你愛不完 • Aaron Kwok',
    subtitle: 'High-tempo valley link • Tunnel rush, Lion Rock ridge & Sha Tin river straight',
    roadHalfWidth: 7.5,
    aiPace: 1.04,
    checkpointTime: 31.5,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'LION ROCK SOUTH PORTAL' },
      { t: 0.25, name: 'LION ROCK RIDGE TUNNEL' },
      { t: 0.53, name: 'SHA TIN SHING MUN RIVER' },
      { t: 0.78, name: 'TAI WAI INTERCHANGE' }
    ],
    controlPoints: [
      [0, 0], [185, 0], [340, 95], [470, 245], [395, 430],
      [215, 515], [35, 455], [-60, 315], [25, 185], [-70, 75]
    ]
  },
  {
    id: 'repulse',
    tier: 2,
    name: 'Aberdeen Tunnel & Repulse Bay Coast',
    stars: 8,
    starText: '★★★★★★★★',
    songTitle: '獨自去偷歡 • Andy Lau',
    subtitle: 'Southside coastal sweepers • Tunnel exit, Deep Water Bay & Repulse Bay curves',
    roadHalfWidth: 7.4,
    aiPace: 1.06,
    checkpointTime: 31,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'ABERDEEN TUNNEL SOUTH' },
      { t: 0.25, name: 'DEEP WATER BAY CURVE' },
      { t: 0.52, name: 'REPULSE BAY BEACHFRONT' },
      { t: 0.78, name: 'ISLAND ROAD RIDGE' }
    ],
    controlPoints: [
      [0, 0], [170, -25], [335, 55], [425, 205], [335, 330],
      [455, 455], [305, 565], [115, 505], [-35, 360], [-85, 155]
    ]
  },

  // ================= TIER 3 (Tracks 9-12) =================
  {
    id: 'taipo',
    tier: 3,
    name: 'Tai Po Road (Kowloon Reservoir)',
    stars: 9,
    starText: '★★★★★★★★★',
    songTitle: '跳舞街 • Priscilla Chan',
    subtitle: 'Hillside S-bends • Reservoir overlook, tight corners & steady braking rhythm',
    roadHalfWidth: 7.3,
    aiPace: 1.08,
    checkpointTime: 31,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'SHEK KIP MEI CLIMB' },
      { t: 0.25, name: 'KOWLOON RESERVOIR DAM' },
      { t: 0.52, name: 'KAM SHAN RIDGE S-CURVES' },
      { t: 0.78, name: 'SHA TIN HEIGHTS DESCENT' }
    ],
    controlPoints: [
      [0, 0], [145, -35], [260, 75], [195, 195], [365, 265],
      [410, 415], [255, 515], [85, 455], [120, 315], [-55, 220],
      [-95, 85]
    ]
  },
  {
    id: 'saikung',
    tier: 3,
    name: 'Clear Water Bay & Sai Kung Twist',
    stars: 10,
    starText: '★★★★★★★★★★',
    songTitle: 'Sugar in the Marmalade • Leon Lai',
    subtitle: 'Rural peninsula twisties • Sweeping ridge hairpins & fast bay-to-bay transitions',
    roadHalfWidth: 7.15,
    aiPace: 1.10,
    checkpointTime: 30.5,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'CLEAR WATER BAY ROAD' },
      { t: 0.26, name: 'SILVERSTRAND HEADLAND' },
      { t: 0.54, name: 'HIRAM’S HIGHWAY TWIST' },
      { t: 0.80, name: 'SAI KUNG HARBOUR APPROACH' }
    ],
    controlPoints: [
      [0, 0], [160, -20], [315, 45], [275, 175], [440, 235],
      [475, 395], [315, 510], [145, 465], [155, 325], [-25, 255],
      [-95, 115]
    ]
  },
  {
    id: 'routetwisk',
    tier: 3,
    name: 'Route Twisk (Tai Mo Shan)',
    stars: 11,
    starText: '★★★★★★★★★★★',
    songTitle: '餓狼傳說 • Jacky Cheung',
    subtitle: 'Classic HK touge challenge • Steep mountain switchbacks & disciplined corner entry',
    roadHalfWidth: 7.0,
    aiPace: 1.12,
    checkpointTime: 30,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'TSUEN WAN FOOT OF ROUTE TWISK' },
      { t: 0.25, name: 'LOWER TOUGE SWITCHBACKS' },
      { t: 0.53, name: 'TAI MO SHAN MIST HAIRPINS' },
      { t: 0.79, name: 'CHUEN LUNG OVERLOOK' }
    ],
    controlPoints: [
      [0, 0], [135, -30], [235, 65], [115, 165], [275, 245],
      [355, 365], [205, 475], [55, 415], [135, 295], [-45, 205],
      [-85, 75]
    ]
  },
  {
    id: 'peak',
    tier: 3,
    name: 'Victoria Peak (Stubbs Rd & Peak Rd)',
    stars: 12,
    starText: '★★★★★★★★★★★★',
    songTitle: '海闊天空 • Beyond',
    subtitle: 'Championship finale • Relentless hairpins, narrow lines & fastest rival AI',
    roadHalfWidth: 6.9,
    aiPace: 1.14,
    checkpointTime: 29,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'STUBBS ROAD LOOKOUT' },
      { t: 0.24, name: 'MAGAZINE GAP HAIRPIN' },
      { t: 0.50, name: 'PEAK ROAD SWITCHBACKS' },
      { t: 0.76, name: 'VICTORIA PEAK SUMMIT LOOP' }
    ],
    controlPoints: [
      [0, 0], [140, -25], [240, 70], [105, 160], [265, 235],
      [330, 355], [190, 465], [35, 405], [115, 285], [-55, 195],
      [-90, 75]
    ]
  }
];
