// HK Retro Racer (v06) — Core Engine, Physics, AI, Solid Trams, HUD & Garage

(function () {
  const STORAGE_UNLOCK = 'hk_racer_v06_unlocked';
  const STORAGE_LB = 'hk_racer_v06_lb';
  const TOTAL_LAPS = 2;

  // ===== STATE =====
  let selectedTrackId = window.HK_TRACKS[0].id;
  let selectedVehicleId = window.HK_VEHICLES[0].id;
  let timeMode = 'auto'; // auto | morning | sunset | night
  let unlockedCount = Math.max(1, parseInt(localStorage.getItem(STORAGE_UNLOCK) || '1', 10));

  let isRacing = false;
  let racePhase = 'menu'; // menu | countdown | racing | finished
  let countdownTimer = 0;
  let raceTime = 0;
  let checkpointTimer = 35;
  let lastCheckpointIndex = 0; // 0..5 across 2 laps

  // Input
  const keys = { left: false, right: false, gas: false, brake: false };
  let autoGas = false;

  // Three.js Race Objects
  let renderer, scene, camera;
  let trackData = null;
  let trackSceneObjs = null;
  let racers = [];
  let playerRacer = null;
  let lastFrameTime = 0;

  // Garage Three.js
  let garageRenderer, garageScene, garageCam, garageMesh;

  // DOM refs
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
      return { sky: 0x74b9ff, fog: 0x8ecae6, amb: 0xffffff, ambInt: 0.78, sun: 0xfff8e7, sunInt: 0.95, isNight: false };
    }
    if (mode === 'sunset') {
      return { sky: 0xd96b43, fog: 0xc85a53, amb: 0xffccb3, ambInt: 0.62, sun: 0xff9f43, sunInt: 0.9, isNight: false };
    }
    return { sky: 0x0a1326, fog: 0x0d1b33, amb: 0x4b6584, ambInt: 0.55, sun: 0x82ccdd, sunInt: 0.65, isNight: true };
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
    scene.fog = new THREE.Fog(preset.fog, 140, 560);

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 900);

    scene.add(new THREE.AmbientLight(preset.amb, preset.ambInt));
    const sun = new THREE.DirectionalLight(preset.sun, preset.sunInt);
    sun.position.set(120, 220, 100);
    scene.add(sun);

    trackData = window.buildTrackData(trackDef);
    trackSceneObjs = window.buildTrackScene(scene, trackData, preset.isNight);

    // Build 8 racers on a proper 2x4 staggered grid (Player starts P8)
    racers = [];
    const aiPool = window.HK_VEHICLES.filter(v => v.id !== selectedVehicleId);
    const gridVehicles = [];
    for (let i = 0; i < 7; i++) {
      gridVehicles.push(aiPool[i % aiPool.length]);
    }
    gridVehicles.push(window.getVehicleById(selectedVehicleId)); // Index 7 = Player

    for (let i = 0; i < 8; i++) {
      const v = gridVehicles[i];
      const isPlayer = (i === 7);
      const row = Math.floor(i / 2); // 0..3
      const col = i % 2;             // 0 = left, 1 = right
      const startS = -8 - row * 10.5 - (col * 3.5);
      const startLat = col === 0 ? -3.0 : 3.0;

      const mesh = window.createVehicleMesh(v.id);
      scene.add(mesh);

      const r = {
        isPlayer,
        vehicle: v,
        mesh,
        s: startS,
        lat: startLat,
        speed: 0,
        latVel: 0,
        steerAngle: 0,
        wobble: 0,
        // AI holds its own lane naturally (no "Red Sea" parting)
        preferredLane: startLat + (Math.random() - 0.5) * 1.2,
        aiSkill: trackDef.aiPace * (0.94 + (7 - i) * 0.015),
        finished: false,
        finishTime: 0
      };
      updateRacerTransform(r);
      racers.push(r);
      if (isPlayer) playerRacer = r;
    }

    // Reset race state
    isRacing = true;
    racePhase = 'countdown';
    countdownTimer = 3.2;
    raceTime = 0;
    checkpointTimer = trackDef.checkpointTime;
    lastCheckpointIndex = 0;

    $('menu-overlay').classList.add('hidden');
    $('finish-modal').classList.remove('open');
    $('hud').classList.add('active');
    $('hud-veh').textContent = playerRacer.vehicle.shortName;
    $('countdown').style.display = 'block';
    $('countdown').textContent = '3';
  }

  function updateRacerTransform(r) {
    const sample = trackData.sampleAt(r.s);
    const wx = sample.pos.x + sample.right.x * r.lat;
    const wz = sample.pos.z + sample.right.z * r.lat;
    r.mesh.position.set(wx, 0.05, wz);
    const baseYaw = Math.atan2(sample.tan.x, sample.tan.z);
    r.mesh.rotation.y = baseYaw - r.steerAngle * 0.22 + r.wobble;
    r.worldX = wx;
    r.worldZ = wz;
    r.sample = sample;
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
        setTimeout(() => { $('countdown').style.display = 'none'; }, 750);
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

    const maxLat = trackData.roadHalfWidth - 1.35;

    // Update each racer
    racers.forEach(r => {
      const v = r.vehicle;
      let throttle = 0, brake = 0, steer = 0;

      if (r.isPlayer) {
        throttle = (keys.gas || autoGas) ? 1 : 0;
        brake = keys.brake ? 1 : 0;
        if (keys.left) steer -= 1;
        if (keys.right) steer += 1;
      } else {
        // AI driving: starts from 0, holds lane, brakes for tight curves, dodges trams
        const lookAhead = trackData.sampleAt(r.s + 26);
        const cornerSharpness = Math.abs(lookAhead.curv);
        const targetSpeed = v.maxSpeed * r.aiSkill * (cornerSharpness > 0.055 ? 0.74 : (cornerSharpness > 0.03 ? 0.88 : 1.0));

        if (r.speed < targetSpeed) throttle = 1;
        else brake = 0.45;

        // Check if a tram is directly ahead in AI's lane
        let desiredLane = r.preferredLane;
        trams.forEach(tr => {
          const ds = ((tr.s - r.s) + trackData.totalLength) % trackData.totalLength;
          if (ds > 2 && ds < 40 && Math.abs(tr.lat - r.lat) < 3.0) {
            desiredLane = tr.lat > 0 ? -3.4 : 3.4;
          }
        });

        const latErr = desiredLane - r.lat;
        steer = Math.max(-1, Math.min(1, latErr * 0.45));
      }

      // Longitudinal acceleration & braking
      if (throttle > 0) {
        r.speed += v.accel * throttle * dt;
      } else {
        r.speed -= 10 * dt; // natural engine coasting
      }
      if (brake > 0) {
        r.speed -= 42 * brake * dt;
      }

      // Cornering scrub & centrifugal push
      const curv = r.sample ? r.sample.curv : 0;
      const centrifugal = curv * (r.speed * r.speed) * 0.011;
      const steerForce = steer * v.turnRate * (0.45 + 0.55 * Math.min(1, r.speed / 28)) * 8.5;

      r.latVel += (steerForce - centrifugal) * dt;
      r.latVel *= Math.pow(0.06, dt);
      r.lat += r.latVel * dt;
      r.steerAngle += (steer - r.steerAngle) * Math.min(1, dt * 10);
      r.wobble *= Math.pow(0.02, dt);

      // Guardrail collision
      if (r.lat < -maxLat) {
        r.lat = -maxLat;
        r.latVel = Math.max(0, r.latVel * -0.3);
        r.speed *= 0.96;
      } else if (r.lat > maxLat) {
        r.lat = maxLat;
        r.latVel = Math.min(0, r.latVel * -0.3);
        r.speed *= 0.96;
      }

      r.speed = Math.max(0, Math.min(v.maxSpeed, r.speed));
      r.s += r.speed * dt;
      updateRacerTransform(r);

      // Solid Ding Ding Tram collisions (cannot drive through!)
      trams.forEach(tr => {
        const dx = r.worldX - tr.worldX;
        const dz = r.worldZ - tr.worldZ;
        const distSq = dx * dx + dz * dz;
        const minDist = (v.width * 0.5 + tr.halfW) + 0.9;
        if (distSq < minDist * minDist) {
          // Bounce hard & lose speed
          const pushSide = (r.lat >= tr.lat) ? 1 : -1;
          r.lat = Math.max(-maxLat, Math.min(maxLat, tr.lat + pushSide * (tr.halfW + v.width * 0.55 + 0.6)));
          r.latVel = pushSide * 8;
          r.speed *= 0.35;
          r.wobble = pushSide * 0.38;
          updateRacerTransform(r);
        }
      });

      // Check AI finish
      if (!r.isPlayer && !r.finished && r.s >= trackData.totalLength * TOTAL_LAPS) {
        r.finished = true;
        r.finishTime = raceTime;
      }
    });

    // Symmetric Car-to-Car Collisions
    for (let i = 0; i < racers.length; i++) {
      for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i];
        const b = racers[j];
        const ds = Math.abs(a.s - b.s);
        const dl = Math.abs(a.lat - b.lat);
        const minL = (a.vehicle.length + b.vehicle.length) * 0.44;
        const minW = (a.vehicle.width + b.vehicle.width) * 0.48;

        if (ds < minL && dl < minW) {
          const totalMass = a.vehicle.mass + b.vehicle.mass;
          const aShare = b.vehicle.mass / totalMass;
          const bShare = a.vehicle.mass / totalMass;

          // Side-swipe vs rear-end
          if (ds < minL * 0.65) {
            const dir = (a.lat >= b.lat) ? 1 : -1;
            const overlap = minW - dl + 0.15;
            a.lat += dir * overlap * aShare;
            b.lat -= dir * overlap * bShare;
            a.latVel += dir * 4.5 * aShare;
            b.latVel -= dir * 4.5 * bShare;
            a.speed *= (1 - 0.05 * aShare);
            b.speed *= (1 - 0.05 * bShare);
            a.wobble = dir * 0.12;
            b.wobble = -dir * 0.12;
          } else {
            // Rear-end momentum exchange
            const avg = (a.speed * a.vehicle.mass + b.speed * b.vehicle.mass) / totalMass;
            a.speed = avg * 0.92;
            b.speed = avg * 0.96;
            if (a.s < b.s) a.s -= 0.4;
            else b.s -= 0.4;
          }
        }
      }
    }

    // Player Checkpoint & Lap Logic
    const cpLen = trackData.totalLength / 3;
    const currentCp = Math.floor(Math.max(0, playerRacer.s) / cpLen);
    if (currentCp > lastCheckpointIndex) {
      lastCheckpointIndex = currentCp;
      checkpointTimer = Math.min(45, checkpointTimer + trackData.def.checkpointTime * 0.52);
    }

    // Check Finish or Time Up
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

    const sp = playerRacer.sample;
    const targetX = playerRacer.worldX - sp.tan.x * camDist;
    const targetZ = playerRacer.worldZ - sp.tan.z * camDist;

    camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 8.5);
    camera.position.y += (camH - camera.position.y) * Math.min(1, dt * 8.5);
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 8.5);

    const lookX = playerRacer.worldX + sp.tan.x * 16;
    const lookZ = playerRacer.worldZ + sp.tan.z * 16;
    camera.lookAt(lookX, 1.8, lookZ);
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

    // District + Corner Warning Pill
    const t = playerRacer.sample.t;
    const districts = trackData.def.districts;
    let dName = districts[0].name;
    for (let i = districts.length - 1; i >= 0; i--) {
      if (t >= districts[i].t) { dName = districts[i].name; break; }
    }
    $('district-text').textContent = dName;

    const ahead = trackData.sampleAt(playerRacer.s + 38);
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
    const heading = Math.atan2(playerRacer.sample.tan.x, playerRacer.sample.tan.z);
    const cosH = Math.cos(heading);
    const sinH = Math.sin(heading);

    function toRadar(x, z) {
      const dx = x - px;
      const dz = z - pz;
      // Heading-up rotation
      const rx = (dx * cosH - dz * sinH) * scale;
      const ry = (dx * sinH + dz * cosH) * scale;
      return [cx - rx, cy - ry];
    }

    // Track loop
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

    // AI dots
    racers.forEach(r => {
      if (r.isPlayer) return;
      const [rx, ry] = toRadar(r.worldX, r.worldZ);
      ctx.fillStyle = '#ffcc33';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player arrow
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

    $('finish-modal').classList.add('open');
    if (completed) {
      $('finish-title').textContent = pos === 1 ? '🏆 1ST PLACE VICTORY!' : `FINISHED P${pos}/8`;
      $('finish-summary').textContent = `Time: ${formatTime(raceTime)} • ${playerRacer.vehicle.name}`;
      $('initials-wrap').style.display = 'flex';

      const idx = window.HK_TRACKS.findIndex(t => t.id === selectedTrackId);
      if (pos <= 3 && idx + 1 >= unlockedCount && unlockedCount < window.HK_TRACKS.length) {
        unlockedCount = idx + 2;
        localStorage.setItem(STORAGE_UNLOCK, String(unlockedCount));
        $('finish-unlock').textContent = `🔓 Unlocked: ${window.HK_TRACKS[idx + 1].name}!`;
      } else {
        $('finish-unlock').textContent = pos <= 3 ? 'Top 3 Podium Finish!' : 'Finish Top 3 to unlock the next circuit.';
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

  // ===== MAIN ANIMATION LOOP =====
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
