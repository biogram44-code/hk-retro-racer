// HK Retro Racer (v10) — Path A Scenery Upgrade: Textured HK Facades, Glowing Neon & Hero Landmarks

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

// ===== PROCEDURAL HK TEXTURE GENERATORS (FAST & DETAILED) =====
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

function makeFacadeMaterial(style, isNight, baseHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Base wall color
  ctx.fillStyle = baseHex || (isNight ? '#1b263b' : '#7b8fa6');
  ctx.fillRect(0, 0, 256, 512);

  if (style === 'glass') {
    // Modern HK glass curtain wall
    const grad = ctx.createLinearGradient(0, 0, 256, 512);
    grad.addColorStop(0, isNight ? '#0f2038' : '#4a7ba7');
    grad.addColorStop(0.5, isNight ? '#183252' : '#7fb3d5');
    grad.addColorStop(1, isNight ? '#0d1b2e' : '#3a6085');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    for (let y = 8; y < 490; y += 18) {
      for (let x = 8; x < 248; x += 24) {
        const lit = isNight ? (Math.sin(x * 13 + y * 7) > -0.15) : (Math.sin(x * 13 + y * 7) > 0.45);
        ctx.fillStyle = lit
          ? (isNight ? (y % 36 === 8 ? '#a8ecff' : '#ffeaa7') : '#d6eaf8')
          : (isNight ? '#0b1626' : '#2e5173');
        ctx.fillRect(x, y, 18, 12);
      }
    }
    // Vertical steel mullions
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let x = 0; x < 256; x += 48) ctx.fillRect(x, 0, 3, 512);
  } else if (style === 'monster' || style === 'residential') {
    // Dense HK apartment grid with AC boxes & warm lit windows
    for (let y = 10; y < 455; y += 16) {
      // Floor concrete ledge
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + 12, 256, 3);
      for (let x = 6; x < 248; x += 18) {
        const seed = Math.sin(x * 19.3 + y * 11.7);
        if (isNight) {
          ctx.fillStyle = seed > 0.1 ? '#ffd97d' : (seed > -0.35 ? '#7ec8e3' : '#161f2e');
        } else {
          ctx.fillStyle = seed > 0.3 ? '#d0e2f2' : '#2c3a4f';
        }
        ctx.fillRect(x, y, 12, 10);
        // Tiny AC unit box
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + 9, y + 7, 4, 4);
      }
    }
    // Bright street-level HK shopfront podium
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 462, 256, 50);
    const shopCols = ['#ff5252', '#ffca28', '#26c6da', '#66bb6a'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = shopCols[i];
      ctx.fillRect(8 + i * 62, 468, 54, 14);
      ctx.fillStyle = '#fff8dc';
      ctx.fillRect(10 + i * 62, 486, 50, 22);
    }
  } else if (style === 'boc') {
    // Bank of China diagonal X-frame glass
    ctx.fillStyle = isNight ? '#11253e' : '#5382a8';
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 10; y < 500; y += 16) {
      ctx.fillStyle = isNight ? 'rgba(140, 220, 255, 0.35)' : 'rgba(220, 240, 255, 0.4)';
      ctx.fillRect(8, y, 240, 6);
    }
    ctx.strokeStyle = isNight ? '#e0f4ff' : '#ffffff';
    ctx.lineWidth = 10;
    for (let y = 0; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(256, y + 128);
      ctx.moveTo(256, y); ctx.lineTo(0, y + 128);
      ctx.stroke();
      ctx.strokeRect(4, y + 4, 248, 120);
    }
  } else if (style === 'mplus') {
    // M+ Museum dark facade + giant LED display
    ctx.fillStyle = '#141c26';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(16, 120, 224, 160);
    ctx.fillStyle = '#0a121c';
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M+', 128, 232);
  } else if (style === 'sogo') {
    // Causeway Bay SOGO billboard facade
    ctx.fillStyle = '#1b2432';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#e5203b';
    ctx.fillRect(14, 40, 228, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SOGO', 128, 152);
    ctx.fillStyle = '#ffcc33';
    ctx.fillRect(14, 245, 228, 95);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('崇光百貨', 128, 308);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return isNight
    ? new THREE.MeshBasicMaterial({ map: tex })
    : new THREE.MeshLambertMaterial({ map: tex });
}

// ===== SCENERY & LANDMARK BUILDER =====
window.buildTrackScene = function (scene, trackData, isNight) {
  const { def, pts, tangents, rights, totalLength, roadHalfWidth, sampleAt, isClearOfRoad } = trackData;
  const N = pts.length;
  const startLights = [];
  const trams = [];

  // Shared cached textured materials (fast 60fps on mobile!)
  const matGlassBlue = makeFacadeMaterial('glass', isNight, '#4a7ba7');
  const matResWarm = makeFacadeMaterial('residential', isNight, isNight ? '#242b38' : '#c9b39b');
  const matResCool = makeFacadeMaterial('residential', isNight, isNight ? '#1c2636' : '#a8bac9');
  const matMonsterA = makeFacadeMaterial('monster', isNight, isNight ? '#2c2420' : '#d6a488');
  const matMonsterB = makeFacadeMaterial('monster', isNight, isNight ? '#202b30' : '#9ab4c2');
  const matRoof = new THREE.MeshLambertMaterial({ color: isNight ? 0x161d2b : 0x5c6878 });

  // 1. Harbour Water
  const waterMat = new THREE.MeshLambertMaterial({ color: isNight ? 0x06192e : 0x156d9c });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -3.2;
  scene.add(water);

  if (def.id === 'tst' || def.id === 'central') {
    const land = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1200),
      new THREE.MeshLambertMaterial({ color: isNight ? 0x121722 : 0x454d59 })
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
    indices.push(a, b, c, b, d, c);
  }

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPositions, 3));
  deckGeo.setIndex(indices);
  deckGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(deckGeo, new THREE.MeshLambertMaterial({ color: 0x8b95a5, side: THREE.DoubleSide })));

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(roadGeo, new THREE.MeshLambertMaterial({ color: isNight ? 0x1b2028 : 0x2a303a, side: THREE.DoubleSide })));

  // 3. Guardrails, 3-Lane Markings, Streetlamps & Viaduct Piers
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

    if (i % 2 === 0) {
      const laneOffset = roadHalfWidth / 3;
      [-laneOffset, laneOffset].forEach(off => {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, segLen * 0.58), dashMat);
        dash.position.set(p.x + r.x * off, 0.05, p.z + r.z * off);
        dash.rotation.y = ang;
        scene.add(dash);
      });
    }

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

  function addHighwaySign(frac, line1, line2, bg, border, txt) {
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
      new THREE.BoxGeometry(12.2, 3.3, 0.45),
      makeSignMaterial(bg || '#0a7d4f', border || '#ffffff', line1, line2, txt || '#ffffff')
    );
    board.position.set(0, 8.2, 0);
    g.add(board);
    scene.add(g);
  }

  function makeTexturedTower(w, h, d, facadeMat) {
    const mats = [facadeMat, facadeMat, matRoof, matRoof, facadeMat, facadeMat];
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    m.position.y = h / 2;
    return m;
  }

  function makeICC(x, z) {
    const g = new THREE.Group();
    const base = makeTexturedTower(34, 150, 34, matGlassBlue);
    g.add(base);
    const upper = makeTexturedTower(28, 70, 28, matGlassBlue);
    upper.position.y = 185;
    g.add(upper);
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(30, 6, 30),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    crown.position.y = 222;
    g.add(crown);
    safePlace(g, x, 0, z, 34);
  }

  function makeStarFerry(x, z, rotY) {
    if (!isClearOfRoad(x, z, 20)) return;
    const f = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.2, 18), new THREE.MeshLambertMaterial({ color: 0x0a7d4f }));
    hull.position.y = -1.8;
    f.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.6, 14.5), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    deck.position.y = 0.5;
    f.add(deck);
    const cabinGlow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.0, 12.0), new THREE.MeshBasicMaterial({ color: 0xffe680 }));
    cabinGlow.position.y = 0.6;
    f.add(cabinGlow);
    f.position.set(x, 0, z);
    f.rotation.y = rotY;
    scene.add(f);
  }

  function makeHill(r, h, x, z) {
    if (!isClearOfRoad(x, z, r + roadHalfWidth + 14)) return;
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 7),
      new THREE.MeshLambertMaterial({ color: isNight ? 0x0f2420 : 0x2b6e44 })
    );
    hill.position.set(x, h / 2 - 3, z);
    scene.add(hill);
  }

  // ===== TRACK-SPECIFIC UPGRADED LANDMARKS =====
  if (def.id === 'iec') {
    addHighwaySign(0.13, '鰂魚涌 QUARRY BAY', '太古城 TAI KOO SHING');
    addHighwaySign(0.45, '柴灣 CHAI WAN', '東區海底隧道 EHC');
    addHighwaySign(0.78, '銅鑼灣 CAUSEWAY BAY', '中環 CENTRAL');

    // 1. Iconic U-Shaped Quarry Bay "Monster Building" right beside the straightaway
    const mb = new THREE.Group();
    const backWing = makeTexturedTower(56, 62, 12, matMonsterA);
    backWing.position.set(0, 31, -20);
    mb.add(backWing);
    const leftWing = makeTexturedTower(14, 58, 36, matMonsterB);
    leftWing.position.set(-21, 29, 2);
    mb.add(leftWing);
    const rightWing = makeTexturedTower(14, 58, 36, matMonsterA);
    rightWing.position.set(21, 29, 2);
    mb.add(rightWing);
    safePlace(mb, 185, 0, -40, 20);

    // 2. Towering Kowloon / ICC Skyline across Victoria Harbour
    makeICC(200, 620);
    [
      [75, 135, 595], [135, 160, 610], [268, 145, 615], [335, 125, 600], [395, 105, 585]
    ].forEach(([kx, kh, kz], idx) => {
      safePlace(makeTexturedTower(26, kh, 26, idx % 2 === 0 ? matGlassBlue : matResCool), kx, 0, kz, 30);
    });

    // Lion Rock ridge behind Kowloon
    makeHill(135, 155, 220, 790);
    makeHill(110, 120, 360, 770);
    makeHill(100, 110, 60, 760);

    makeStarFerry(180, 260, 0.4);
    makeStarFerry(290, 330, -0.7);
    makeStarFerry(60, 310, 1.1);

    // Close-up North Point & Tai Koo Shing residential towers on HK Island side
    for (let i = 0; i < N; i += 10) {
      const p = pts[i];
      const r = rights[i];
      const bx = p.x - r.x * (roadHalfWidth + 22);
      const bz = p.z - r.z * (roadHalfWidth + 22);
      safePlace(makeTexturedTower(18, 46 + (i % 4) * 18, 18, i % 20 === 0 ? matResWarm : matResCool), bx, 0, bz, roadHalfWidth + 14);
    }

  } else if (def.id === 'tko') {
    addHighwaySign(0.12, '將軍澳跨灣連接路', 'TKO CROSS BAY LINK');
    addHighwaySign(0.68, '將藍隧道', 'TKO–LAM TIN TUNNEL');

    // 1. Gleaming White Twin-Arch "Butterfly" Bridge cleanly OVER the road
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
        const rib = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 5.8), whiteMat);
        rib.position.set(px + r.x * side * (archH * 0.16), archH, pz + r.z * side * (archH * 0.16));
        rib.rotation.y = ang;
        scene.add(rib);

        if (k % 2 === 0) {
          const cable = new THREE.Mesh(new THREE.BoxGeometry(0.28, archH, 0.28), whiteMat);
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

    // 2. TKO-Lam Tin Tunnel Portal with glowing interior strip
    const tun = sampleAt(totalLength * 0.80);
    const portal = new THREE.Group();
    portal.position.copy(tun.pos);
    portal.rotation.y = Math.atan2(tun.tan.x, tun.tan.z);
    const concMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    [-1, 1].forEach(side => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 11.5, 22), concMat);
      wall.position.set(side * (roadHalfWidth + 2.5), 5.75, 0);
      portal.add(wall);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry((roadHalfWidth + 4.2) * 2, 2.6, 22), concMat);
    roof.position.set(0, 11.6, 0);
    portal.add(roof);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 20), new THREE.MeshBasicMaterial({ color: 0xffe680 }));
    strip.position.set(0, 10.1, 0);
    portal.add(strip);
    scene.add(portal);

    // 3. LOHAS Park Waterfront Residential Towers
    for (let i = 0; i < 9; i++) {
      safePlace(
        makeTexturedTower(20, 82 + (i % 3) * 20, 20, i % 2 === 0 ? matResCool : matGlassBlue),
        355 + i * 24, 0, 530 - i * 18, 24
      );
    }
    makeStarFerry(140, 260, 0.8);
    makeStarFerry(240, 180, -0.5);
    makeHill(95, 110, -230, 320);
    makeHill(85, 95, -200, 110);

  } else if (def.id === 'tst') {
    // 1. Dense Nathan Road Overhanging Cantonese Neon Signs!
    const neonSigns = [
      ['#ff2e93', '茶餐廳', 'CAFE'],
      ['#00e5ff', '海鮮酒家', 'SEAFOOD'],
      ['#ffcc33', '押', 'PAWN'],
      ['#38ef7d', '賓館', 'HOTEL'],
      ['#ff5722', '燒臘大王', 'BBQ'],
      ['#c084fc', '藥房', 'PHARMACY']
    ];
    for (let i = 4; i < 84; i += 6) {
      const p = pts[i];
      const r = rights[i];
      const ang = Math.atan2(tangents[i].x, tangents[i].z);
      const side = (i % 12 === 4) ? 1 : -1;
      const [col, t1, t2] = neonSigns[(i / 6) % neonSigns.length | 0];
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 3.0, 0.55),
        makeSignMaterial('#0f172a', col, t1, t2, col)
      );
      sign.position.set(p.x + r.x * side * (roadHalfWidth - 1.5), 7.6 + (i % 3) * 1.1, p.z + r.z * side * (roadHalfWidth - 1.5));
      sign.rotation.y = ang;
      scene.add(sign);
    }

    // 2. Temple Street Traditional Red/Gold Archway
    addHighwaySign(0.24, '廟街 TEMPLE ST', '佐敦 JORDAN', '#991b1b', '#ffcc33', '#ffcc33');

    // 3. TST Clock Tower (red brick + white clock face + spire)
    const clock = new THREE.Group();
    const brick = new THREE.Mesh(new THREE.BoxGeometry(7, 30, 7), new THREE.MeshLambertMaterial({ color: 0xa63a2b }));
    brick.position.y = 15;
    clock.add(brick);
    const dial = new THREE.Mesh(new THREE.BoxGeometry(7.3, 3.6, 3.6), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
    dial.position.y = 25;
    clock.add(dial);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.8, 12, 4), new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
    spire.position.y = 36;
    clock.add(spire);
    safePlace(clock, -168, 0, 250, 20);

    // 4. Space Museum Geodesic Dome
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0xe6dac3 })
    );
    safePlace(dome, -182, 0, 140, 24);

    // 5. West Kowloon M+ & ICC
    const matMPlus = makeFacadeMaterial('mplus', isNight);
    safePlace(makeTexturedTower(46, 30, 12, matMPlus), -35, 0, 520, 24);
    makeICC(-115, 520);

    // 6. Close-up Textured Tong Lau along both sides of Nathan Rd
    for (let i = 0; i < N; i += 8) {
      const p = pts[i];
      const r = rights[i];
      [-1, 1].forEach(side => {
        const bx = p.x + r.x * side * (roadHalfWidth + 17);
        const bz = p.z + r.z * side * (roadHalfWidth + 17);
        safePlace(
          makeTexturedTower(15, 28 + (i % 4) * 12, 15, side === 1 ? matMonsterA : matResWarm),
          bx, 0, bz, roadHalfWidth + 11
        );
      });
    }

  } else if (def.id === 'central') {
    addHighwaySign(0.24, '灣仔 WAN CHAI', '會展 HKCEC');
    addHighwaySign(0.52, '銅鑼灣 CAUSEWAY BAY', '維多利亞公園');

    // 1. Bank of China Tower (stepped prisms + diagonal X-frame texture + twin spires)
    const matBOC = makeFacadeMaterial('boc', isNight);
    const boc = new THREE.Group();
    const b1 = makeTexturedTower(22, 150, 22, matBOC);
    boc.add(b1);
    const b2 = makeTexturedTower(14, 105, 14, matBOC);
    b2.position.set(10, 52.5, 6);
    boc.add(b2);
    const frameMat = new THREE.MeshBasicMaterial({ color: 0xe2f1ff });
    [-4, 4].forEach(sx => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 36, 6), frameMat);
      ant.position.set(sx, 168, 0);
      boc.add(ant);
    });
    safePlace(boc, 80, 0, -42, 22);

    // 2. HSBC Main Building (textured glass + external steel exoskeleton)
    const hsbc = new THREE.Group();
    const hBody = makeTexturedTower(30, 88, 18, matGlassBlue);
    hsbc.add(hBody);
    const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    [-12, 0, 12].forEach(ox => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(2.2, 92, 20), steelMat);
      col.position.set(ox, 46, 0);
      hsbc.add(col);
    });
    safePlace(hsbc, 12, 0, -40, 22);

    // 3. IFC Two
    makeICC(-82, -45);

    // 4. HKCEC Curved Wing Roof + Golden Bauhinia
    const hkcec = new THREE.Mesh(
      new THREE.CylinderGeometry(22, 22, 44, 14, 1, false, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: 0xdbeafe })
    );
    hkcec.rotation.z = Math.PI / 2;
    safePlace(hkcec, 430, 2, 230, 28);

    const bauhinia = new THREE.Mesh(
      new THREE.OctahedronGeometry(7.0, 0),
      new THREE.MeshBasicMaterial({ color: 0xffcc00 })
    );
    safePlace(bauhinia, 420, 8, 175, 18);

    // 5. Causeway Bay SOGO Glowing Facade
    const matSogo = makeFacadeMaterial('sogo', isNight);
    safePlace(makeTexturedTower(26, 44, 18, matSogo), 245, 0, 440, 22);

    // 6. Central Overhead Footbridges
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

    // 7. Close-up Textured City Skyscrapers
    for (let i = 0; i < N; i += 10) {
      const p = pts[i];
      const r = rights[i];
      const bx = p.x + r.x * (roadHalfWidth + 18);
      const bz = p.z + r.z * (roadHalfWidth + 18);
      safePlace(
        makeTexturedTower(16, 42 + (i % 5) * 18, 16, i % 20 === 0 ? matGlassBlue : matResCool),
        bx, 0, bz, roadHalfWidth + 12
      );
    }

    // 8. 3 Live Solid Ding Ding Trams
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
