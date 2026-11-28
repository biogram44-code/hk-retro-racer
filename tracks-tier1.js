// HK Retro Racer (v06) — Tier 1 Circuits (★ to ★★★★) + Custom HK Landmarks & Strict Road Clearance

window.HK_TRACKS = [
  {
    id: 'iec',
    name: 'Island Eastern Corridor',
    stars: 1,
    starText: '★',
    subtitle: 'Fast elevated harbour highway • Kowloon skyline & Monster Building',
    roadHalfWidth: 9.0,
    aiPace: 0.86,
    checkpointTime: 36,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'NORTH POINT VIADUCT' },
      { t: 0.25, name: 'QUARRY BAY • MONSTER BLDG' },
      { t: 0.52, name: 'TAI KOO SHING' },
      { t: 0.76, name: 'VICTORIA HARBOUR VIEW' }
    ],
    // Smooth, flowing fast highway loop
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
    subtitle: 'Sweeping Butterfly Bridge curves • Junk Bay & LOHAS Park',
    roadHalfWidth: 8.6,
    aiPace: 0.92,
    checkpointTime: 35,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'CROSS BAY LINK APPROACH' },
      { t: 0.24, name: 'BUTTERFLY ARCH BRIDGE' },
      { t: 0.55, name: 'LOHAS PARK WATERFRONT' },
      { t: 0.80, name: 'TKO–LAM TIN TUNNEL PORTAL' }
    ],
    // Sweeping S-curves & bridge span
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
    subtitle: 'Nathan Rd neon, Peninsula, Clock Tower, M+ & ICC waterfront',
    roadHalfWidth: 8.2,
    aiPace: 0.97,
    checkpointTime: 34,
    hasTrams: false,
    districts: [
      { t: 0.0, name: 'NATHAN RD • NEON CORRIDOR' },
      { t: 0.22, name: 'JORDAN • TEMPLE ST' },
      { t: 0.48, name: 'WEST KOWLOON • M+ & ICC' },
      { t: 0.74, name: 'TST WATERFRONT • CLOCK TOWER' }
    ],
    // Tighter city bends + waterfront straight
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
    subtitle: 'Technical 90° city corners • Live Ding Ding Trams • BOC & HSBC',
    roadHalfWidth: 8.0,
    aiPace: 1.03,
    checkpointTime: 33,
    hasTrams: true,
    districts: [
      { t: 0.0, name: 'CENTRAL • BOC & HSBC' },
      { t: 0.26, name: 'WAN CHAI • HKCEC & BAUHINIA' },
      { t: 0.54, name: 'CAUSEWAY BAY • SOGO & VIC PARK' },
      { t: 0.80, name: 'DES VOEUX RD • TRAMWAY' }
    ],
    // Technical 90-degree city street grid with chicanes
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
  pts.pop(); // remove duplicate end point

  const tangents = [];
  const rights = [];
  const curvatures = [];
  const cumLen = [0];
  let totalLength = 0;

  for (let i = 0; i < SAMPLES; i++) {
    const pPrev = pts[(i - 1 + SAMPLES) % SAMPLES];
    const pCurr = pts[i];
    const pNext = pts[(i + 1) % SAMPLES];

    if (i > 0) {
      totalLength += pCurr.distanceTo(pPrev);
      cumLen.push(totalLength);
    }

    const tan = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    tangents.push(tan);
    rights.push(right);

    const v1 = new THREE.Vector3().subVectors(pCurr, pPrev).normalize();
    const v2 = new THREE.Vector3().subVectors(pNext, pCurr).normalize();
    const crossY = v1.x * v2.z - v1.z * v2.x; // + = right, - = left
    curvatures.push(crossY);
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

  // Strict clearance check so hills, buildings & pillars NEVER clip onto the road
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

// ===== SCENERY & LANDMARK BUILDER =====
window.buildTrackScene = function (scene, trackData, isNight) {
  const { def, pts, tangents, rights, totalLength, roadHalfWidth, sampleAt, isClearOfRoad } = trackData;
  const N = pts.length;
  const startLights = [];
  const trams = [];

  // 1. Ground & Harbour Water
  const waterMat = new THREE.MeshLambertMaterial({ color: isNight ? 0x071b2e : 0x166996 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.2;
  scene.add(water);

  // Urban ground deck for city tracks
  if (def.id === 'tst' || def.id === 'central') {
    const land = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 900),
      new THREE.MeshLambertMaterial({ color: isNight ? 0x161a24 : 0x3b424d })
    );
    land.rotation.x = -Math.PI / 2;
    land.position.set(100, -0.35, 250);
    scene.add(land);
  }

  // 2. Road Ribbon Mesh (3-lane HK asphalt)
  const roadPositions = [];
  const roadIndices = [];
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const r = rights[i];
    roadPositions.push(
      p.x - r.x * roadHalfWidth, 0.02, p.z - r.z * roadHalfWidth,
      p.x + r.x * roadHalfWidth, 0.02, p.z + r.z * roadHalfWidth
    );
    const next = (i + 1) % N;
    const a = i * 2, b = i * 2 + 1, c = next * 2, d = next * 2 + 1;
    roadIndices.push(a, c, b, b, c, d);
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshLambertMaterial({ color: 0x262b33 })
  );
  scene.add(roadMesh);

  // 3. Guardrails + 3-Lane Dashed Markings
  const railMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const curbRed = new THREE.MeshBasicMaterial({ color: 0xd92626 });
  const curbWhite = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });

  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const pNext = pts[(i + 1) % N];
    const r = rights[i];
    const segLen = p.distanceTo(pNext);
    const ang = Math.atan2(tangents[i].x, tangents[i].z);

    // Outer guardrails
    [-1, 1].forEach(side => {
      const gx = p.x + r.x * side * (roadHalfWidth + 0.55);
      const gz = p.z + r.z * side * (roadHalfWidth + 0.55);
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.78, segLen + 0.3),
        (i % 2 === 0) ? railMat : (Math.abs(trackData.curvatures[i]) > 0.04 ? (i % 4 < 2 ? curbRed : curbWhite) : railMat)
      );
      rail.position.set(gx, 0.42, gz);
      rail.rotation.y = ang;
      scene.add(rail);
    });

    // Two dashed lane dividers (3 lanes total)
    if (i % 2 === 0) {
      const laneOffset = roadHalfWidth / 3;
      [-laneOffset, laneOffset].forEach(off => {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, segLen * 0.55), dashMat);
        dash.position.set(p.x + r.x * off, 0.04, p.z + r.z * off);
        dash.rotation.y = ang;
        scene.add(dash);
      });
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
  const beam = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 1.8) * 2, 1.5, 1.2), new THREE.MeshLambertMaterial({ color: 0x0a7d4f }));
  beam.position.set(0, 8.8, 0);
  gantry.add(beam);

  // 3 Countdown Light Bulbs
  [-3.2, 0, 3.2].forEach(lx => {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x331111 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), bulbMat);
    bulb.position.set(lx, 8.2, -0.7);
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
    const cpMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.75 });
    const arch = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 1.2) * 2, 0.7, 0.7), cpMat);
    arch.position.y = 7.5;
    cpGroup.add(arch);
    [-1, 1].forEach(side => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.5, 0.6), cpMat);
      p.position.set(side * (roadHalfWidth + 1.2), 3.75, 0);
      cpGroup.add(p);
    });
    scene.add(cpGroup);
  });

  // Helper to place a building safely outside road clearance
  function safePlace(mesh, x, y, z, clearance) {
    if (!isClearOfRoad(x, z, clearance)) return false;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return true;
  }

  // Helper: Iconic Hong Kong Buildings
  function makeTower(w, h, d, color, winColor) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    body.position.y = h / 2;
    g.add(body);
    if (isNight || winColor) {
      const wMat = new THREE.MeshBasicMaterial({ color: winColor || 0xffe680 });
      for (let y = 6; y < h - 4; y += 7) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 1.4, d + 0.25), wMat);
        band.position.y = y;
        g.add(band);
      }
    }
    return g;
  }

  function makeHill(r, h, x, z) {
    if (!isClearOfRoad(x, z, r + roadHalfWidth + 14)) return;
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 7),
      new THREE.MeshLambertMaterial({ color: isNight ? 0x102820 : 0x2b6e44 })
    );
    hill.position.set(x, h / 2 - 2, z);
    scene.add(hill);
  }

  // ===== TRACK-SPECIFIC UNMISTAKABLE LANDMARKS =====
  if (def.id === 'iec') {
    // 1. Quarry Bay "Monster Building" (Yick Cheong) on the right side
    const mb = new THREE.Group();
    const mbColors = [0xd6c7b2, 0xc7a78b, 0xb8c4cc];
    [-16, 0, 16].forEach((oz, idx) => {
      const wing = makeTower(22, 46, 12, mbColors[idx], 0xffd166);
      wing.position.set(0, 0, oz);
      mb.add(wing);
    });
    safePlace(mb, 220, 0, -52, 26);

    // 2. Across Victoria Harbour: Kowloon / TST Skyline (ICC + Lion Rock)
    const icc = makeTower(28, 150, 28, 0x7a9cc6, 0x00e5ff);
    safePlace(icc, 190, 0, 660, 40);
    makeHill(95, 115, 290, 740); // Lion Rock silhouette
    makeHill(70, 82, 100, 720);

    // 3. Eastern District estates along outer side
    for (let i = 0; i < N; i += 14) {
      const p = pts[i];
      const r = rights[i];
      const bx = p.x - r.x * (roadHalfWidth + 28);
      const bz = p.z - r.z * (roadHalfWidth + 28);
      const h = 32 + (i % 5) * 14;
      safePlace(makeTower(16, h, 16, 0xb8c2cc, 0xffe082), bx, 0, bz, roadHalfWidth + 16);
    }

  } else if (def.id === 'tko') {
    // 1. Iconic White Outward-Tilted Twin-Arch "Butterfly" Bridge cleanly OVER the road
    const archStartIdx = Math.floor(N * 0.22);
    const archSpan = 26;
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    for (let k = 0; k < archSpan; k++) {
      const idx = (archStartIdx + k) % N;
      const p = pts[idx];
      const r = rights[idx];
      const frac = k / (archSpan - 1);
      const archH = Math.sin(frac * Math.PI) * 24 + 4;
      const ang = Math.atan2(tangents[idx].x, tangents[idx].z);

      // Strictly OUTSIDE outer guardrails (+3.2m clearance)
      [-1, 1].forEach(side => {
        const px = p.x + r.x * side * (roadHalfWidth + 3.4);
        const pz = p.z + r.z * side * (roadHalfWidth + 3.4);
        // Arch rib segment
        const rib = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 5.2), whiteMat);
        rib.position.set(px + r.x * side * (archH * 0.14), archH, pz + r.z * side * (archH * 0.14));
        rib.rotation.y = ang;
        scene.add(rib);

        // Vertical hanger cable outside the road
        if (k % 3 === 0) {
          const cable = new THREE.Mesh(new THREE.BoxGeometry(0.28, archH, 0.28), whiteMat);
          cable.position.set(px, archH / 2, pz);
          scene.add(cable);
        }
      });

      // Overhead cross-brace at peak
      if (k === Math.floor(archSpan / 2)) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 7) * 2, 1.6, 2.2), whiteMat);
        brace.position.set(p.x, archH, p.z);
        brace.rotation.y = ang;
        scene.add(brace);
      }
    }

    // 2. TKO-Lam Tin Tunnel Portal
    const tun = sampleAt(totalLength * 0.80);
    const portal = new THREE.Group();
    portal.position.copy(tun.pos);
    portal.rotation.y = Math.atan2(tun.tan.x, tun.tan.z);
    const concMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    [-1, 1].forEach(side => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 11, 16), concMat);
      wall.position.set(side * (roadHalfWidth + 2.4), 5.5, 0);
      portal.add(wall);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 4) * 2, 2.4, 16), concMat);
    roof.position.set(0, 11.2, 0);
    portal.add(roof);
    scene.add(portal);

    // 3. LOHAS Park Cluster + Junk Bay Hills (strictly clear of road)
    for (let i = 0; i < 6; i++) {
      safePlace(makeTower(16, 65 + i * 8, 16, 0xd8e2ec, 0xfff1a8), 380 + i * 24, 0, 560 - i * 18, 28);
    }
    makeHill(85, 95, -240, 320);
    makeHill(75, 80, -210, 120);

  } else if (def.id === 'tst') {
    // 1. Nathan Road Cantilevered Neon Signs over the street
    const neonColors = [0xff2e93, 0x00e5ff, 0xffcc33, 0x38ef7d, 0xff5722];
    for (let i = 4; i < 60; i += 8) {
      const p = pts[i];
      const r = rights[i];
      const ang = Math.atan2(tangents[i].x, tangents[i].z);
      const side = (i % 16 === 4) ? 1 : -1;
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(7.5, 2.2, 0.5),
        new THREE.MeshBasicMaterial({ color: neonColors[i % neonColors.length] })
      );
      sign.position.set(p.x + r.x * side * (roadHalfWidth - 1.5), 7.8 + (i % 3), p.z + r.z * side * (roadHalfWidth - 1.5));
      sign.rotation.y = ang;
      scene.add(sign);
    }

    // 2. TST Clock Tower (red brick + white spire)
    const clock = new THREE.Group();
    const brick = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 6), new THREE.MeshLambertMaterial({ color: 0xa63a2b }));
    brick.position.y = 13;
    clock.add(brick);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.2, 10, 4), new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
    spire.position.y = 31;
    clock.add(spire);
    safePlace(clock, -170, 0, 250, 22);

    // 3. Space Museum Dome
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(14, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0xe2d5be })
    );
    safePlace(dome, -185, 0, 140, 26);

    // 4. ICC & M+ at West Kowloon
    safePlace(makeTower(24, 135, 24, 0x6b8fb8, 0x00e5ff), -110, 0, 520, 32);
    safePlace(makeTower(38, 22, 10, 0x263238, 0x38ef7d), -35, 0, 525, 26);

    // 5. Peninsula Hotel & Tong Lau lining Nathan Rd
    for (let i = 0; i < N; i += 10) {
      const p = pts[i];
      const r = rights[i];
      [-1, 1].forEach(side => {
        const bx = p.x + r.x * side * (roadHalfWidth + 18);
        const bz = p.z + r.z * side * (roadHalfWidth + 18);
        safePlace(makeTower(14, 24 + (i % 4) * 10, 14, 0x9aa5b4, 0xffd166), bx, 0, bz, roadHalfWidth + 13);
      });
    }

  } else if (def.id === 'central') {
    // 1. Bank of China Tower (distinctive diagonal X-frame prism)
    const boc = new THREE.Group();
    const glass = new THREE.MeshLambertMaterial({ color: 0x5c8ab5 });
    const frame = new THREE.MeshBasicMaterial({ color: 0xe2f1ff });
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(18, 125, 18), glass);
    t1.position.y = 62.5;
    boc.add(t1);
    for (let y = 20; y < 110; y += 26) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(22, 1.3, 18.6), frame);
      diag.position.y = y;
      diag.rotation.z = Math.PI / 4;
      boc.add(diag);
      const diag2 = diag.clone();
      diag2.rotation.z = -Math.PI / 4;
      boc.add(diag2);
    }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 28, 6), frame);
    ant.position.y = 138;
    boc.add(ant);
    safePlace(boc, 80, 0, -48, 24);

    // 2. HSBC Main Building (grey steel exoskeleton)
    const hsbc = new THREE.Group();
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(26, 78, 18), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
    hBody.position.y = 39;
    hsbc.add(hBody);
    const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    [-10, 0, 10].forEach(ox => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.8, 82, 19.2), steelMat);
      col.position.set(ox, 41, 0);
      hsbc.add(col);
    });
    safePlace(hsbc, 15, 0, -45, 24);

    // 3. IFC Two
    safePlace(makeTower(24, 145, 24, 0x87a8c7, 0xe0f7fa), -80, 0, -50, 28);

    // 4. HKCEC Curved Wing Roof + Golden Bauhinia
    const hkcec = new THREE.Mesh(
      new THREE.CylinderGeometry(20, 20, 38, 12, 1, false, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: 0xdbeafe })
    );
    hkcec.rotation.z = Math.PI / 2;
    safePlace(hkcec, 435, 2, 230, 30);

    const bauhinia = new THREE.Mesh(
      new THREE.OctahedronGeometry(5.5, 0),
      new THREE.MeshLambertMaterial({ color: 0xffcc00 })
    );
    safePlace(bauhinia, 425, 7, 175, 20);

    // 5. Causeway Bay SOGO Neon + Victoria Park trees
    const sogo = makeTower(22, 34, 18, 0x1e293b, 0xff2e63);
    safePlace(sogo, 245, 0, 445, 24);

    // 6. Central Overhead Footbridges
    [0.06, 0.88].forEach(frac => {
      const fb = sampleAt(totalLength * frac);
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry((roadHalfWidth + 2) * 2, 2.2, 4.2),
        new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
      );
      bridge.position.set(fb.pos.x, 7.6, fb.pos.z);
      bridge.rotation.y = Math.atan2(fb.tan.x, fb.tan.z);
      scene.add(bridge);
    });

    // 7. City Towers along avenues
    for (let i = 0; i < N; i += 12) {
      const p = pts[i];
      const r = rights[i];
      const bx = p.x + r.x * (roadHalfWidth + 19);
      const bz = p.z + r.z * (roadHalfWidth + 19);
      safePlace(makeTower(15, 36 + (i % 5) * 14, 15, 0x7c8ea3, 0xffe082), bx, 0, bz, roadHalfWidth + 14);
    }

    // 8. Live Solid Ding Ding Trams (3 trams moving along the track!)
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
