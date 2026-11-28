// HK Retro Racer (v09) — Auto-Scaled Fair Checkpoint Timers, Solid Collisions & Overtaking AI

(function () {
  const STORAGE_UNLOCK = 'hk_racer_v07_unlocked';
  const STORAGE_LB = 'hk_racer_v07_lb';
  const TOTAL_LAPS = 2;

  // Update title to v09 automatically
  document.title = 'HK Retro Racer (v09)';
  const h1 = document.querySelector('.title-block h1');
  if (h1) h1.textContent = 'HK RETRO RACER (v09)';

  // ===== STATE =====
  let selectedTrackId = window.HK_TRACKS[0].id;
  let selectedVehicleId = window.HK_VEHICLES[0].id;
  let timeMode = 'auto';
  let unlockedCount = Math.max(1, parseInt(localStorage.getItem(STORAGE_UNLOCK) || '1', 10));

  let isRacing = false;
  let racePhase = 'menu'; // menu | countdown | racing | finished
  let countdownTimer = 0;
  let raceTime = 0;
  let checkpointTimer = 45;
  let lastCheckpointIndex = 0;
  let nextTrackIdToPlay = null;
  let bannerTimeout = null;

  const keys = { left: false, right: false, gas: false, brake: false };
  let autoGas = false;

  let renderer, scene, camera;
  let trackData = null;
  let trackSceneObjs = null;
  let racers = [];
  let playerRacer = null;
  let lastFrameTime = 0;
  let camHeading = 0;

  // Garage Three.js
  let garageRenderer, garageScene, garageCam, garageMesh;

  const $ = id => document.getElementById(id);
  const canvas = $('game-canvas');
  const radarCanvas = $('radar-canvas');
  const radarCtx = radarCanvas.getContext('2d');

  // ===== SKY & TIME OF DAY =====
  function getSkyPreset() {
    let mode = timeMode;
    if (mode === 'auto') {
      const h = new Date().getHours();
      if (h >= 6 && h < 16) mode = 'morning';
      else if (h >= 16 && h < 19) mode = 'sunset';
      else mode = 'night';
    }
    if (mode === 'morning') {
      return { sky: 0x6db8f7, fog: 0x9bd2fa, amb: 0xffffff, ambInt: 0.82, sun: 0xfff8e7, sunInt: 0.98, isNight: false };
    }
    if (mode === 'sunset') {
      return { sky: 0xd96b43, fog: 0xc86452, amb: 0xffccb3, ambInt: 0.66, sun: 0xff9f43, sunInt: 0.92, isNight: false };
    }
    return { sky: 0x081124, fog: 0x0d1b36, amb: 0x5c7899, ambInt: 0.6, sun: 0x82ccdd, sunInt: 0.72, isNight: true };
  }

  // ===== LEADERBOARD HELPERS =====
  function getLeaderboard(trackId) {
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_LB) || '{}');
      return Array.isArray(all[trackId]) ? all[trackId] : [];
    } catch { return []; }
  }

  function saveLeaderboardScore(trackId, name, vehicleName, timeSec) {
    let all = {};
    try { all = JSON.parse(localStorage.getItem(STORAGE_LB) || '{}'); } catch {}
    const list = Array.isArray(all[trackId]) ? all[trackId] : [];
    list.push({ name: (name || 'HKG').toUpperCase().slice(0, 3), vehicle: vehicleName, time: timeSec });
    list.sort((a, b) => a.time - b.time);
    all[trackId] = list.slice(0, 5);
    localStorage.setItem(STORAGE_LB, JSON.stringify(all));
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(2).padStart(5, '0');
    return `${m}:${s}`;
  }

  function flashBanner(text, color) {
    const el = $('countdown');
    if (bannerTimeout) clearTimeout(bannerTimeout);
    el.style.display = 'block';
    el.style.color = color || '#38ef7d';
    el.textContent = text;
    bannerTimeout = setTimeout(() => {
      if (racePhase === 'racing') el.style.display = 'none';
      el.style.color = '#ffcc33';
    }, 900);
  }

  // ===== MENU & GARAGE UI =====
  function initGarage() {
    const box = $('garage-preview');
    garageRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    garageRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    garageRenderer.setSize(box.clientWidth || 300, box.clientHeight || 165);
    box.innerHTML = '';
    box.appendChild(garageRenderer.domElement);

    garageScene = new THREE.Scene();
    garageCam = new THREE.PerspectiveCamera(42, (box.clientWidth || 300) / (box.clientHeight || 165), 0.1, 100);
    garageCam.position.set(5.6, 3.3, 6.2);
    garageCam.lookAt(0, 1.1, 0);

    garageScene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dl = new THREE.DirectionalLight(0xfff4d6, 0.9);
    dl.position.set(5, 9, 6);
    garageScene.add(dl);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.2, 24),
      new THREE.MeshLambertMaterial({ color: 0x162447 })
    );
    floor.position.y = -0.1;
    garageScene.add(floor);

    updateGarageVehicle();
  }

  function updateGarageVehicle() {
    if (garageMesh) garageScene.remove(garageMesh);
    garageMesh = window.createVehicleMesh(selectedVehicleId);
    garageScene.add(garageMesh);

    const v = window.getVehicleById(selectedVehicleId);
    $('stat-speed').style.width = `${v.speedStat}%`;
    $('val-speed').textContent = v.speedStat;
    $('stat-accel').style.width = `${v.accelStat}%`;
    $('val-accel').textContent = v.accelStat;
    $('stat-handle').style.width = `${v.handleStat}%`;
    $('val-handle').textContent = v.handleStat;
    $('veh-note').textContent = `${v.name} (${v.zh}) — ${v.note}`;
  }

  function renderTrackList() {
    const wrap = $('track-list');
    wrap.innerHTML = '';
    window.HK_TRACKS.forEach((tr, idx) => {
      const locked = idx >= unlockedCount;
      const best = getLeaderboard(tr.id)[0];
      const div = document.createElement('div');
      div.className = `track-card${tr.id === selectedTrackId ? ' selected' : ''}${locked ? ' locked' : ''}`;
      div.innerHTML = `
        <div class="track-top">
          <span class="stars">${tr.starText}</span>
          <span>${locked ? '🔒 LOCKED' : 'UNLOCKED'}</span>
        </div>
        <div class="track-name">${tr.name}</div>
        <div class="track-sub">${tr.subtitle}</div>
        <div class="track-best">${best ? `Best: ${formatTime(best.time)} (${best.name})` : 'No record yet'}</div>
      `;
      div.onclick = () => {
        if (locked) return;
        selectedTrackId = tr.id;
        renderTrackList();
      };
      wrap.appendChild(div);
    });
  }

  function renderVehicleStrip() {
    const wrap = $('vehicle-strip');
    wrap.innerHTML = '';
    window.HK_VEHICLES.forEach(v => {
      const btn = document.createElement('button');
      btn.className = `veh-chip${v.id === selectedVehicleId ? ' selected' : ''}`;
      btn.textContent = `${v.shortName} (${v.zh})`;
      btn.onclick = () => {
        selectedVehicleId = v.id;
        renderVehicleStrip();
        updateGarageVehicle();
      };
      wrap.appendChild(btn);
    });
  }

  // ===== TRACK PROJECTION =====
  function projectToTrack(x, z, hintIdx) {
    const pts = trackData.pts;
    const N = pts.length;
    let bestIdx = hintIdx;
    let bestDistSq = Infinity;

    for (let offset = -20; offset <= 20; offset++) {
      const i = (hintIdx + offset + N) % N;
      const dx = x - pts[i].x;
      const dz = z - pts[i].z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }

    const p = pts[bestIdx];
    const tan = trackData.tangents[bestIdx];
    const right = trackData.rights[bestIdx];
    const relX = x - p.x;
    const relZ = z - p.z;

    const along = relX * tan.x + relZ * tan.z;
    const lat = relX * right.x + relZ * right.z;
    const segLen = trackData.totalLength / N;
    const localS = ((bestIdx * segLen + along) % trackData.totalLength + trackData.totalLength) % trackData.totalLength;

    return { segIdx: bestIdx, localS, lat, pos: p, tan, right, t: localS / trackData.totalLength };
  }

  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // ===== RACE SETUP =====
  function initRenderer() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    handleResize();
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (renderer) renderer.setSize(w, h, false);
    if (camera) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || w < 820;
    document.body.classList.toggle('touch-mode', isTouch);

    if (garageRenderer) {
      const box = $('garage-preview');
      if (box && box.clientWidth > 0) {
        garageRenderer.setSize(box.clientWidth, box.clientHeight);
        garageCam.aspect = box.clientWidth / box.clientHeight;
        garageCam.updateProjectionMatrix();
      }
    }
  }

  function startRace() {
    const trackDef = window.HK_TRACKS.find(t => t.id === selectedTrackId) || window.HK_TRACKS[0];
    const preset = getSkyPreset();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(preset.sky);
    scene.fog = new THREE.Fog(preset.fog, 420, 1650);

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 2200);

    scene.add(new THREE.AmbientLight(preset.amb, preset.ambInt));
    const sun = new THREE.DirectionalLight(preset.sun, preset.sunInt);
    sun.position.set(160, 260, 140);
    scene.add(sun);

    trackData = window.buildTrackData(trackDef);
    trackSceneObjs = window.buildTrackScene(scene, trackData, preset.isNight);

    racers = [];
    const aiPool = window.HK_VEHICLES.filter(v => v.id !== selectedVehicleId);
    const gridVehicles = [];
    for (let i = 0; i < 7; i++) gridVehicles.push(aiPool[i % aiPool.length]);
    gridVehicles.push(window.getVehicleById(selectedVehicleId)); // Player = P8

    const N = trackData.pts.length;
    for (let i = 0; i < 8; i++) {
      const v = gridVehicles[i];
      const isPlayer = (i === 7);
      const row = Math.floor(i / 2);
      const col = i % 2;
      const startS = -8 - row * 10.5 - (col * 3.5);
      const startLat = col === 0 ? -3.0 : 3.0;

      const sp = trackData.sampleAt(startS);
      const wx = sp.pos.x + sp.right.x * startLat;
      const wz = sp.pos.z + sp.right.z * startLat;
      const heading = Math.atan2(sp.tan.x, sp.tan.z);
      const wrappedLocalS = ((startS % trackData.totalLength) + trackData.totalLength) % trackData.totalLength;
      const startSegIdx = Math.floor((wrappedLocalS / trackData.totalLength) * N) % N;

      const mesh = window.createVehicleMesh(v.id);
      mesh.position.set(wx, 0.05, wz);
      mesh.rotation.y = heading;
      scene.add(mesh);

      const r = {
        isPlayer,
        vehicle: v,
        mesh,
        s: startS,
        lap: -1,
        segIdx: startSegIdx,
        lat: startLat,
        worldX: wx,
        worldZ: wz,
        heading,
        speed: 0,
        latVel: 0,
        wobble: 0,
        sample: sp,
        preferredLane: startLat + (Math.random() - 0.5) * 1.1,
        aiSkill: trackDef.aiPace * (0.94 + (7 - i) * 0.014),
        finished: false
      };
      racers.push(r);
      if (isPlayer) {
        playerRacer = r;
        camHeading = heading;
      }
    }

    isRacing = true;
    racePhase = 'countdown';
    countdownTimer = 3.2;
    raceTime = 0;
    // Auto-scale starting checkpoint timer to actual track length so longer circuits are always fair
    checkpointTimer = Math.max(42, Math.round(trackData.totalLength / 42));
    lastCheckpointIndex = 0;
    nextTrackIdToPlay = null;

    $('menu-overlay').classList.add('hidden');
    $('finish-modal').classList.remove('open');
    $('hud').classList.add('active');
    $('hud-veh').textContent = playerRacer.vehicle.shortName;
    $('countdown').style.display = 'block';
    $('countdown').style.color = '#ffcc33';
    $('countdown').textContent = '3';
  }

  // ===== PHYSICS & AI STEP =====
  function stepRace(dt) {
    if (racePhase === 'countdown') {
      countdownTimer -= dt;
      const lights = trackSceneObjs.startLights;
      if (countdownTimer > 2.1) {
        $('countdown').textContent = '3';
        lights[0].color.setHex(0xff2e44);
      } else if (countdownTimer > 1.1) {
        $('countdown').textContent = '2';
        lights[0].color.setHex(0xff2e44);
        lights[1].color.setHex(0xff2e44);
      } else if (countdownTimer > 0.1) {
        $('countdown').textContent = '1';
        lights[0].color.setHex(0xff2e44);
        lights[1].color.setHex(0xff2e44);
        lights[2].color.setHex(0xff2e44);
      } else {
        racePhase = 'racing';
        $('countdown').textContent = 'GO!';
        lights.forEach(l => l.color.setHex(0x2ecc71));
        setTimeout(() => { if (racePhase === 'racing') $('countdown').style.display = 'none'; }, 750);
      }
      updateCamera(dt);
      return;
    }

    if (racePhase !== 'racing') {
      updateCamera(dt);
      return;
    }

    raceTime += dt;
    checkpointTimer -= dt;

    // Move live Ding Ding Trams
    const trams = trackSceneObjs.trams;
    trams.forEach(tr => {
      tr.s = (tr.s + tr.speed * dt) % trackData.totalLength;
      const sp = trackData.sampleAt(tr.s);
      tr.worldX = sp.pos.x + sp.right.x * tr.lat;
      tr.worldZ = sp.pos.z + sp.right.z * tr.lat;
      tr.mesh.position.set(tr.worldX, 0.05, tr.worldZ);
      tr.mesh.rotation.y = Math.atan2(sp.tan.x, sp.tan.z);
    });

    const maxLat = trackData.roadHalfWidth - 1.3;
    const N = trackData.pts.length;

    // 1. PLAYER: TRUE FREE-STEERING PHYSICS
    {
      const r = playerRacer;
      const v = r.vehicle;
      const throttle = (keys.gas || autoGas) ? 1 : 0;
      const brake = keys.brake ? 1 : 0;
      let steer = 0;
      if (keys.left) steer += 1;
      if (keys.right) steer -= 1;

      if (throttle > 0) r.speed += v.accel * throttle * dt;
      else r.speed -= 10.5 * dt;
      if (brake > 0) r.speed -= 44 * brake * dt;
      r.speed = Math.max(0, Math.min(v.maxSpeed, r.speed));

      if (r.speed > 0.4) {
        const speedRatio = Math.min(1, r.speed / 18);
        const highSpeedDamp = 1 - 0.25 * (r.speed / v.maxSpeed);
        r.heading += steer * (v.turnRate * 0.72) * speedRatio * highSpeedDamp * dt;
        if (steer !== 0) r.speed *= (1 - 0.08 * dt);
      }

      r.worldX += Math.sin(r.heading) * r.speed * dt;
      r.worldZ += Math.cos(r.heading) * r.speed * dt;
      r.wobble *= Math.pow(0.02, dt);

      const prevSeg = r.segIdx;
      const proj = projectToTrack(r.worldX, r.worldZ, r.segIdx);
      if (prevSeg > N * 0.75 && proj.segIdx < N * 0.25) r.lap += 1;
      else if (prevSeg < N * 0.25 && proj.segIdx > N * 0.75) r.lap -= 1;

      r.segIdx = proj.segIdx;
      r.lat = proj.lat;
      r.s = r.lap * trackData.totalLength + proj.localS;
      r.sample = proj;

      if (Math.abs(r.lat) > maxLat) {
        const side = Math.sign(r.lat);
        const clampedLat = side * maxLat;
        const pushBack = r.lat - clampedLat;
        r.worldX -= proj.right.x * pushBack;
        r.worldZ -= proj.right.z * pushBack;
        r.lat = clampedLat;

        const roadYaw = Math.atan2(proj.tan.x, proj.tan.z);
        const diff = angleDiff(roadYaw, r.heading);
        r.heading += diff * Math.min(1, dt * 6.5);
        r.speed *= (Math.abs(diff) > 0.35) ? 0.76 : 0.93;
        r.wobble = -side * 0.14;
      }
    }

    // 2. AI RIVALS: Competitive pace + active overtaking
    racers.forEach(r => {
      if (r.isPlayer) return;
      const v = r.vehicle;
      const lookAhead = trackData.sampleAt(r.s + 26);
      const cornerSharpness = Math.abs(lookAhead.curv);
      const targetSpeed = v.maxSpeed * r.aiSkill * (cornerSharpness > 0.055 ? 0.78 : (cornerSharpness > 0.03 ? 0.90 : 1.0));

      if (r.speed < targetSpeed) r.speed += v.accel * 1.05 * dt;
      else r.speed -= 20 * dt;
      r.speed = Math.max(0, Math.min(v.maxSpeed * 1.03, r.speed));

      let desiredLane = r.preferredLane;

      racers.forEach(other => {
        if (other === r) return;
        const ds = other.s - r.s;
        if (ds > 1 && ds < 36 && other.speed < r.speed + 2 && Math.abs(other.lat - r.lat) < 3.4) {
          desiredLane = (other.lat >= 0) ? Math.max(-maxLat + 1.2, other.lat - 4.2) : Math.min(maxLat - 1.2, other.lat + 4.2);
        }
      });

      trams.forEach(tr => {
        const ds = ((tr.s - r.s) + trackData.totalLength) % trackData.totalLength;
        if (ds > 2 && ds < 42 && Math.abs(tr.lat - r.lat) < 3.2) {
          desiredLane = tr.lat > 0 ? -3.6 : 3.6;
        }
      });

      const latErr = desiredLane - r.lat;
      r.latVel += (Math.max(-1, Math.min(1, latErr * 0.65)) * v.turnRate * 7.5 - r.latVel * 4.5) * dt;
      r.lat = Math.max(-maxLat, Math.min(maxLat, r.lat + r.latVel * dt));
      r.s += r.speed * dt;
      r.wobble *= Math.pow(0.02, dt);

      const sp = trackData.sampleAt(r.s);
      r.sample = sp;
      r.worldX = sp.pos.x + sp.right.x * r.lat;
      r.worldZ = sp.pos.z + sp.right.z * r.lat;
      r.heading = Math.atan2(sp.tan.x, sp.tan.z);

      if (!r.finished && r.s >= trackData.totalLength * TOTAL_LAPS) {
        r.finished = true;
      }
    });

    // 3. SOLID NON-PHASING CAR-TO-CAR COLLISIONS
    for (let i = 0; i < racers.length; i++) {
      for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i];
        const b = racers[j];
        const ds = a.s - b.s;
        const dl = a.lat - b.lat;
        const minL = (a.vehicle.length + b.vehicle.length) * 0.52;
        const minW = (a.vehicle.width + b.vehicle.width) * 0.52;

        if (Math.abs(ds) < minL && Math.abs(dl) < minW) {
          const totalMass = a.vehicle.mass + b.vehicle.mass;
          const aShare = b.vehicle.mass / totalMass;
          const bShare = a.vehicle.mass / totalMass;

          const penL = minL - Math.abs(ds);
          const penW = minW - Math.abs(dl);

          if (penL < penW * 1.15) {
            const dirS = ds >= 0 ? 1 : -1;
            const pushS = penL + 0.18;

            if (a.isPlayer) {
              a.worldX += a.sample.tan.x * dirS * pushS * aShare;
              a.worldZ += a.sample.tan.z * dirS * pushS * aShare;
              a.s += dirS * pushS * aShare;
            } else {
              a.s += dirS * pushS * aShare;
            }
            if (b.isPlayer) {
              b.worldX -= b.sample.tan.x * dirS * pushS * bShare;
              b.worldZ -= b.sample.tan.z * dirS * pushS * bShare;
              b.s -= dirS * pushS * bShare;
            } else {
              b.s -= dirS * pushS * bShare;
            }

            const rear = ds < 0 ? a : b;
            const front = ds < 0 ? b : a;
            if (rear.speed > front.speed) {
              const relSpeed = rear.speed - front.speed;
              rear.speed = Math.max(4, front.speed * 0.72 - relSpeed * 0.25);
              front.speed = Math.min(front.vehicle.maxSpeed, front.speed + relSpeed * 0.18);
            } else {
              rear.speed *= 0.78;
            }
            rear.wobble = (Math.random() > 0.5 ? 1 : -1) * 0.18;
            front.wobble = -rear.wobble * 0.6;
          } else {
            const dirL = dl >= 0 ? 1 : -1;
            const pushL = penW + 0.18;

            if (a.isPlayer) {
              a.worldX += a.sample.right.x * dirL * pushL * aShare;
              a.worldZ += a.sample.right.z * dirL * pushL * aShare;
              a.lat = Math.max(-maxLat, Math.min(maxLat, a.lat + dirL * pushL * aShare));
            } else {
              a.lat = Math.max(-maxLat, Math.min(maxLat, a.lat + dirL * pushL * aShare));
              a.latVel += dirL * 5 * aShare;
            }
            if (b.isPlayer) {
              b.worldX -= b.sample.right.x * dirL * pushL * bShare;
              b.worldZ -= b.sample.right.z * dirL * pushL * bShare;
              b.lat = Math.max(-maxLat, Math.min(maxLat, b.lat - dirL * pushL * bShare));
            } else {
              b.lat = Math.max(-maxLat, Math.min(maxLat, b.lat - dirL * pushL * bShare));
              b.latVel -= dirL * 5 * bShare;
            }

            a.speed *= (1 - 0.14 * aShare);
            b.speed *= (1 - 0.14 * bShare);
            a.wobble = dirL * 0.16;
            b.wobble = -dirL * 0.16;
          }
        }
      }
    }

    // 4. SOLID DING DING TRAM COLLISIONS
    racers.forEach(r => {
      trams.forEach(tr => {
        const localS = ((r.s % trackData.totalLength) + trackData.totalLength) % trackData.totalLength;
        let ds = localS - tr.s;
        if (ds > trackData.totalLength * 0.5) ds -= trackData.totalLength;
        if (ds < -trackData.totalLength * 0.5) ds += trackData.totalLength;
        const dl = r.lat - tr.lat;
        const minL = r.vehicle.length * 0.5 + tr.halfL;
        const minW = r.vehicle.width * 0.5 + tr.halfW;

        if (Math.abs(ds) < minL && Math.abs(dl) < minW) {
          const dirL = dl >= 0 ? 1 : -1;
          const pushL = (minW - Math.abs(dl)) + 0.45;
          if (r.isPlayer) {
            r.worldX += r.sample.right.x * dirL * pushL;
            r.worldZ += r.sample.right.z * dirL * pushL;
          }
          r.lat = Math.max(-maxLat, Math.min(maxLat, r.lat + dirL * pushL));
          r.speed *= 0.35;
          r.wobble = dirL * 0.35;
        }
      });

      if (!r.isPlayer) {
        const sp = trackData.sampleAt(r.s);
        r.worldX = sp.pos.x + sp.right.x * r.lat;
        r.worldZ = sp.pos.z + sp.right.z * r.lat;
      }
      r.mesh.position.set(r.worldX, 0.05, r.worldZ);
      r.mesh.rotation.y = r.heading + r.wobble;
    });

    // 5. AUTO-SCALED CHECKPOINTS & FINISH
    const cpLen = trackData.totalLength / 3;
    const currentCp = Math.floor(Math.max(0, playerRacer.s) / cpLen);
    if (currentCp > lastCheckpointIndex) {
      lastCheckpointIndex = currentCp;
      const cpBonus = Math.max(22, Math.round(cpLen / 25));
      checkpointTimer = Math.min(60, checkpointTimer + cpBonus);
      if (playerRacer.s < trackData.totalLength * TOTAL_LAPS) {
        flashBanner(`+${cpBonus}s CHECKPOINT!`, '#38ef7d');
      }
    }

    if (playerRacer.s >= trackData.totalLength * TOTAL_LAPS) {
      finishRace(true);
    } else if (checkpointTimer <= 0) {
      checkpointTimer = 0;
      finishRace(false);
    }

    updateCamera(dt);
    updateHUD();
  }

  function updateCamera(dt) {
    if (!playerRacer || !camera) return;
    const isPortrait = window.innerHeight > window.innerWidth;
    const camH = playerRacer.vehicle.camHeight + (isPortrait ? 1.55 : 0);
    const camDist = isPortrait ? 10.6 : 9.4;

    camHeading += angleDiff(playerRacer.heading, camHeading) * Math.min(1, dt * 6.5);
    const fx = Math.sin(camHeading);
    const fz = Math.cos(camHeading);

    const targetX = playerRacer.worldX - fx * camDist;
    const targetZ = playerRacer.worldZ - fz * camDist;

    camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 10);
    camera.position.y += (camH - camera.position.y) * Math.min(1, dt * 10);
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 10);

    camera.lookAt(playerRacer.worldX + fx * 18, 1.8, playerRacer.worldZ + fz * 18);
  }

  // ===== HUD & HEADING-UP RADAR =====
  function updateHUD() {
    const sorted = [...racers].sort((a, b) => b.s - a.s);
    const pos = sorted.indexOf(playerRacer) + 1;
    const lap = Math.min(TOTAL_LAPS, Math.floor(Math.max(0, playerRacer.s) / trackData.totalLength) + 1);
    const prog = Math.min(100, Math.max(0, Math.round((playerRacer.s / (trackData.totalLength * TOTAL_LAPS)) * 100)));

    $('hud-pos').textContent = `${pos}/8`;
    $('hud-timer').textContent = checkpointTimer.toFixed(1);
    $('hud-timer').classList.toggle('low', checkpointTimer < 8);
    $('hud-lap').textContent = `${lap}/${TOTAL_LAPS}`;

    const kmh = Math.round(playerRacer.speed * 3.1);
    $('hud-speed').textContent = `${kmh} KM/H`;
    $('rpm-fill').style.width = `${Math.min(100, (playerRacer.speed / playerRacer.vehicle.maxSpeed) * 100)}%`;
    $('hud-prog').textContent = `${prog}%`;

    const t = playerRacer.sample.t;
    const districts = trackData.def.districts;
    let dName = districts[0].name;
    for (let i = districts.length - 1; i >= 0; i--) {
      if (t >= districts[i].t) { dName = districts[i].name; break; }
    }
    $('district-text').textContent = dName;

    const ahead = trackData.sampleAt(playerRacer.s + 40);
    const pill = $('info-pill');
    if (ahead.curv > 0.045) {
      $('corner-text').textContent = '⚠ SHARP RIGHT';
      pill.classList.add('warn');
    } else if (ahead.curv < -0.045) {
      $('corner-text').textContent = '⚠ SHARP LEFT';
      pill.classList.add('warn');
    } else if (ahead.curv > 0.022) {
      $('corner-text').textContent = 'CURVE RIGHT';
      pill.classList.remove('warn');
    } else if (ahead.curv < -0.022) {
      $('corner-text').textContent = 'CURVE LEFT';
      pill.classList.remove('warn');
    } else {
      $('corner-text').textContent = 'STRAIGHT';
      pill.classList.remove('warn');
    }

    drawRadar();
  }

  function drawRadar() {
    const ctx = radarCtx;
    const W = radarCanvas.width;
    const H = radarCanvas.height;
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2, cy = H * 0.62;
    const scale = 0.28;
    const px = playerRacer.worldX;
    const pz = playerRacer.worldZ;
    const cosH = Math.cos(playerRacer.heading);
    const sinH = Math.sin(playerRacer.heading);

    function toRadar(x, z) {
      const dx = x - px;
      const dz = z - pz;
      const rx = (dx * cosH - dz * sinH) * scale;
      const ry = (dx * sinH + dz * cosH) * scale;
      return [cx - rx, cy - ry];
    }

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    for (let i = 0; i < trackData.pts.length; i += 3) {
      const [rx, ry] = toRadar(trackData.pts[i].x, trackData.pts[i].z);
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();

    racers.forEach(r => {
      if (r.isPlayer) return;
      const [rx, ry] = toRadar(r.worldX, r.worldZ);
      ctx.fillStyle = '#ffcc33';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx - 4.5, cy + 5);
    ctx.lineTo(cx + 4.5, cy + 5);
    ctx.closePath();
    ctx.fill();
  }

  function finishRace(completed) {
    racePhase = 'finished';
    const sorted = [...racers].sort((a, b) => b.s - a.s);
    const pos = sorted.indexOf(playerRacer) + 1;
    const nextBtn = $('finish-next-btn');
    nextBtn.style.display = 'none';
    nextTrackIdToPlay = null;

    $('finish-modal').classList.add('open');
    if (completed) {
      $('finish-title').textContent = pos === 1 ? '🏆 1ST PLACE VICTORY!' : `FINISHED P${pos}/8`;
      $('finish-summary').textContent = `Time: ${formatTime(raceTime)} • ${playerRacer.vehicle.name}`;
      $('initials-wrap').style.display = 'flex';

      const idx = window.HK_TRACKS.findIndex(t => t.id === selectedTrackId);
      const hasNext = idx + 1 < window.HK_TRACKS.length;

      if (pos <= 3 && hasNext) {
        const nextTr = window.HK_TRACKS[idx + 1];
        if (idx + 1 >= unlockedCount) {
          unlockedCount = idx + 2;
          localStorage.setItem(STORAGE_UNLOCK, String(unlockedCount));
          $('finish-unlock').textContent = `🔓 Unlocked: ${nextTr.starText} ${nextTr.name}!`;
        } else {
          $('finish-unlock').textContent = `Top 3 Podium! Ready for ${nextTr.name}?`;
        }
        nextTrackIdToPlay = nextTr.id;
        selectedTrackId = nextTr.id;
        nextBtn.style.display = 'block';
      } else {
        $('finish-unlock').textContent = pos <= 3 ? '🏆 Tier 1 Champion!' : 'Finish Top 3 to unlock the next circuit.';
      }
    } else {
      $('finish-title').textContent = '⏱ TIME UP!';
      $('finish-summary').textContent = 'Checkpoint timer ran out before the finish line.';
      $('finish-unlock').textContent = '';
      $('initials-wrap').style.display = 'none';
    }
  }

  function openMenu() {
    isRacing = false;
    racePhase = 'menu';
    $('hud').classList.remove('active');
    $('finish-modal').classList.remove('open');
    $('menu-overlay').classList.remove('hidden');
    renderTrackList();
  }

  // ===== MAIN LOOP =====
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000 || 0.016);
    lastFrameTime = now;

    if (isRacing && renderer && scene && camera) {
      stepRace(dt);
      renderer.render(scene, camera);
    } else if (garageRenderer && garageScene && garageMesh) {
      garageMesh.rotation.y += dt * 0.7;
      garageRenderer.render(garageScene, garageCam);
    }
  }

  // ===== EVENTS =====
  window.addEventListener('resize', handleResize);
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.gas = true;
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.brake = true;
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.gas = false;
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.brake = false;
  });

  function bindTouch(id, keyName) {
    const el = $(id);
    const on = e => { e.preventDefault(); keys[keyName] = true; el.classList.add('active'); };
    const off = e => { e.preventDefault(); keys[keyName] = false; el.classList.remove('active'); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off, { passive: false });
    el.addEventListener('touchcancel', off, { passive: false });
    el.addEventListener('mousedown', on);
    el.addEventListener('mouseup', off);
    el.addEventListener('mouseleave', off);
  }
  bindTouch('btn-left', 'left');
  bindTouch('btn-right', 'right');
  bindTouch('btn-gas', 'gas');
  bindTouch('btn-brake', 'brake');

  $('btn-auto').addEventListener('click', () => {
    autoGas = !autoGas;
    $('btn-auto').classList.toggle('on', autoGas);
  });

  $('time-bar').addEventListener('click', e => {
    const btn = e.target.closest('[data-time]');
    if (!btn) return;
    timeMode = btn.dataset.time;
    document.querySelectorAll('#time-bar .pill-btn').forEach(b => b.classList.toggle('active', b === btn));
  });

  $('unlock-all-btn').addEventListener('click', () => {
    unlockedCount = window.HK_TRACKS.length;
    localStorage.setItem(STORAGE_UNLOCK, String(unlockedCount));
    renderTrackList();
  });

  $('start-race-btn').addEventListener('click', startRace);
  $('quit-btn').addEventListener('click', openMenu);
  $('finish-menu-btn').addEventListener('click', openMenu);
  $('finish-retry-btn').addEventListener('click', startRace);
  $('finish-next-btn').addEventListener('click', () => {
    if (nextTrackIdToPlay) {
      selectedTrackId = nextTrackIdToPlay;
      startRace();
    }
  });

  $('save-score-btn').addEventListener('click', () => {
    saveLeaderboardScore(selectedTrackId, $('initials-input').value, playerRacer.vehicle.shortName, raceTime);
    $('initials-wrap').style.display = 'none';
    $('finish-unlock').textContent = '✅ Score saved to Track Top 5!';
  });

  $('open-lb-btn').addEventListener('click', () => {
    const tr = window.HK_TRACKS.find(t => t.id === selectedTrackId);
    $('lb-title').textContent = `🏆 ${tr.name} — Top 5`;
    const list = getLeaderboard(selectedTrackId);
    $('lb-body').innerHTML = list.length
      ? list.map((r, i) => `<tr><td>${i + 1}</td><td>${r.name}</td><td>${r.vehicle}</td><td>${formatTime(r.time)}</td></tr>`).join('')
      : '<tr><td colspan="4" style="text-align:center;color:#9aa8c7;">No times recorded yet.</td></tr>';
    $('lb-modal').classList.add('open');
  });
  $('close-lb-btn').addEventListener('click', () => $('lb-modal').classList.remove('open'));

  // ===== BOOT =====
  initRenderer();
  renderTrackList();
  renderVehicleStrip();
  initGarage();
  requestAnimationFrame(animate);
})();
