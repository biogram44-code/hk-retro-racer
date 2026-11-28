// HK Retro Racer (v06) — 7 Balanced Hong Kong Vehicles (Total Stat Budget = 225 each)

window.HK_VEHICLES = [
  {
    id: 'red_taxi',
    name: 'HK Red Taxi',
    zh: '市區的士',
    shortName: 'RED TAXI',
    speedStat: 75, accelStat: 75, handleStat: 75,
    maxSpeed: 64, accel: 31, turnRate: 2.45, mass: 1.0, camHeight: 4.1,
    width: 2.1, length: 4.5,
    note: 'Balanced all-rounder for every Hong Kong street.'
  },
  {
    id: 'green_taxi',
    name: 'HK Green Taxi',
    zh: '新界的士',
    shortName: 'GREEN TAXI',
    speedStat: 71, accelStat: 74, handleStat: 80,
    maxSpeed: 62, accel: 30.5, turnRate: 2.65, mass: 1.0, camHeight: 4.1,
    width: 2.1, length: 4.5,
    note: 'Slightly sharper steering for twisty city corners.'
  },
  {
    id: 'blue_taxi',
    name: 'HK Blue Taxi',
    zh: '大嶼山的士',
    shortName: 'BLUE TAXI',
    speedStat: 79, accelStat: 71, handleStat: 75,
    maxSpeed: 66.5, accel: 29.2, turnRate: 2.45, mass: 1.05, camHeight: 4.1,
    width: 2.1, length: 4.5,
    note: 'Higher top speed on highways and bridges, softer launch.'
  },
  {
    id: 'red_van',
    name: 'HK Red Minibus',
    zh: '紅VAN',
    shortName: 'RED VAN',
    speedStat: 69, accelStat: 86, handleStat: 70,
    maxSpeed: 61, accel: 36, turnRate: 2.35, mass: 1.15, camHeight: 4.4,
    width: 2.15, length: 5.0,
    note: 'Explosive Mong Kok acceleration! Lower top speed.'
  },
  {
    id: 'green_van',
    name: 'HK Green Minibus',
    zh: '綠VAN',
    shortName: 'GREEN VAN',
    speedStat: 70, accelStat: 70, handleStat: 85,
    maxSpeed: 61.5, accel: 29, turnRate: 2.85, mass: 1.15, camHeight: 4.4,
    width: 2.15, length: 5.0,
    note: 'Sharpest cornering in HK—glides through tight bends.'
  },
  {
    id: 'kmb_bus',
    name: 'KMB Double Decker',
    zh: '雙層巴士',
    shortName: 'KMB BUS',
    speedStat: 84, accelStat: 68, handleStat: 73,
    maxSpeed: 69, accel: 27.5, turnRate: 2.2, mass: 2.2, camHeight: 5.6,
    width: 2.55, length: 6.6,
    note: 'Heavy & rock-steady in bumps; strong highway momentum.'
  },
  {
    id: 'mtr_train',
    name: 'MTR Train',
    zh: '港鐵列車',
    shortName: 'MTR TRAIN',
    speedStat: 92, accelStat: 65, handleStat: 68,
    maxSpeed: 73.5, accel: 26, turnRate: 2.0, mass: 2.6, camHeight: 4.8,
    width: 2.6, length: 7.4,
    note: 'Fastest top speed on straights, widest turning radius.'
  }
];

window.getVehicleById = function (id) {
  return window.HK_VEHICLES.find(v => v.id === id) || window.HK_VEHICLES[0];
};

window.createVehicleMesh = function (vehicleId) {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x181c24 });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x22334a });
  const lightF = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const lightR = new THREE.MeshBasicMaterial({ color: 0xff2e44 });
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 10);
  wheelGeo.rotateZ(Math.PI / 2);

  function addWheels(xs, zs) {
    xs.forEach(x => {
      zs.forEach(z => {
        const w = new THREE.Mesh(wheelGeo, darkMat);
        w.position.set(x, 0.42, z);
        group.add(w);
      });
    });
  }

  function addLights(w, y, zFront, zBack) {
    [-w, w].forEach(x => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), lightF);
      hl.position.set(x, y, zFront);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.08), lightR);
      tl.position.set(x, y, zBack);
      group.add(tl);
    });
  }

  if (vehicleId === 'red_taxi' || vehicleId === 'green_taxi' || vehicleId === 'blue_taxi') {
    const bodyColor = vehicleId === 'red_taxi' ? 0xd92626 : (vehicleId === 'green_taxi' ? 0x138a4b : 0x1e88e5);
    const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
    const silverMat = new THREE.MeshLambertMaterial({ color: 0xdbe2ea });

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.4), bodyMat);
    base.position.y = 0.72;
    group.add(base);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 2.2), silverMat);
    cabin.position.set(0, 1.38, -0.15);
    group.add(cabin);

    const win = new THREE.Mesh(new THREE.BoxGeometry(1.89, 0.44, 1.9), glassMat);
    win.position.set(0, 1.38, -0.15);
    group.add(win);

    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sign.position.set(0, 1.8, -0.05);
    group.add(sign);

    addWheels([-1.02, 1.02], [-1.35, 1.35]);
    addLights(0.68, 0.75, 2.21, -2.21);

  } else if (vehicleId === 'red_van' || vehicleId === 'green_van') {
    const stripeColor = vehicleId === 'red_van' ? 0xd92626 : 0x138a4b;
    const creamMat = new THREE.MeshLambertMaterial({ color: 0xf4ecd8 });
    const roofMat = new THREE.MeshLambertMaterial({ color: stripeColor });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 4.9), creamMat);
    body.position.y = 1.05;
    group.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.34, 4.92), roofMat);
    roof.position.y = 1.88;
    group.add(roof);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 4.92), roofMat);
    stripe.position.y = 0.78;
    group.add(stripe);

    const win = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.52, 4.1), glassMat);
    win.position.set(0, 1.4, 0.15);
    group.add(win);

    const dest = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.1), new THREE.MeshBasicMaterial({ color: 0xffcc33 }));
    dest.position.set(0, 1.82, 2.47);
    group.add(dest);

    addWheels([-1.05, 1.05], [-1.55, 1.55]);
    addLights(0.72, 0.72, 2.46, -2.46);

  } else if (vehicleId === 'kmb_bus') {
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xd9b36c });
    const redMat = new THREE.MeshLambertMaterial({ color: 0xc92027 });

    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.45, 6.5), goldMat);
    lower.position.y = 1.15;
    group.add(lower);

    const band = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.35, 6.52), redMat);
    band.position.y = 1.95;
    group.add(band);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.35, 6.45), goldMat);
    upper.position.y = 2.75;
    group.add(upper);

    const winLow = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.62, 5.7), glassMat);
    winLow.position.y = 1.38;
    group.add(winLow);

    const winUp = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.65, 5.9), glassMat);
    winUp.position.y = 2.8;
    group.add(winUp);

    const routeSign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.08), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
    routeSign.position.set(0, 2.15, 3.27);
    group.add(routeSign);

    addWheels([-1.24, 1.24], [-2.1, 2.1]);
    addLights(0.9, 0.72, 3.26, -3.26);

  } else {
    // MTR Train
    const silverMat = new THREE.MeshLambertMaterial({ color: 0xcfd8e3 });
    const redMat = new THREE.MeshLambertMaterial({ color: 0xc62828 });
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x3b4d63 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.1, 7.3), silverMat);
    hull.position.y = 1.42;
    group.add(hull);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.59, 0.3, 7.32), redMat);
    stripe.position.y = 1.95;
    group.add(stripe);

    const frontFace = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.85, 0.14), redMat);
    frontFace.position.set(0, 1.45, 3.65);
    group.add(frontFace);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 0.18), glassMat);
    windshield.position.set(0, 1.78, 3.66);
    group.add(windshield);

    [-2.0, 0, 2.0].forEach(z => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.25, 0.95), doorMat);
      door.position.set(0, 1.25, z);
      group.add(door);
    });

    addWheels([-1.2, 1.2], [-2.4, 0, 2.4]);
    addLights(0.85, 0.85, 3.74, -3.66);
  }

  return group;
};
