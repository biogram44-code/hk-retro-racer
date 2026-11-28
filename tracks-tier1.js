// HK Retro Racer (v08) — Solid Asphalt Road Deck, Streetlamps & Close-Up HK Landmarks

window.HK_TRACKS = [
  {
    id: 'iec',
    name: 'Island Eastern Corridor',
    stars: 1,
    starText: '★',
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
    name: 'TKO Cross Bay Link',
    stars: 2,
    starText: '★★',
    subtitle: 'Sweeping Butterfly Bridge curves • Junk Bay, LOHAS Park & Tunnel',
    roadHalfWidth: 8.6,
    aiPace: 0.96,
    checkpointTime: 35,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'CROSS BAY LINK APPROACH' },
      { t: 0.24, name: 'BUTTERFLY ARCH BRIDGE' },
      { t: 0.55, name: 'LOHAS PARK WATERFRONT' },
      { t: 0.80, name: 'TKO–LAM TIN TUNNEL PORTAL' }
    ],
    controlPoints: [
      [0, 0], [150, 0], [290, 20], [420, 110], [460, 240],
      [350, 330], [260, 420], [310, 550], [170, 620], [10, 560],
      [-110, 420], [-70, 240], [-120, 110], [-70, 25]
    ]
  },
  {
    id: 'tst',
    name: 'TST · Jordan · West Kowloon',
    stars: 3,
    starText: '★★★',
    subtitle: 'Nathan Rd Cantonese neon, Temple St, Clock Tower, Space Museum, M+ & ICC',
    roadHalfWidth: 8.2,
    aiPace: 1.0,
    checkpointTime: 34,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'NATHAN RD • NEON CORRIDOR' },
      { t: 0.22, name: 'JORDAN • TEMPLE ST' },
      { t: 0.48, name: 'WEST KOWLOON • M+ & ICC' },
      { t: 0.74, name: 'TST WATERFRONT • CLOCK TOWER' }
    ],
    controlPoints: [
      [0, 0], [140, 0], [250, 15], [310, 95], [270, 195],
      [360, 285], [330, 410], [200, 455], [75, 420], [-20, 480],
      [-150, 440], [-195, 310], [-130, 185], [-160, 75], [-85, 10]
    ]
  },
  {
    id: 'central',
    name: 'Central · Wan Chai · Causeway Bay',
    stars: 4,
    starText: '★★★★',
    subtitle: 'Technical 90° city corners • Live Ding Ding Trams • BOC, HSBC & HKCEC',
    roadHalfWidth: 8.0,
    aiPace: 1.04,
    checkpointTime: 33,
    hasTrams: true,
    districts: [
      { t: 0.0, name: 'CENTRAL • BOC & HSBC' },
      { t: 0.26, name: 'WAN CHAI • HKCEC & BAUHINIA' },
      { t: 0.54, name: 'CAUSEWAY BAY • SOGO & VIC PARK' },
      { t: 0.80, name: 'DES VOEUX RD • TRAMWAY' }
    ],
    controlPoints: [
      [0, 0], [130, 0], [230, 5], [260, 45], [260, 155],
      [355, 185], [390, 275], [340, 365], [220, 375], [160, 465],
      [30, 485], [-75, 430], [-95, 320], [-190, 280], [-210, 175],
      [-125, 125], [-115, 35], [-60, 2]
    ]
  }
];

window.buildTrackData = function (trackDef) {
  const vecs = trackDef.controlPoints.map(p => new THREE.Vector3(p[0], 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(vecs, true, 'catmullrom', 0.42);
  const SAMPLES = 420;
  const pts = curve.getSpacedPoints(SAMPLES);
  pts.pop();

  const tangents = [];
  const rights = [];
  const curvatures = [];
  let totalLength = 0;

  for (let i = 0; i < SAMPLES; i++) {
    const pPrev = pts[(i - 1 + SAMPLES) % SAMPLES];
    const pCurr = pts[i];
    const pNext = pts[(i + 1) % SAMPLES];
    if (i > 0) totalLength += pCurr.distanceTo(pPrev);

    const tan = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    tangents.push(tan);
    rights.push(right);

    const v1 = new THREE.Vector3().subVectors(pCurr, pPrev).normalize();
    const v2 = new THREE.Vector3().subVectors(pNext, pCurr).normalize();
    curvatures.push(v1.x * v2.z - v1.z * v2.x);
  }
  totalLength += pts[0].distanceTo(pts[SAMPLES - 1]);

  function sampleAt(s) {
    const wrapped = ((s % totalLength) + totalLength) % totalLength;
    const fIdx = (wrapped / totalLength) * SAMPLES;
    const i0 = Math.floor(fIdx) % SAMPLES;
    const i1 = (i0 + 1) % SAMPLES;
    const alpha = fIdx - Math.floor(fIdx);

    const pos = new THREE.Vector3().lerpVectors(pts[i0], pts[i1], alpha);
    const tan = new THREE.Vector3().lerpVectors(tangents[i0], tangents[i1], alpha).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const curv = curvatures[i0] * (1 - alpha) + curvatures[i1] * alpha;
    return { pos, tan, right, curv, t: wrapped / totalLength };
  }

  function isClearOfRoad(x, z, minClearance) {
    const minSq = minClearance * minClearance;
    for (let i = 0; i < SAMPLES; i += 2) {
      const dx = x - pts[i].x;
      const dz = z - pts[i].z;
      if (dx * dx + dz * dz < minSq) return false;
    }
    return true;
  }

  return {
    def: trackDef,
    pts,
    tangents,
    rights,
    curvatures,
    totalLength,
    roadHalfWidth: trackDef.roadHalfWidth,
    sampleAt,
    isClearOfRoad
  };
};

// ===== CANVAS SIGN TEXTURE HELPER =====
function makeSignMaterial(bgColor, borderColor, line1, line2, textColor) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = textColor || '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(line1, 256, 72);
  if (line2) {
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(line2, 256, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  return new THREE.MeshBasicMaterial({ map: tex });
}

// ===== SCENERY & LANDMARK BUILDER =====
window.buildTrackScene = function (scene, trackData, isNight) {
  const { def, pts, tangents, rights, totalLength, roadHalfWidth, sampleAt, isClearOfRoad } = trackData;
  const N = pts.length;
  const startLights = [];
  const trams = [];

  // 1. Harbour Water (below the road deck)
  const waterMat = new THREE.MeshLambertMaterial({ color: isNight ? 0x061a2e : 0x156d9c });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -3.2;
  scene.add(water);

  if (def.id === 'tst' || def.id === 'central') {
    const land = new THREE.Mesh(
      new THREE.PlaneGeometry(1100, 1100),
      new THREE.MeshLambertMaterial({ color: isNight ? 0x151924 : 0x454d59 })
    );
    land.rotation.x = -Math.PI / 2;
    land.position.set(100, -0.5, 250);
    scene.add(land);
  }

  // 2. SOLID RIGHT-SIDE-UP ASPHALT ROAD + CONCRETE SHOULDER DECK
  const deckPositions = [];
  const roadPositions = [];
  const indices = [];
  const deckHalf = roadHalfWidth + 1.4;

  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const r = rights[i];
    deckPositions.push(
      p.x - r.x * deckHalf, -0.08, p.z - r.z * deckHalf,
      p.x + r.x * deckHalf, -0.08, p.z + r.z * deckHalf
    );
    roadPositions.push(
      p.x - r.x * roadHalfWidth, 0.02, p.z - r.z * roadHalfWidth,
      p.x + r.x * roadHalfWidth, 0.02, p.z + r.z * roadHalfWidth
    );
    const next = (i + 1) % N;
    const a = i * 2, b = i * 2 + 1, c = next * 2, d = next * 2 + 1;
    // Correct upward-facing winding order
    indices.push(a, b, c, b, d, c);
  }

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPositions, 3));
  deckGeo.setIndex(indices);
  deckGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(
    deckGeo,
    new THREE.MeshLambertMaterial({ color: 0x8b95a5, side: THREE.DoubleSide })
  ));

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(
    roadGeo,
    new THREE.MeshLambertMaterial({ color: isNight ? 0x1e222a : 0x2b303a, side: THREE.DoubleSide })
  ));

  // 3. Guardrails, 3-Lane Markings, Streetlamps & Bridge Pillars
  const railMat = new THREE.MeshLambertMaterial({ color: 0xdbe2ea });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const yellowEdgeMat = new THREE.MeshBasicMaterial({ color: 0xffcc33 });
  const curbRed = new THREE.MeshBasicMaterial({ color: 0xd92626 });
  const curbWhite = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const lampGlow = new THREE.MeshBasicMaterial({ color: isNight ? 0xffe680 : 0xffffff });
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x7c8798 });

  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const pNext = pts[(i + 1) % N];
    const r = rights[i];
    const segLen = p.distanceTo(pNext);
    const ang = Math.atan2(tangents[i].x, tangents[i].z);

    // Outer guardrails + yellow shoulder lines
    [-1, 1].forEach(side => {
      const gx = p.x + r.x * side * (roadHalfWidth + 0.65);
      const gz = p.z + r.z * side * (roadHalfWidth + 0.65);
      const isCorner = Math.abs(trackData.curvatures[i]) > 0.036;
      const mat = isCorner ? (i % 4 < 2 ? curbRed : curbWhite) : railMat;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.85, segLen + 0.35), mat);
      rail.position.set(gx, 0.42, gz);
      rail.rotation.y = ang;
      scene.add(rail);

      if (i % 2 === 0) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, segLen + 0.2), yellowEdgeMat);
        edge.position.set(p.x + r.x * side * (roadHalfWidth - 0.35), 0.05, p.z + r.z * side * (roadHalfWidth - 0.35));
        edge.rotation.y = ang;
        scene.add(edge);
      }
    });

    // 3-Lane dashed white markings
    if (i % 2 === 0) {
      const laneOffset = roadHalfWidth / 3;
      [-laneOffset, laneOffset].forEach(off => {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, segLen * 0.58), dashMat);
        dash.position.set(p.x + r.x * off, 0.05, p.z + r.z * off);
        dash.rotation.y = ang;
        scene.add(dash);
      });
    }

    // Highway streetlamps every 12 segments
    if (i % 12 === 0) {
      const side = (i % 24 === 0) ? 1 : -1;
      const lx = p.x + r.x * side * (roadHalfWidth + 1.15);
      const lz = p.z + r.z * side * (roadHalfWidth + 1.15);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 7.2, 0.22), poleMat);
      pole.position.set(lx, 3.6, lz);
      scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.4), lampGlow);
      bulb.position.set(lx - r.x * side * 0.7, 7.1, lz - r.z * side * 0.7);
      bulb.rotation.y = ang;
      scene.add(bulb);
    }

    // Concrete viaduct piers into the sea for IEC & TKO
    if ((def.id === 'iec' || def.id === 'tko') && i % 10 === 0) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(roadHalfWidth * 1.4, 3.4, 1.8), pillarMat);
      pier.position.set(p.x, -1.8, p.z);
      pier.rotation.y = ang;
      scene.add(pier);
    }
  }

  // 4. Start/Finish Gantry with 3D Countdown Lights
  const startS = sampleAt(0);
  const gantry = new THREE.Group();
  gantry.position.copy(startS.pos);
  gantry.rotation.y = Math.atan2(startS.tan.x, startS.tan.z);

  const postMat = new THREE.MeshLambertMaterial({ color: 0xdbe2ea });
  [-1, 1].forEach(side => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9.5, 0.9), postMat);
    post.position.set(side * (roadHalfWidth + 1.4), 4.75, 0);
    gantry.add(post);
  });
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry((roadHalfWidth + 1.8) * 2, 1.8, 1.2),
    makeSignMaterial('#0a7d4f', '#ffffff', 'START / FINISH', def.name.toUpperCase(), '#ffffff')
  );
  beam.position.set(0, 8.8, 0);
  gantry.add(beam);

  [-3.2, 0, 3.2].forEach(lx => {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x331111 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), bulbMat);
    bulb.position.set(lx, 7.5, -0.7);
    gantry.add(bulb);
    startLights.push(bulbMat);
  });
  scene.add(gantry);

  // Checkpoints at 33% and 66%
  [0.333, 0.666].forEach(frac => {
    const cp = sampleAt(totalLength * frac);
    const cpGroup = new THREE.Group();
    cpGroup.position.copy(cp.pos);
    cpGroup.rotation.y = Math.atan2(cp.tan.x, cp.tan.z);
    const cpMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.78 });
    const arch = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 1.2) * 2, 0.7, 0.7), cpMat);
    arch.position.y = 7.8;
    cpGroup.add(arch);
    [-1, 1].forEach(side => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.8, 0.6), cpMat);
      p.position.set(side * (roadHalfWidth + 1.2), 3.9, 0);
      cpGroup.add(p);
    });
    scene.add(cpGroup);
  });

  // ===== SHARED HELPERS =====
  function safePlace(mesh, x, y, z, clearance) {
    if (!isClearOfRoad(x, z, clearance)) return false;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return true;
  }

  function addHighwaySign(frac, line1, line2) {
    const sp = sampleAt(totalLength * frac);
    const g = new THREE.Group();
    g.position.copy(sp.pos);
    g.rotation.y = Math.atan2(sp.tan.x, sp.tan.z);
    [-1, 1].forEach(side => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.6, 0.55), postMat);
      p.position.set(side * (roadHalfWidth + 1.3), 4.3, 0);
      g.add(p);
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 3.2, 0.45),
      makeSignMaterial('#0a7d4f', '#ffffff', line1, line2, '#ffffff')
    );
    board.position.set(0, 8.2, 0);
    g.add(board);
    scene.add(g);
  }

  function makeTower(w, h, d, color, winColor) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    body.position.y = h / 2;
    g.add(body);
    if (isNight || winColor) {
      const wMat = new THREE.MeshBasicMaterial({ color: winColor || 0xffe680 });
      for (let y = 6; y < h - 4; y += 6.5) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.5, d + 0.3), wMat);
        band.position.y = y;
        g.add(band);
      }
    }
    return g;
  }

  function makeStarFerry(x, z, rotY) {
    if (!isClearOfRoad(x, z, 20)) return;
    const f = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.2, 17), new THREE.MeshLambertMaterial({ color: 0x0a7d4f }));
    hull.position.y = -1.8;
    f.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.5, 13.5), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    deck.position.y = 0.4;
    f.add(deck);
    f.position.set(x, 0, z);
    f.rotation.y = rotY;
    scene.add(f);
  }

  function makeHill(r, h, x, z) {
    if (!isClearOfRoad(x, z, r + roadHalfWidth + 16)) return;
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 7),
      new THREE.MeshLambertMaterial({ color: isNight ? 0x102820 : 0x2b6e44 })
    );
    hill.position.set(x, h / 2 - 3, z);
    scene.add(hill);
  }

  // ===== TRACK-SPECIFIC UNMISTAKABLE LANDMARKS =====
  if (def.id === 'iec') {
    addHighwaySign(0.14, '鰂魚涌 QUARRY BAY', '太古城 TAI KOO SHING');
    addHighwaySign(0.46, '柴灣 CHAI WAN', '東區海底隧道 EHC');
    addHighwaySign(0.78, '銅鑼灣 CAUSEWAY BAY', '中環 CENTRAL');

    // Quarry Bay Monster Building right beside the road
    const mb = new THREE.Group();
    const backWing = makeTower(52, 56, 12, 0xd9b89c, 0xffd166);
    backWing.position.set(0, 0, -20);
    mb.add(backWing);
    const leftWing = makeTower(14, 54, 34, 0xc9967a, 0xffe680);
    leftWing.position.set(-19, 0, 2);
    mb.add(leftWing);
    const rightWing = makeTower(14, 54, 34, 0xa8bac7, 0xff9f43);
    rightWing.position.set(19, 0, 2);
    mb.add(rightWing);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(54, 7, 38), new THREE.MeshLambertMaterial({ color: 0x334155 }));
    podium.position.set(0, 3.5, -2);
    mb.add(podium);
    safePlace(mb, 200, 0, -46, 22);

    // Towering Kowloon / ICC Skyline across Victoria Harbour
    safePlace(makeTower(36, 220, 36, 0x7398c4, 0x00e5ff), 200, 0, 650, 36);
    [
      [75, 130, 620], [135, 155, 635], [270, 140, 640], [335, 120, 625], [395, 100, 605]
    ].forEach(([kx, kh, kz], idx) => {
      safePlace(makeTower(26, kh, 26, idx % 2 === 0 ? 0x8ea4bd : 0x64748b, 0xffe680), kx, 0, kz, 32);
    });

    makeHill(130, 145, 220, 820);
    makeHill(105, 115, 360, 800);
    makeHill(95, 105, 60, 790);

    makeStarFerry(180, 260, 0.4);
    makeStarFerry(290, 330, -0.7);
    makeStarFerry(60, 310, 1.1);

    for (let i = 0; i < N; i += 14) {
      const p = pts[i];
      const r = rights[i];
      const bx = p.x - r.x * (roadHalfWidth + 28);
      const bz = p.z - r.z * (roadHalfWidth + 28);
      safePlace(makeTower(18, 44 + (i % 4) * 16, 18, 0xb8c2cc, 0xffe082), bx, 0, bz, roadHalfWidth + 16);
    }

  } else if (def.id === 'tko') {
    addHighwaySign(0.12, '將軍澳跨灣連接路', 'TKO CROSS BAY LINK');
    addHighwaySign(0.68, '將藍隧道', 'TKO–LAM TIN TUNNEL');

    // Iconic White Outward-Tilted Twin-Arch "Butterfly" Bridge cleanly OVER the road
    const archStartIdx = Math.floor(N * 0.22);
    const archSpan = 28;
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    for (let k = 0; k < archSpan; k++) {
      const idx = (archStartIdx + k) % N;
      const p = pts[idx];
      const r = rights[idx];
      const frac = k / (archSpan - 1);
      const archH = Math.sin(frac * Math.PI) * 28 + 4.5;
      const ang = Math.atan2(tangents[idx].x, tangents[idx].z);

      [-1, 1].forEach(side => {
        const px = p.x + r.x * side * (roadHalfWidth + 3.6);
        const pz = p.z + r.z * side * (roadHalfWidth + 3.6);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 5.6), whiteMat);
        rib.position.set(px + r.x * side * (archH * 0.16), archH, pz + r.z * side * (archH * 0.16));
        rib.rotation.y = ang;
        scene.add(rib);

        if (k % 3 === 0) {
          const cable = new THREE.Mesh(new THREE.BoxGeometry(0.32, archH, 0.32), whiteMat);
          cable.position.set(px, archH / 2, pz);
          scene.add(cable);
        }
      });

      if (k === Math.floor(archSpan / 2)) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 7.8) * 2, 1.9, 2.6), whiteMat);
        brace.position.set(p.x, archH, p.z);
        brace.rotation.y = ang;
        scene.add(brace);
      }
    }

    // TKO-Lam Tin Tunnel Portal
    const tun = sampleAt(totalLength * 0.80);
    const portal = new THREE.Group();
    portal.position.copy(tun.pos);
    portal.rotation.y = Math.atan2(tun.tan.x, tun.tan.z);
    const concMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    [-1, 1].forEach(side => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 11.5, 18), concMat);
      wall.position.set(side * (roadHalfWidth + 2.5), 5.75, 0);
      portal.add(wall);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 4.2) * 2, 2.6, 18), concMat);
    roof.position.set(0, 11.6, 0);
    portal.add(roof);
    scene.add(portal);

    // LOHAS Park Waterfront Towers + Junk Bay Hills
    for (let i = 0; i < 8; i++) {
      safePlace(makeTower(19, 76 + (i % 3) * 18, 19, 0xd8e2ec, 0xfff1a8), 360 + i * 26, 0, 545 - i * 18, 26);
    }
    makeStarFerry(140, 260, 0.8);
    makeStarFerry(240, 180, -0.5);
    makeHill(95, 110, -240, 320);
    makeHill(85, 95, -210, 110);

  } else if (def.id === 'tst') {
    const neonSigns = [
      ['#ff2e93', '茶餐廳', 'CAFE'],
      ['#00e5ff', '海鮮酒家', 'SEAFOOD'],
      ['#ffcc33', '押', 'PAWN'],
      ['#38ef7d', '賓館', 'HOTEL'],
      ['#ff5722', '燒臘大王', 'BBQ']
    ];
    for (let i = 4; i < 64; i += 8) {
      const p = pts[i];
      const r = rights[i];
      const ang = Math.atan2(tangents[i].x, tangents[i].z);
      const side = (i % 16 === 4) ? 1 : -1;
      const [col, t1, t2] = neonSigns[(i / 4) % neonSigns.length | 0];
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(8.2, 2.8, 0.55),
        makeSignMaterial('#111827', col, t1, t2, col)
      );
      sign.position.set(p.x + r.x * side * (roadHalfWidth - 1.2), 7.8 + (i % 3), p.z + r.z * side * (roadHalfWidth - 1.2));
      sign.rotation.y = ang;
      scene.add(sign);
    }

    addHighwaySign(0.24, '廟街 TEMPLE ST', '佐敦 JORDAN');

    const clock = new THREE.Group();
    const brick = new THREE.Mesh(new THREE.BoxGeometry(6.5, 28, 6.5), new THREE.MeshLambertMaterial({ color: 0xa63a2b }));
    brick.position.y = 14;
    clock.add(brick);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 11, 4), new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
    spire.position.y = 33;
    clock.add(spire);
    safePlace(clock, -172, 0, 250, 22);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0xe2d5be })
    );
    safePlace(dome, -185, 0, 140, 26);

    safePlace(makeTower(28, 165, 28, 0x6b8fb8, 0x00e5ff), -110, 0, 525, 32);
    safePlace(makeTower(42, 24, 11, 0x263238, 0x38ef7d), -35, 0, 530, 26);

    for (let i = 0; i < N; i += 10) {
      const p = pts[i];
      const r = rights[i];
      [-1, 1].forEach(side => {
        const bx = p.x + r.x * side * (roadHalfWidth + 19);
        const bz = p.z + r.z * side * (roadHalfWidth + 19);
        safePlace(makeTower(15, 26 + (i % 4) * 11, 15, 0x9aa5b4, 0xffd166), bx, 0, bz, roadHalfWidth + 13);
      });
    }

  } else if (def.id === 'central') {
    addHighwaySign(0.24, '灣仔 WAN CHAI', '會展 HKCEC');
    addHighwaySign(0.52, '銅鑼灣 CAUSEWAY BAY', '維多利亞公園');

    const boc = new THREE.Group();
    const glass = new THREE.MeshLambertMaterial({ color: 0x5c8ab5 });
    const frame = new THREE.MeshBasicMaterial({ color: 0xe2f1ff });
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(20, 138, 20), glass);
    t1.position.y = 69;
    boc.add(t1);
    for (let y = 20; y < 120; y += 26) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(24, 1.5, 20.6), frame);
      diag.position.y = y;
      diag.rotation.z = Math.PI / 4;
      boc.add(diag);
      const diag2 = diag.clone();
      diag2.rotation.z = -Math.PI / 4;
      boc.add(diag2);
    }
    [-4, 4].forEach(sx => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 32, 6), frame);
      ant.position.set(sx, 152, 0);
      boc.add(ant);
    });
    safePlace(boc, 80, 0, -50, 24);

    const hsbc = new THREE.Group();
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(28, 84, 18), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
    hBody.position.y = 42;
    hsbc.add(hBody);
    const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    [-11, 0, 11].forEach(ox => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(2.0, 88, 19.5), steelMat);
      col.position.set(ox, 44, 0);
      hsbc.add(col);
    });
    safePlace(hsbc, 12, 0, -48, 24);

    safePlace(makeTower(26, 165, 26, 0x87a8c7, 0xe0f7fa), -82, 0, -52, 28);

    const hkcec = new THREE.Mesh(
      new THREE.CylinderGeometry(22, 22, 42, 12, 1, false, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: 0xdbeafe })
    );
    hkcec.rotation.z = Math.PI / 2;
    safePlace(hkcec, 435, 2, 230, 30);

    const bauhinia = new THREE.Mesh(
      new THREE.OctahedronGeometry(6.5, 0),
      new THREE.MeshLambertMaterial({ color: 0xffcc00 })
    );
    safePlace(bauhinia, 425, 8, 175, 20);

    safePlace(makeTower(24, 38, 18, 0x1e293b, 0xff2e63), 245, 0, 445, 24);

    [0.06, 0.88].forEach(frac => {
      const fb = sampleAt(totalLength * frac);
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry((roadHalfWidth + 2.2) * 2, 2.4, 4.4),
        new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
      );
      bridge.position.set(fb.pos.x, 7.8, fb.pos.z);
      bridge.rotation.y = Math.atan2(fb.tan.x, fb.tan.z);
      scene.add(bridge);
    });

    for (let i = 0; i < N; i += 12) {
      const p = pts[i];
      const r = rights[i];
      const bx = p.x + r.x * (roadHalfWidth + 20);
      const bz = p.z + r.z * (roadHalfWidth + 20);
      safePlace(makeTower(15, 38 + (i % 5) * 15, 15, 0x7c8ea3, 0xffe082), bx, 0, bz, roadHalfWidth + 14);
    }

    const tramColors = [0x0a7d4f, 0xd92626, 0x1e40af];
    [0.18, 0.52, 0.84].forEach((startFrac, idx) => {
      const tg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 3.6, 7.2),
        new THREE.MeshLambertMaterial({ color: tramColors[idx] })
      );
      body.position.y = 2.0;
      tg.add(body);
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(2.36, 1.1, 6.2),
        new THREE.MeshBasicMaterial({ color: 0xffe680 })
      );
      win.position.y = 2.8;
      tg.add(win);
      scene.add(tg);
      trams.push({
        mesh: tg,
        s: totalLength * startFrac,
        lat: (idx % 2 === 0) ? -2.2 : 2.2,
        speed: 14,
        halfW: 1.35,
        halfL: 3.8
      });
    });
  }

  return { startLights, trams };
};
