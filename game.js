// HK Retro Racer (v18) — Full Drop-In Replacement (Interval Synth Scheduler + Direct Gain Routing)
(() => {
  const FALLBACK_CARS = [
    { id: 'red_taxi', type: 'taxi', name: 'Red Urban Taxi', color: 0xd92626, roofColor: 0xe2e8f0, topSpeed: 76, accel: 78, handling: 76, note: 'Classic HK red-and-silver taxi • balanced city & highway handling.' },
    { id: 'green_taxi', type: 'taxi', name: 'NT Green Taxi', color: 0x0f8a5f, roofColor: 0xe2e8f0, topSpeed: 78, accel: 75, handling: 78, note: 'New Territories green taxi • steady poise on sweeping roads.' },
    { id: 'blue_taxi', type: 'taxi', name: 'Lantau Blue Taxi', color: 0x1d6fd6, roofColor: 0xe2e8f0, topSpeed: 75, accel: 80, handling: 77, note: 'Lantau blue taxi • quick off-the-line response.' },
    { id: 'minibus_red', type: 'minibus', name: 'Red Public Light Bus', color: 0xfacc15, roofColor: 0xb91c1c, topSpeed: 75, accel: 79, handling: 75, note: '16-seat cream/yellow minibus with red roof stripe • agile in traffic.' },
    { id: 'minibus_green', type: 'minibus', name: 'Green Maxicab', color: 0xfef08a, roofColor: 0x047857, topSpeed: 74, accel: 80, handling: 77, note: 'Scheduled green-top minibus • tight cornering grip.' },
    { id: 'kmb_bus', type: 'bus', name: 'KMB Double-Decker Bus', color: 0xb91c1c, roofColor: 0xf8fafc, topSpeed: 81, accel: 68, handling: 70, note: 'Iconic HK double-decker bus • high top speed and imposing presence.' },
    { id: 'hk_police', type: 'police', name: 'HK Police Patrol', color: 0xf8fafc, roofColor: 0x1e3a8a, hasLightbar: true, topSpeed: 82, accel: 80, handling: 79, note: 'Battenburg patrol car • sharp turn-in and high-speed stability.' }
  ];

  function getCarsList() {
    const candidates = [
      window.HK_CARS,
      window.CARS,
      window.HK_VEHICLES,
      window.VEHICLES
    ];
    for (const c of candidates) {
      if (Array.isArray(c) && c.length > 0) return c;
    }
    return FALLBACK_CARS;
  }

  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.4, 950);

  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (isTouchDevice) document.body.classList.add('touch-mode');

  const STORAGE_KEY = 'hk_retro_racer_v18_save';
  const defaultSave = {
    unlockedIdx: 0,
    selectedTrackIdx: 0,
    selectedCarIdx: 0,
    timeMode: 'auto',
    musicEnabled: true,
    initials: 'HKG',
    leaderboards: {}
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...defaultSave,
          ...parsed,
          leaderboards: parsed.leaderboards || {}
        };
      }
      for (const oldKey of ['hk_retro_racer_v17_save', 'hk_retro_racer_v16_save', 'hk_retro_racer_v15_save', 'hk_retro_racer_v14_save', 'hk_retro_racer_v13_save', 'hk_retro_racer_v11_save', 'hk_retro_racer_v10_save']) {
        const oldRaw = localStorage.getItem(oldKey);
        if (oldRaw) {
          const oldParsed = JSON.parse(oldRaw);
          return {
            ...defaultSave,
            unlockedIdx: Math.min(11, oldParsed.unlockedIdx || 0),
            selectedTrackIdx: Math.min(11, oldParsed.selectedTrackIdx || 0),
            selectedCarIdx: oldParsed.selectedCarIdx || 0,
            timeMode: oldParsed.timeMode || 'auto',
            initials: oldParsed.initials || 'HKG',
            leaderboards: oldParsed.leaderboards || {}
          };
        }
      }
    } catch (_) {}
    return { ...defaultSave };
  }

  const save = loadSave();
  function persistSave() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  // ===== 80s & 90s CANTOPOP 64-STEP MELODIC SYNTH RADIO (v18) =====
  const NOTE_FREQ = {
    C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50
  };

  function expandPattern(barsLead, barsBass, holdLead = 2, holdBass = 4) {
    const lead = [];
    const bass = [];
    for (let b = 0; b < 8; b++) {
      const lBar = barsLead[b % barsLead.length];
      const bBar = barsBass[b % barsBass.length];
      for (let s = 0; s < 8; s++) {
        lead.push(lBar[s] || null);
        bass.push(bBar[s] || null);
      }
    }
    return { lead, bass, holdLead, holdBass };
  }

  const CANTOPOP_SONGS = [
    {
      label: 'City Pop Sunset',
      bpm: 110,
      wave: 'triangle',
      bassWave: 'sine',
      ...expandPattern(
        [
          ['G4', null, 'A4', 'B4', 'D5', null, 'B4', 'A4'],
          ['G4', null, 'E4', 'G4', 'A4', null, null, null],
          ['A4', null, 'B4', 'C5', 'E5', null, 'D5', 'B4'],
          ['A4', null, 'F4', 'A4', 'B4', null, null, null]
        ],
        [
          ['C3', null, null, 'G2', 'C3', null, null, 'G2'],
          ['A2', null, null, 'E2', 'A2', null, null, 'E2'],
          ['F2', null, null, 'C3', 'F2', null, null, 'C3'],
          ['G2', null, null, 'D3', 'G2', null, 'A2', 'B2']
        ],
        2.5, 4
      )
    },
    {
      label: '紅日 • Hacken Lee',
      bpm: 132,
      wave: 'sawtooth',
      bassWave: 'triangle',
      ...expandPattern(
        [
          ['E4', 'G4', 'A4', null, 'A4', 'C5', 'D5', 'E5'],
          ['D5', 'C5', 'A4', null, 'G4', null, null, null],
          ['G4', 'A4', 'C5', null, 'C5', 'E5', 'G5', 'A5'],
          ['G5', 'E5', 'D5', 'C5', 'D5', null, null, null]
        ],
        [
          ['A2', null, 'A2', null, 'A2', null, 'A2', null],
          ['F2', null, 'F2', null, 'G2', null, 'G2', null],
          ['C3', null, 'C3', null, 'C3', null, 'C3', null],
          ['G2', null, 'G2', null, 'E2', null, 'E2', null]
        ],
        2, 3.5
      )
    },
    {
      label: '半斤八兩 • Sam Hui',
      bpm: 136,
      wave: 'square',
      bassWave: 'triangle',
      ...expandPattern(
        [
          ['C5', null, 'C5', 'D5', 'E5', null, 'C5', null],
          ['D5', null, 'D5', 'E5', 'F5', null, 'D5', null],
          ['E5', null, 'F5', 'G5', 'A5', null, 'G5', 'E5'],
          ['D5', null, 'B4', null, 'C5', null, null, null]
        ],
        [
          ['C3', 'G2', 'C3', 'G2', 'C3', 'G2', 'C3', 'G2'],
          ['F2', 'C3', 'F2', 'C3', 'G2', 'D3', 'G2', 'D3'],
          ['A2', 'E3', 'A2', 'E3', 'E2', 'B2', 'E2', 'B2'],
          ['F2', null, 'G2', null, 'C3', null, 'G2', null]
        ],
        2, 3
      )
    },
    {
      label: '愛情陷阱 • Alan Tam',
      bpm: 134,
      wave: 'sawtooth',
      bassWave: 'square',
      ...expandPattern(
        [
          ['E5', null, 'E5', 'Ds5', 'E5', 'B4', 'D5', null],
          ['C5', null, 'A4', null, 'B4', null, null, null],
          ['D5', null, 'D5', 'C5', 'D5', 'A4', 'C5', null],
          ['B4', null, 'G4', null, 'E4', null, null, null]
        ],
        [
          ['A2', 'A3', 'A2', 'A3', 'A2', 'A3', 'A2', 'A3'],
          ['F2', 'F3', 'F2', 'F3', 'E2', 'E3', 'E2', 'E3'],
          ['D2', 'D3', 'D2', 'D3', 'E2', 'E3', 'E2', 'E3'],
          ['A2', 'A3', 'G2', 'G3', 'F2', 'E2', 'A2', null]
        ],
        2, 2.5
      )
    },
    {
      label: 'Monica • Leslie Cheung',
      bpm: 140,
      wave: 'square',
      bassWave: 'triangle',
      ...expandPattern(
        [
          ['G4', 'C5', 'E5', 'G5', 'F5', 'E5', 'D5', 'C5'],
          ['A4', 'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5'],
          ['G4', 'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C5'],
          ['D5', null, 'B4', null, 'C5', null, null, null]
        ],
        [
          ['C3', null, 'C3', null, 'G2', null, 'G2', null],
          ['F2', null, 'F2', null, 'G2', null, 'G2', null],
          ['C3', null, 'C3', null, 'A2', null, 'A2', null],
          ['F2', null, 'G2', null, 'C3', null, null, null]
        ],
        1.8, 3.2
      )
    },
    {
      label: '壞女孩 • Anita Mui',
      bpm: 136,
      wave: 'sawtooth',
      bassWave: 'sawtooth',
      ...expandPattern(
        [
          ['A4', null, 'A4', 'C5', 'E5', null, 'D5', 'C5'],
          ['B4', null, 'G4', null, 'A4', null, null, null],
          ['C5', null, 'C5', 'E5', 'G5', null, 'F5', 'E5'],
          ['D5', null, 'B4', null, 'E5', null, null, null]
        ],
        [
          ['A2', null, 'A2', null, 'F2', null, 'F2', null],
          ['G2', null, 'G2', null, 'A2', null, 'A2', null],
          ['C3', null, 'C3', null, 'F2', null, 'F2', null],
          ['G2', null, 'E2', null, 'A2', null, null, null]
        ],
        2.2, 3
      )
    },
    {
      label: '夢中人 • Faye Wong',
      bpm: 128,
      wave: 'triangle',
      bassWave: 'triangle',
      ...expandPattern(
        [
          ['E5', null, 'G5', null, 'A5', null, 'G5', 'E5'],
          ['D5', null, 'C5', null, 'D5', null, null, null],
          ['E5', null, 'G5', null, 'A5', 'B5', 'A5', 'G5'],
          ['E5', null, 'D5', null, 'C5', null, null, null]
        ],
        [
          ['C3', null, null, 'G2', 'A2', null, null, 'E2'],
          ['F2', null, null, 'C3', 'G2', null, null, 'D3'],
          ['C3', null, null, 'G2', 'A2', null, null, 'E2'],
          ['F2', null, 'G2', null, 'C3', null, null, null]
        ],
        2.8, 4
      )
    },
    {
      label: '對你愛不完 • Aaron Kwok',
      bpm: 138,
      wave: 'square',
      bassWave: 'sawtooth',
      ...expandPattern(
        [
          ['F4', 'A4', 'C5', null, 'D5', 'C5', 'A4', 'G4'],
          ['F4', null, 'A4', null, 'G4', null, null, null],
          ['Bb4', 'D5', 'F5', null, 'G5', 'F5', 'D5', 'C5'],
          ['A4', null, 'G4', null, 'F4', null, null, null]
        ],
        [
          ['F2', 'F3', 'F2', 'F3', 'D2', 'D3', 'D2', 'D3'],
          ['Bb2', 'Bb3', 'Bb2', 'Bb3', 'C3', 'C3', 'C2', 'C3'],
          ['Bb2', 'Bb3', 'Bb2', 'Bb3', 'G2', 'G3', 'G2', 'G3'],
          ['C3', 'C3', 'C2', 'C3', 'F2', null, 'F2', null]
        ],
        2, 2.5
      )
    },
    {
      label: '獨自去偷歡 • Andy Lau',
      bpm: 138,
      wave: 'sawtooth',
      bassWave: 'sawtooth',
      ...expandPattern(
        [
          ['G4', 'Bb4', 'D5', null, 'D5', 'C5', 'Bb4', 'G4'],
          ['A4', null, 'F4', null, 'G4', null, null, null],
          ['Bb4', 'D5', 'F5', null, 'F5', 'Eb5', 'D5', 'C5'],
          ['D5', null, 'A4', null, 'Bb4', null, null, null]
        ],
        [
          ['G2', 'G3', 'G2', 'G3', 'G2', 'G3', 'G2', 'G3'],
          ['Eb2', 'Eb3', 'Eb2', 'Eb3', 'D2', 'D3', 'D2', 'D3'],
          ['Bb2', 'Bb3', 'Bb2', 'Bb3', 'C3', 'C3', 'C2', 'C3'],
          ['D2', 'D3', 'D2', 'D3', 'G2', null, 'G2', null]
        ],
        2, 2.5
      )
    },
    {
      label: '跳舞街 • Priscilla Chan',
      bpm: 142,
      wave: 'square',
      bassWave: 'triangle',
      ...expandPattern(
        [
          ['C5', 'D5', 'E5', 'G5', 'A5', null, 'G5', 'E5'],
          ['F5', null, 'E5', 'D5', 'C5', null, null, null],
          ['G4', 'C5', 'E5', 'G5', 'F5', null, 'D5', 'B4'],
          ['C5', null, 'G4', null, 'C5', null, null, null]
        ],
        [
          ['C3', 'G2', 'C3', 'G2', 'A2', 'E2', 'A2', 'E2'],
          ['F2', 'C3', 'F2', 'C3', 'G2', 'D3', 'G2', 'D3'],
          ['E2', 'B2', 'E2', 'B2', 'D2', 'A2', 'G2', 'D3'],
          ['C3', 'G2', 'F2', 'G2', 'C3', null, 'C3', null]
        ],
        2, 2.8
      )
    },
    {
      label: 'Sugar in the Marmalade • Leon Lai',
      bpm: 135,
      wave: 'sawtooth',
      bassWave: 'triangle',
      ...expandPattern(
        [
          ['E5', null, 'E5', 'D5', 'C5', null, 'A4', 'C5'],
          ['D5', null, 'D5', 'C5', 'B4', null, null, null],
          ['E5', null, 'G5', 'A5', 'G5', null, 'E5', 'D5'],
          ['C5', null, 'B4', null, 'A4', null, null, null]
        ],
        [
          ['A2', 'E3', 'A2', 'E3', 'A2', 'E3', 'A2', 'E3'],
          ['F2', 'C3', 'F2', 'C3', 'E2', 'B2', 'E2', 'B2'],
          ['A2', 'E3', 'A2', 'E3', 'D2', 'A2', 'D2', 'A2'],
          ['F2', 'C3', 'E2', 'B2', 'A2', null, 'A2', null]
        ],
        2, 2.8
      )
    },
    {
      label: '餓狼傳說 • Jacky Cheung',
      bpm: 144,
      wave: 'sawtooth',
      bassWave: 'sawtooth',
      ...expandPattern(
        [
          ['E4', 'E4', 'G4', 'A4', 'B4', null, 'A4', 'G4'],
          ['E4', 'E4', 'D4', 'E4', 'B3', null, null, null],
          ['A4', 'A4', 'C5', 'D5', 'E5', null, 'D5', 'B4'],
          ['A4', 'G4', 'A4', 'B4', 'E4', null, null, null]
        ],
        [
          ['E2', 'E2', 'E3', 'E2', 'E2', 'E2', 'E3', 'E2'],
          ['C2', 'C2', 'C3', 'C2', 'B2', 'B2', 'B3', 'B2'],
          ['A2', 'A2', 'A3', 'A2', 'F2', 'F2', 'F3', 'F2'],
          ['B2', 'B2', 'B2', 'B2', 'E2', null, 'E2', null]
        ],
        1.8, 2.5
      )
    },
    {
      label: '海闊天空 • Beyond',
      bpm: 130,
      wave: 'triangle',
      bassWave: 'sine',
      ...expandPattern(
        [
          ['G4', 'C5', 'D5', 'E5', 'G5', null, 'E5', 'D5'],
          ['C5', null, 'A4', null, 'G4', null, null, null],
          ['A4', 'C5', 'E5', 'G5', 'A5', null, 'G5', 'E5'],
          ['D5', null, 'C5', 'D5', 'E5', null, null, null]
        ],
        [
          ['C3', null, null, 'G2', 'A2', null, null, 'E2'],
          ['F2', null, null, 'C3', 'G2', null, null, 'D3'],
          ['A2', null, null, 'E2', 'F2', null, null, 'C3'],
          ['D2', null, 'G2', null, 'C3', null, null, null]
        ],
        2.8, 4
      )
    }
  ];

  const synthRadio = {
    ctx: null,
    masterGain: null,
    intervalId: null,
    activeBpm: 0,
    step: 0,
    songIndex: 0,
    userOverrideSong: false,

    ensureAudioGraph() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (!this.masterGain && this.ctx) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(save.musicEnabled ? 0.35 : 0.0, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx && this.ctx.state !== 'running') {
        const p = this.ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.masterGain && this.ctx) {
              this.masterGain.gain.setValueAtTime(save.musicEnabled ? 0.35 : 0.0, this.ctx.currentTime);
            }
            updateRadioButtons();
          }).catch(() => {});
        }
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(save.musicEnabled ? 0.35 : 0.0, this.ctx.currentTime);
      }
      return this.ctx;
    },

    unlockAndConfirm() {
      const ctx = this.ensureAudioGraph();
      if (!ctx) return;
      try {
        const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * 0.05)), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.sin((i / ctx.sampleRate) * Math.PI * 2 * 523.25) * 0.15 * (1 - i / data.length);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.masterGain || ctx.destination);
        src.start(0);
      } catch (_) {}
      this.ensureLoop();
    },

    playTone(freq, duration, type, gainPeak) {
      if (!freq || !save.musicEnabled) return;
      const ctx = this.ensureAudioGraph();
      if (!ctx || !this.masterGain) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.002, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.setValueAtTime(gainPeak * 0.85, now + Math.max(0.03, duration * 0.65));
      gain.gain.exponentialRampToValueAtTime(0.0005, now + Math.max(0.08, duration));

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    },

    playCollisionSound() {
      if (!save.musicEnabled) return;
      this.playTone(115, 0.14, 'sawtooth', 0.45);
      this.playTone(74, 0.18, 'square', 0.4);
    },

    stepOnce() {
      if (!save.musicEnabled) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const song = CANTOPOP_SONGS[this.songIndex % CANTOPOP_SONGS.length];
      const stepDur = (60 / song.bpm) / 2;
      const len = song.lead.length || 64;
      const i = this.step % len;

      const leadNote = song.lead[i];
      if (leadNote && NOTE_FREQ[leadNote]) {
        this.playTone(NOTE_FREQ[leadNote], stepDur * (song.holdLead || 2), song.wave, 0.32);
      }

      const bassNote = song.bass[i];
      if (bassNote && NOTE_FREQ[bassNote]) {
        this.playTone(NOTE_FREQ[bassNote], stepDur * (song.holdBass || 3.5), song.bassWave, 0.34);
      }

      this.step++;
    },

    ensureLoop() {
      if (!save.musicEnabled) {
        if (this.intervalId) {
          clearInterval(this.intervalId);
          this.intervalId = null;
        }
        this.activeBpm = 0;
        return;
      }
      const song = CANTOPOP_SONGS[this.songIndex % CANTOPOP_SONGS.length];
      const ms = Math.max(90, Math.round(((60 / song.bpm) / 2) * 1000));
      if (!this.intervalId || this.activeBpm !== ms) {
        if (this.intervalId) clearInterval(this.intervalId);
        this.activeBpm = ms;
        this.intervalId = setInterval(() => this.stepOnce(), ms);
      }
    },

    start(targetSongIdx, forceSwitch = false) {
      if (typeof targetSongIdx === 'number' && (!this.userOverrideSong || forceSwitch)) {
        if (this.songIndex !== targetSongIdx) {
          this.songIndex = targetSongIdx % CANTOPOP_SONGS.length;
          this.step = 0;
        }
      }
      this.ensureAudioGraph();
      this.ensureLoop();
      updateRadioButtons();
    },

    nextSong() {
      this.userOverrideSong = true;
      this.songIndex = (this.songIndex + 1) % CANTOPOP_SONGS.length;
      this.step = 0;
      this.unlockAndConfirm();
      this.stepOnce();
      updateRadioButtons();
    },

    syncForMenu() {
      if (!this.userOverrideSong) {
        this.songIndex = 0;
        this.step = 0;
      }
      updateRadioButtons();
    },

    syncForTrack(trackIndex) {
      if (!this.userOverrideSong) {
        this.songIndex = Math.min(CANTOPOP_SONGS.length - 1, Math.max(1, trackIndex + 1));
        this.step = 0;
      }
      updateRadioButtons();
    }
  };

  function updateRadioButtons() {
    const song = CANTOPOP_SONGS[synthRadio.songIndex % CANTOPOP_SONGS.length];
    const menuMusicBtn = document.getElementById('menu-music-btn');
    const menuSongBtn = document.getElementById('menu-song-btn');
    const hudMusicBtn = document.getElementById('hud-music-btn');
    const hudSongBtn = document.getElementById('hud-song-btn');

    if (menuMusicBtn) {
      menuMusicBtn.textContent = save.musicEnabled ? '🔊 BGM: ON' : '🔇 BGM: OFF';
      menuMusicBtn.classList.toggle('on', !!save.musicEnabled);
    }
    if (menuSongBtn) {
      menuSongBtn.textContent = `📻 ${song.label}`;
    }
    if (hudMusicBtn) {
      hudMusicBtn.textContent = save.musicEnabled ? '🔊 ON' : '🔇 OFF';
      hudMusicBtn.classList.toggle('music-on', !!save.musicEnabled);
    }
    if (hudSongBtn) {
      const shortLabel = song.label.split('•')[0].trim();
      hudSongBtn.textContent = `📻 ${shortLabel}`;
    }
  }

  function toggleMusic() {
    save.musicEnabled = !save.musicEnabled;
    persistSave();
    if (save.musicEnabled) {
      synthRadio.unlockAndConfirm();
      synthRadio.playTone(523.25, 0.14, 'triangle', 0.45);
      synthRadio.stepOnce();
    } else {
      synthRadio.ensureLoop();
      if (synthRadio.masterGain && synthRadio.ctx) {
        synthRadio.masterGain.gain.setValueAtTime(0.0, synthRadio.ctx.currentTime);
      }
    }
    updateRadioButtons();
  }

  // ===== LIGHTING & SKY =====
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.0);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
  sunLight.position.set(140, 220, 120);
  scene.add(sunLight);

  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 32; skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(760, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);
  const fog = new THREE.FogExp2(0x88b4dc, 0.00145);
  scene.fog = fog;

  function resolveTimeOfDay() {
    if (save.timeMode !== 'auto') return save.timeMode;
    const h = new Date().getHours();
    if (h >= 6 && h < 16) return 'morning';
    if (h >= 16 && h < 19) return 'sunset';
    return 'night';
  }

  function applySkyTheme() {
    const mode = resolveTimeOfDay();
    const g = skyCtx.createLinearGradient(0, 0, 0, 256);
    if (mode === 'morning') {
      g.addColorStop(0, '#3b82f6');
      g.addColorStop(0.55, '#bae6fd');
      g.addColorStop(1, '#fef9c3');
      fog.color.setHex(0xcbe7fb);
      hemiLight.intensity = 1.15;
      sunLight.intensity = 1.3;
    } else if (mode === 'sunset') {
      g.addColorStop(0, '#1e1b4b');
      g.addColorStop(0.45, '#be185d');
      g.addColorStop(0.78, '#fb923c');
      g.addColorStop(1, '#fde047');
      fog.color.setHex(0xe07a5f);
      hemiLight.intensity = 0.9;
      sunLight.intensity = 1.15;
    } else {
      g.addColorStop(0, '#030712');
      g.addColorStop(0.55, '#0f172a');
      g.addColorStop(1, '#1e293b');
      fog.color.setHex(0x0f172a);
      hemiLight.intensity = 0.65;
      sunLight.intensity = 0.7;
    }
    skyCtx.fillStyle = g;
    skyCtx.fillRect(0, 0, 32, 256);
    skyTex.needsUpdate = true;
  }

  // ===== TEXTURES =====
  function makeRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e242d';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, 0, 12, 512);
    ctx.fillRect(490, 0, 12, 512);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(28, 0, 7, 512);
    ctx.fillRect(477, 0, 7, 512);
    for (let y = 16; y < 512; y += 64) {
      ctx.fillRect(174, y, 7, 36);
      ctx.fillRect(331, y, 7, 36);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }
  const roadTex = makeRoadTexture();

  function makeBuildingTexture(paletteHex, isMonster) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = paletteHex;
    ctx.fillRect(0, 0, 256, 512);

    const cols = isMonster ? 8 : 4;
    const rows = isMonster ? 24 : 16;
    const padX = 10, padY = 12;
    const cellW = (256 - padX * (cols + 1)) / cols;
    const cellH = (512 - padY * (rows + 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let cl = 0; cl < cols; cl++) {
        const x = padX + cl * (cellW + padX);
        const y = padY + r * (cellH + padY);
        const lit = Math.random() > 0.34;
        ctx.fillStyle = lit
          ? (Math.random() > 0.2 ? '#fef08a' : '#7dd3fc')
          : '#0f172a';
        ctx.fillRect(x, y, cellW, cellH);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const bldgTextures = [
    makeBuildingTexture('#334155', false),
    makeBuildingTexture('#475569', false),
    makeBuildingTexture('#1e3a5f', false),
    makeBuildingTexture('#6b3e3e', true)
  ];

  function makeSignTexture(lines, bgColor, borderColor) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (lines.length === 1) {
      ctx.font = 'bold 50px sans-serif';
      ctx.fillText(lines[0], 256, 82);
    } else {
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText(lines[0], 256, 54);
      ctx.font = 'bold 34px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText(lines[1], 256, 112);
    }
    return new THREE.CanvasTexture(c);
  }

  // ===== GARAGE 3D PREVIEW & DISTINCT HK VEHICLE MODELS =====
  const garageEl = document.getElementById('garage-preview');
  const gRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  garageEl.appendChild(gRenderer.domElement);
  const gScene = new THREE.Scene();
  const gCam = new THREE.PerspectiveCamera(45, 2, 0.1, 60);
  gCam.position.set(3.8, 2.35, 4.7);
  gCam.lookAt(0, 0.75, 0);
  gScene.add(new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.3));
  const gDir = new THREE.DirectionalLight(0xffffff, 1.1);
  gDir.position.set(4, 7, 5);
  gScene.add(gDir);

  const turntable = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.5, 0.18, 32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
  );
  turntable.position.y = -0.09;
  gScene.add(turntable);

  let garageCarMesh = null;
  function resizeGarage() {
    const w = garageEl.clientWidth || 300;
    const h = garageEl.clientHeight || 165;
    gRenderer.setSize(w, h);
    gCam.aspect = w / h;
    gCam.updateProjectionMatrix();
  }
  resizeGarage();

  function inferVehicleKind(carSpec) {
    const raw = `${carSpec.type || ''} ${carSpec.id || ''} ${carSpec.name || ''}`.toLowerCase();
    if (raw.includes('double') || raw.includes('kmb') || (raw.includes('bus') && !raw.includes('minibus') && !raw.includes('light bus'))) {
      return 'bus';
    }
    if (raw.includes('minibus') || raw.includes('maxicab') || raw.includes('light bus')) {
      return 'minibus';
    }
    if (raw.includes('police') || carSpec.hasLightbar) {
      return 'police';
    }
    return 'taxi';
  }

  function getVehicleDimensions(carSpec) {
    const kind = inferVehicleKind(carSpec);
    if (kind === 'bus') return { halfW: 1.05, halfL: 2.65 };
    if (kind === 'minibus') return { halfW: 0.96, halfL: 2.22 };
    return { halfW: 0.92, halfL: 1.98 };
  }

  function addWheels(grp, positions, radius) {
    const wheelGeo = new THREE.CylinderGeometry(radius, radius, 0.28, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    positions.forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      grp.add(w);
    });
  }

  function buildVehicleMesh(rawSpec) {
    const carSpec = rawSpec || FALLBACK_CARS[0];
    const kind = inferVehicleKind(carSpec);
    const grp = new THREE.Group();
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a4b });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.15 });

    if (kind === 'bus') {
      const lowerColor = carSpec.color !== undefined ? carSpec.color : 0xb91c1c;
      const upperColor = carSpec.roofColor !== undefined ? carSpec.roofColor : 0xf8fafc;
      const lowerDeck = new THREE.Mesh(
        new THREE.BoxGeometry(1.96, 1.15, 5.2),
        new THREE.MeshStandardMaterial({ color: lowerColor, metalness: 0.25, roughness: 0.4 })
      );
      lowerDeck.position.y = 0.88;
      grp.add(lowerDeck);

      const upperDeck = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 1.18, 5.15),
        new THREE.MeshStandardMaterial({ color: upperColor, metalness: 0.25, roughness: 0.35 })
      );
      upperDeck.position.y = 2.04;
      grp.add(upperDeck);

      const roofCap = new THREE.Mesh(
        new THREE.BoxGeometry(1.94, 0.16, 5.18),
        new THREE.MeshStandardMaterial({ color: lowerColor, roughness: 0.4 })
      );
      roofCap.position.y = 2.70;
      grp.add(roofCap);

      const upperWin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.62, 0.08), glassMat);
      upperWin.position.set(0, 2.15, 2.59);
      const lowerWin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.55, 0.08), glassMat);
      lowerWin.position.set(0, 1.05, 2.61);
      const routeBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.24, 0.09),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      routeBox.position.set(0, 1.66, 2.60);
      grp.add(upperWin, lowerWin, routeBox);

      [-0.7, 0.7].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), hlMat);
        hl.position.set(x, 0.56, 2.62);
        grp.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.08), tlMat);
        tl.position.set(x, 0.65, -2.62);
        grp.add(tl);
      });

      addWheels(grp, [
        [-0.98, 0.40, 1.75], [0.98, 0.40, 1.75],
        [-0.98, 0.40, -1.15], [0.98, 0.40, -1.15],
        [-0.98, 0.40, -1.95], [0.98, 0.40, -1.95]
      ], 0.40);
      return grp;
    }

    if (kind === 'minibus') {
      const bodyColor = carSpec.color !== undefined ? carSpec.color : 0xfacc15;
      const stripeColor = carSpec.roofColor !== undefined ? carSpec.roofColor : 0xb91c1c;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.82, 1.05, 4.35),
        new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.25, roughness: 0.38 })
      );
      body.position.y = 0.82;
      grp.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.34, 4.25),
        new THREE.MeshStandardMaterial({ color: stripeColor, metalness: 0.2, roughness: 0.35 })
      );
      roof.position.y = 1.50;
      grp.add(roof);

      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.52, 0.10), glassMat);
      frontWin.position.set(0, 1.08, 2.18);
      frontWin.rotation.x = -0.18;
      const destSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.20, 0.09),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      destSign.position.set(0, 1.48, 2.14);
      grp.add(frontWin, destSign);

      [-0.64, 0.64].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.08), hlMat);
        hl.position.set(x, 0.56, 2.19);
        grp.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.18, 0.08), tlMat);
        tl.position.set(x, 0.60, -2.19);
        grp.add(tl);
      });

      addWheels(grp, [
        [-0.92, 0.36, 1.42], [0.92, 0.36, 1.42],
        [-0.92, 0.36, -1.42], [0.92, 0.36, -1.42]
      ], 0.36);
      return grp;
    }

    const bodyColor = carSpec.color !== undefined ? carSpec.color : 0xd92626;
    const roofColor = carSpec.roofColor !== undefined ? carSpec.roofColor : 0xe2e8f0;
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.35, roughness: 0.35 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: roofColor, metalness: 0.2, roughness: 0.3 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 3.85), bodyMat);
    chassis.position.y = 0.52;
    grp.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 1.85), cabinMat);
    cabin.position.set(0, 1.02, -0.15);
    grp.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.42, 0.12), glassMat);
    windshield.position.set(0, 0.98, 0.78);
    windshield.rotation.x = -0.35;
    grp.add(windshield);

    [-0.62, 0.62].forEach((x) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
      hl.position.set(x, 0.58, 1.94);
      grp.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tlMat);
      tl.position.set(x, 0.58, -1.94);
      grp.add(tl);
    });

    if (kind === 'police') {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.16, 0.26),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      bar.position.set(0, 1.35, -0.1);
      grp.add(bar);
    } else {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.16, 0.24),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      taxiSign.position.set(0, 1.35, 0.05);
      grp.add(taxiSign);
    }

    addWheels(grp, [
      [-0.92, 0.36, 1.22], [0.92, 0.36, 1.22],
      [-0.92, 0.36, -1.22], [0.92, 0.36, -1.22]
    ], 0.36);
    return grp;
  }

  function refreshGaragePreview() {
    const cars = getCarsList();
    if (save.selectedCarIdx >= cars.length) save.selectedCarIdx = 0;
    const car = cars[save.selectedCarIdx] || cars[0];
    if (!car) return;
    if (garageCarMesh) gScene.remove(garageCarMesh);
    garageCarMesh = buildVehicleMesh(car);
    gScene.add(garageCarMesh);

    const sp = Number(car.topSpeed) || 75;
    const ac = Number(car.accel) || 75;
    const ha = Number(car.handling) || 75;
    document.getElementById('stat-speed').style.width = `${sp}%`;
    document.getElementById('stat-accel').style.width = `${ac}%`;
    document.getElementById('stat-handle').style.width = `${ha}%`;
    document.getElementById('val-speed').textContent = sp;
    document.getElementById('val-accel').textContent = ac;
    document.getElementById('val-handle').textContent = ha;
    document.getElementById('veh-note').textContent = car.note || '';
  }

  // ===== MENU UI =====
  let activeTierTab = 1;

  function syncTierTabToSelectedTrack() {
    const tracks = window.HK_TRACKS || [];
    const cur = tracks[save.selectedTrackIdx];
    if (cur && cur.tier) activeTierTab = cur.tier;
  }

  function renderTierTabs() {
    document.querySelectorAll('#tier-tabs .tier-tab').forEach((btn) => {
      const t = Number(btn.dataset.tier);
      btn.classList.toggle('active', t === activeTierTab);
    });
  }

  function renderMenuLists() {
    const tracks = window.HK_TRACKS || [];
    const cars = getCarsList();
    const trackListEl = document.getElementById('track-list');
    trackListEl.innerHTML = '';

    tracks.forEach((tr, idx) => {
      if ((tr.tier || 1) !== activeTierTab) return;
      const locked = idx > save.unlockedIdx;
      const card = document.createElement('div');
      card.className = 'track-card' + (idx === save.selectedTrackIdx ? ' selected' : '') + (locked ? ' locked' : '');
      const lb = save.leaderboards[tr.id] || [];
      const bestStr = lb.length ? `Best: ${lb[0].time.toFixed(2)}s (${lb[0].name})` : 'No record yet';
      card.innerHTML = `
        <div class="track-top">
          <span class="stars">${tr.starText || '★'}</span>
          <span>${locked ? '🔒 LOCKED' : 'UNLOCKED'}</span>
        </div>
        <div class="track-name">${idx + 1}. ${tr.name}</div>
        <div class="track-sub">${tr.subtitle}</div>
        <div class="track-song">♪ ${tr.songTitle || ''} • AI ${Math.round((tr.aiPace || 1) * 100)}%</div>
        <div class="track-best">${bestStr}</div>
      `;
      card.addEventListener('click', () => {
        synthRadio.unlockAndConfirm();
        if (locked) return;
        save.selectedTrackIdx = idx;
        persistSave();
        synthRadio.syncForTrack(idx);
        synthRadio.start(idx + 1, !synthRadio.userOverrideSong);
        renderMenuLists();
        buildWorldForTrack(idx);
      });
      trackListEl.appendChild(card);
    });

    const vehStripEl = document.getElementById('vehicle-strip');
    vehStripEl.innerHTML = '';
    cars.forEach((c, idx) => {
      const chip = document.createElement('button');
      chip.className = 'veh-chip' + (idx === save.selectedCarIdx ? ' selected' : '');
      chip.textContent = c.name || `Car ${idx + 1}`;
      chip.addEventListener('click', () => {
        synthRadio.unlockAndConfirm();
        save.selectedCarIdx = idx;
        persistSave();
        renderMenuLists();
        refreshGaragePreview();
      });
      vehStripEl.appendChild(chip);
    });
  }

  document.querySelectorAll('#tier-tabs .tier-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      synthRadio.unlockAndConfirm();
      activeTierTab = Number(btn.dataset.tier);
      renderTierTabs();
      renderMenuLists();
    });
  });

  document.querySelectorAll('#time-bar .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      synthRadio.unlockAndConfirm();
      document.querySelectorAll('#time-bar .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      save.timeMode = btn.dataset.time;
      persistSave();
      applySkyTheme();
    });
  });

  document.getElementById('menu-music-btn').addEventListener('click', toggleMusic);
  document.getElementById('hud-music-btn').addEventListener('click', toggleMusic);
  document.getElementById('menu-song-btn').addEventListener('click', () => synthRadio.nextSong());
  document.getElementById('hud-song-btn').addEventListener('click', () => synthRadio.nextSong());

  document.getElementById('unlock-all-btn').addEventListener('click', () => {
    synthRadio.unlockAndConfirm();
    const tracks = window.HK_TRACKS || [];
    save.unlockedIdx = Math.max(0, tracks.length - 1);
    persistSave();
    renderMenuLists();
  });

  // ===== TRACK SPLINE & WORLD BUILDER =====
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  let currentSpline = null;
  let currentTrack = null;
  const SAMPLE_COUNT = 420;
  let roadHalfWidth = 8.4;

  function clearWorldGroup() {
    while (worldGroup.children.length > 0) {
      worldGroup.remove(worldGroup.children[0]);
    }
  }

  function buildTrackSamples(spline, halfW) {
    const pts = spline.getSpacedPoints(SAMPLE_COUNT);
    const samples = [];
    let totalLen = 0;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const p = pts[i];
      const next = pts[(i + 1) % SAMPLE_COUNT];
      const prev = pts[(i - 1 + SAMPLE_COUNT) % SAMPLE_COUNT];
      const segLen = p.distanceTo(next);
      const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const t1 = spline.getTangentAt(i / SAMPLE_COUNT);
      const t2 = spline.getTangentAt(((i + 8) % SAMPLE_COUNT) / SAMPLE_COUNT);
      const angDiff = Math.atan2(t1.x * t2.z - t1.z * t2.x, t1.x * t2.x + t1.z * t2.z);

      samples.push({
        idx: i,
        t: i / SAMPLE_COUNT,
        dist: totalLen,
        pos: p.clone(),
        tangent,
        right,
        curvature: angDiff,
        halfW
      });
      totalLen += segLen;
    }
    return { samples, totalLen };
  }

  let splineData = { samples: [], totalLen: 1000 };

  function buildWorldForTrack(trackIdx) {
    clearWorldGroup();
    applySkyTheme();

    const tracks = window.HK_TRACKS || [];
    currentTrack = tracks[trackIdx] || tracks[0] || {
      id: 'iec',
      tier: 1,
      name: 'Island Eastern Corridor',
      starText: '★',
      songTitle: '紅日 • Hacken Lee',
      roadHalfWidth: 9.0,
      aiPace: 0.92,
      checkpointTime: 36,
      controlPoints: [[0, 0], [160, 0], [320, 40], [450, 140], [500, 290], [440, 440], [300, 520], [120, 510], [-40, 430], [-110, 290]]
    };
    roadHalfWidth = currentTrack.roadHalfWidth || 8.4;

    const cp3 = currentTrack.controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
    currentSpline = new THREE.CatmullRomCurve3(cp3, true, 'catmullrom', 0.5);
    splineData = buildTrackSamples(currentSpline, roadHalfWidth);

    const groundColor = currentTrack.tier === 3 ? 0x164229 : (currentTrack.tier === 2 ? 0x143d52 : 0x154734);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(2400, 2400),
      new THREE.MeshLambertMaterial({ color: groundColor })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.25;
    worldGroup.add(ground);

    const segs = 320;
    const roadGeo = new THREE.BufferGeometry();
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = currentSpline.getPointAt(u);
      const tan = currentSpline.getTangentAt(u).normalize();
      const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const lx = p.x - right.x * roadHalfWidth;
      const lz = p.z - right.z * roadHalfWidth;
      const rx = p.x + right.x * roadHalfWidth;
      const rz = p.z + right.z * roadHalfWidth;
      positions.push(lx, 0.04, lz, rx, 0.04, rz);
      uvs.push(0, u * 56, 1, u * 56);
      if (i < segs) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roadGeo.setIndex(indices);
    roadGeo.computeVertexNormals();
    const roadMat = new THREE.MeshLambertMaterial({ map: roadTex, side: THREE.DoubleSide });
    worldGroup.add(new THREE.Mesh(roadGeo, roadMat));

    const railMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const postMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    for (let i = 0; i < segs; i += 2) {
      const u1 = i / segs;
      const u2 = (i + 2) / segs;
      const p1 = currentSpline.getPointAt(u1);
      const p2 = currentSpline.getPointAt(u2);
      const t1 = currentSpline.getTangentAt(u1).normalize();
      const r1 = new THREE.Vector3(-t1.z, 0, t1.x).normalize();

      [-1, 1].forEach((side) => {
        const off = roadHalfWidth + 0.55;
        const a = new THREE.Vector3(p1.x + r1.x * side * off, 0.55, p1.z + r1.z * side * off);
        const b = new THREE.Vector3(p2.x + r1.x * side * off, 0.55, p2.z + r1.z * side * off);
        const len = a.distanceTo(b);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, len + 0.08), railMat);
        rail.position.copy(a).lerp(b, 0.5);
        rail.lookAt(b);
        worldGroup.add(rail);

        if (i % 6 === 0) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), postMat);
          post.position.set(a.x, 0.35, a.z);
          worldGroup.add(post);
        }
      });
    }

    const startPt = currentSpline.getPointAt(0);
    const startTan = currentSpline.getTangentAt(0).normalize();
    const gantry = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(0.6, 6.5, 0.6);
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b });
    const rVec = new THREE.Vector3(-startTan.z, 0, startTan.x).normalize();
    const leftP = new THREE.Mesh(pillarGeo, pillarMat);
    const rightP = new THREE.Mesh(pillarGeo, pillarMat);
    leftP.position.set(-rVec.x * (roadHalfWidth + 0.8), 3.25, -rVec.z * (roadHalfWidth + 0.8));
    rightP.position.set(rVec.x * (roadHalfWidth + 0.8), 3.25, rVec.z * (roadHalfWidth + 0.8));
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(roadHalfWidth * 2 + 2.2, 1.2, 0.4),
      new THREE.MeshBasicMaterial({ color: 0x0a7d4f })
    );
    banner.position.set(0, 5.8, 0);
    gantry.add(leftP, rightP, banner);
    gantry.position.copy(startPt);
    gantry.lookAt(startPt.clone().add(startTan));
    worldGroup.add(gantry);

    const signSpecs = [
      { t: 0.12, lines: [currentTrack.name.toUpperCase(), `TIER ${currentTrack.tier || 1} • ${currentTrack.starText || ''}`], bg: '#0a7d4f', br: '#fde047' },
      { t: 0.42, lines: ['MTR / EXPRESSWAY', 'KEEP LEFT • 80 KM/H'], bg: '#0f4c81', br: '#38bdf8' },
      { t: 0.72, lines: ['CANTOPOP FM', (currentTrack.songTitle || 'HK RETRO').toUpperCase()], bg: '#7c2d12', br: '#fbbf24' }
    ];
    signSpecs.forEach((sp) => {
      const p = currentSpline.getPointAt(sp.t);
      const tan = currentSpline.getTangentAt(sp.t).normalize();
      const rv = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const tex = makeSignTexture(sp.lines, sp.bg, sp.br);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 2.1, 0.25),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      board.position.set(p.x + rv.x * (roadHalfWidth + 4.2), 3.2, p.z + rv.z * (roadHalfWidth + 4.2));
      board.lookAt(board.position.clone().add(rv));
      worldGroup.add(board);
    });

    const bldgCount = currentTrack.tier === 3 ? 44 : 66;
    for (let i = 0; i < bldgCount; i++) {
      const u = (i / bldgCount + 0.03) % 1;
      const p = currentSpline.getPointAt(u);
      const tan = currentSpline.getTangentAt(u).normalize();
      const rv = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const side = (i % 2 === 0) ? 1 : -1;
      const minDist = roadHalfWidth + (currentTrack.tier === 3 ? 16 : 12);
      const dist = minDist + ((i * 37) % 34);
      const bx = p.x + rv.x * side * dist;
      const bz = p.z + rv.z * side * dist;

      let tooClose = false;
      for (let k = 0; k < splineData.samples.length; k += 6) {
        if (splineData.samples[k].pos.distanceToSquared(new THREE.Vector3(bx, 0, bz)) < (roadHalfWidth + 7) ** 2) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const isMonster = (i % 9 === 0) && currentTrack.tier !== 3;
      const w = isMonster ? 14 : (9 + ((i * 7) % 10));
      const d = isMonster ? 12 : (9 + ((i * 11) % 10));
      const h = currentTrack.tier === 3
        ? (12 + ((i * 13) % 24))
        : (isMonster ? 44 : (22 + ((i * 19) % 58)));
      const tex = bldgTextures[isMonster ? 3 : (i % 3)];
      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshLambertMaterial({ map: tex })
      );
      bMesh.position.set(bx, h / 2 - 0.1, bz);
      bMesh.rotation.y = ((i * 0.7) % (Math.PI * 2));
      worldGroup.add(bMesh);
    }

    if (currentTrack.hasTrams) {
      const tramGroup = new THREE.Group();
      const tramBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.8, 7.2),
        new THREE.MeshLambertMaterial({ color: 0x0a7d4f })
      );
      tramBody.position.y = 1.5;
      const tramRoof = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.35, 7.4),
        new THREE.MeshLambertMaterial({ color: 0xfacc15 })
      );
      tramRoof.position.y = 3.0;
      tramGroup.add(tramBody, tramRoof);
      const tp = currentSpline.getPointAt(0.25);
      const tt = currentSpline.getTangentAt(0.25).normalize();
      const trv = new THREE.Vector3(-tt.z, 0, tt.x).normalize();
      tramGroup.position.set(tp.x - trv.x * 2.5, 0, tp.z - trv.z * 2.5);
      tramGroup.lookAt(tramGroup.position.clone().add(tt));
      worldGroup.add(tramGroup);
    }
  }

  // ===== RACERS, TRUE HEADING STEERING & SOLID BOUNDING-BOX COLLISIONS =====
  const racers = [];
  let playerRacer = null;
  let lastCrashSoundTime = 0;
  const _tmpPos = new THREE.Vector3();
  const _tmpTan = new THREE.Vector3();
  const _tmpRight = new THREE.Vector3();

  function yawFromTangent(tan) {
    return Math.atan2(tan.x, tan.z);
  }

  function createRacerEntity(carSpec, isPlayer, laneOffset, aiIdx) {
    const safeSpec = carSpec || FALLBACK_CARS[0];
    const dims = getVehicleDimensions(safeSpec);
    const mesh = buildVehicleMesh(safeSpec);
    worldGroup.add(mesh);
    const tierScale = ((currentTrack && currentTrack.tier) || 1) - 1;
    const basePace = (currentTrack && currentTrack.aiPace) || 1.0;
    return {
      isPlayer,
      carSpec: safeSpec,
      halfW: dims.halfW,
      halfL: dims.halfL,
      mesh,
      x: 0,
      z: 0,
      yaw: 0,
      s: 0,
      lateral: laneOffset,
      speed: 0,
      lap: 1,
      nearestSample: 0,
      finished: false,
      finishTime: 0,
      aiBaseSpeed: (39 + tierScale * 3.5 + (aiIdx % 4) * 1.15) * basePace,
      aiTargetLane: laneOffset,
      aiLaneTimer: 1.5 + aiIdx * 0.6
    };
  }

  function placeRacerAtSpline(racer, sDist, latOffset) {
    if (!currentSpline) return 0;
    const totalLen = splineData.totalLen || 1000;
    const wrappedS = ((sDist % totalLen) + totalLen) % totalLen;
    const u = wrappedS / totalLen;
    currentSpline.getPointAt(u, _tmpPos);
    currentSpline.getTangentAt(u, _tmpTan).normalize();
    _tmpRight.set(-_tmpTan.z, 0, _tmpTan.x).normalize();

    racer.x = _tmpPos.x + _tmpRight.x * latOffset;
    racer.z = _tmpPos.z + _tmpRight.z * latOffset;
    racer.yaw = yawFromTangent(_tmpTan);
    racer.s = wrappedS;
    racer.nearestSample = Math.min(SAMPLE_COUNT - 1, Math.floor(u * SAMPLE_COUNT));

    racer.mesh.position.set(racer.x, 0.04, racer.z);
    racer.mesh.rotation.set(0, racer.yaw, 0);
    return racer.nearestSample;
  }

  function resolveVehicleCollisions() {
    if (!playerRacer) return;
    for (const r of racers) {
      if (r === playerRacer) continue;
      const dx = playerRacer.x - r.x;
      const dz = playerRacer.z - r.z;

      const sinY = Math.sin(r.yaw);
      const cosY = Math.cos(r.yaw);
      const localLong = dx * sinY + dz * cosY;
      const localLat = dx * cosY - dz * sinY;

      const minLong = playerRacer.halfL + r.halfL;
      const minLat = playerRacer.halfW + r.halfW;

      const overlapLong = minLong - Math.abs(localLong);
      const overlapLat = minLat - Math.abs(localLat);

      if (overlapLong > 0 && overlapLat > 0) {
        if (overlapLong < overlapLat) {
          const sign = localLong >= 0 ? 1 : -1;
          const push = overlapLong + 0.08;
          playerRacer.x += sinY * sign * push;
          playerRacer.z += cosY * sign * push;

          if (sign < 0) {
            playerRacer.speed = Math.min(playerRacer.speed, r.speed * 0.62);
          } else {
            playerRacer.speed = Math.max(playerRacer.speed, r.speed * 0.92);
          }
        } else {
          const sign = localLat >= 0 ? 1 : -1;
          const push = overlapLat + 0.08;
          playerRacer.x += cosY * sign * push;
          playerRacer.z -= sinY * sign * push;
          playerRacer.speed *= 0.88;
        }

        const nowMs = performance.now();
        if (nowMs - lastCrashSoundTime > 260) {
          lastCrashSoundTime = nowMs;
          synthRadio.playCollisionSound();
        }
      }
    }
  }

  function findNearestTrackSample(x, z, hintIdx) {
    const samples = splineData.samples;
    const n = samples.length;
    if (!n) return { idx: 0, distSq: 0, signedLat: 0 };

    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (typeof hintIdx === 'number' && hintIdx >= 0) {
      for (let off = -40; off <= 40; off++) {
        const idx = (hintIdx + off + n) % n;
        const p = samples[idx].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
    }
    if (bestDistSq > 900) {
      for (let i = 0; i < n; i++) {
        const p = samples[i].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }

    const sm = samples[bestIdx];
    const dx = x - sm.pos.x;
    const dz = z - sm.pos.z;
    const signedLat = dx * sm.right.x + dz * sm.right.z;
    return { idx: bestIdx, distSq: bestDistSq, signedLat };
  }

  // ===== INPUTS =====
  const keys = { left: false, right: false, gas: false, brake: false };
  let autoGas = false;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.gas = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = true;
    if (e.code === 'KeyM') toggleMusic();
    if (e.code === 'KeyN') synthRadio.nextSong();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.gas = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = false;
  });

  function bindTouchBtn(id, prop) {
    const el = document.getElementById(id);
    if (!el) return;
    const setState = (val) => {
      synthRadio.unlockAndConfirm();
      keys[prop] = val;
      el.classList.toggle('active', val);
    };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); setState(true); });
    el.addEventListener('pointerup', (e) => { e.preventDefault(); setState(false); });
    el.addEventListener('pointercancel', () => setState(false));
    el.addEventListener('pointerleave', () => setState(false));
  }
  bindTouchBtn('btn-left', 'left');
  bindTouchBtn('btn-right', 'right');
  bindTouchBtn('btn-gas', 'gas');
  bindTouchBtn('btn-brake', 'brake');

  const autoBtn = document.getElementById('btn-auto');
  if (autoBtn) {
    autoBtn.addEventListener('click', () => {
      synthRadio.unlockAndConfirm();
      autoGas = !autoGas;
      autoBtn.classList.toggle('on', autoGas);
    });
  }

  // ===== RACE STATE & LOOP =====
  const TOTAL_LAPS = 2;
  let gameState = 'menu';
  let countdownTimer = 0;
  let raceElapsed = 0;
  let checkpointTimer = 35;
  let lastCheckpointIndex = 0;
  let lastPlayerSample = 0;

  const menuEl = document.getElementById('menu-overlay');
  const hudEl = document.getElementById('hud');
  const countdownEl = document.getElementById('countdown');
  const finishModal = document.getElementById('finish-modal');
  const lbModal = document.getElementById('lb-modal');

  function startRace() {
    synthRadio.unlockAndConfirm();
    keys.left = false;
    keys.right = false;
    keys.gas = false;
    keys.brake = false;
    finishModal.classList.remove('open');
    lbModal.classList.remove('open');

    buildWorldForTrack(save.selectedTrackIdx);
    racers.forEach((r) => worldGroup.remove(r.mesh));
    racers.length = 0;

    const cars = getCarsList();
    const pCar = cars[save.selectedCarIdx] || cars[0] || FALLBACK_CARS[0];

    const aiPool = cars.length >= 4 ? cars : FALLBACK_CARS;
    const lanes = [-3.4, -2.0, -0.6, 0.8, 2.2, 3.5, -2.6, 1.4];
    for (let i = 0; i < 7; i++) {
      const aiCar = aiPool[(save.selectedCarIdx + i + 1) % aiPool.length];
      const ai = createRacerEntity(aiCar, false, lanes[i % lanes.length], i);
      placeRacerAtSpline(ai, 18 + i * 5.2, lanes[i % lanes.length]);
      racers.push(ai);
    }

    playerRacer = createRacerEntity(pCar, true, 0, 7);
    lastPlayerSample = placeRacerAtSpline(playerRacer, 4, 0);
    racers.push(playerRacer);

    snapCameraToPlayer();

    raceElapsed = 0;
    checkpointTimer = (currentTrack && currentTrack.checkpointTime) || 35;
    lastCheckpointIndex = 0;
    countdownTimer = 3.0;
    gameState = 'countdown';

    menuEl.classList.add('hidden');
    hudEl.classList.add('active');
    document.getElementById('hud-veh').textContent = pCar.name || 'HK TAXI';

    synthRadio.syncForTrack(save.selectedTrackIdx);
    synthRadio.start(save.selectedTrackIdx + 1, !synthRadio.userOverrideSong);
    synthRadio.stepOnce();
  }

  function returnToMenu() {
    gameState = 'menu';
    finishModal.classList.remove('open');
    lbModal.classList.remove('open');
    hudEl.classList.remove('active');
    menuEl.classList.remove('hidden');
    syncTierTabToSelectedTrack();
    renderTierTabs();
    renderMenuLists();
    refreshGaragePreview();
    buildWorldForTrack(save.selectedTrackIdx);
    synthRadio.syncForMenu();
    synthRadio.start(0, !synthRadio.userOverrideSong);
  }

  document.getElementById('start-race-btn').addEventListener('click', startRace);
  document.getElementById('quit-btn').addEventListener('click', returnToMenu);
  document.getElementById('finish-menu-btn').addEventListener('click', returnToMenu);
  document.getElementById('finish-retry-btn').addEventListener('click', startRace);

  document.getElementById('finish-next-btn').addEventListener('click', () => {
    const tracks = window.HK_TRACKS || [];
    const nextIdx = Math.min(tracks.length - 1, save.selectedTrackIdx + 1);
    save.selectedTrackIdx = nextIdx;
    if (nextIdx > save.unlockedIdx) save.unlockedIdx = nextIdx;
    persistSave();
    startRace();
  });

  function showFinishModal(isGameOver, reason) {
    gameState = 'finished';
    finishModal.classList.add('open');
    const titleEl = document.getElementById('finish-title');
    const sumEl = document.getElementById('finish-summary');
    const unlockEl = document.getElementById('finish-unlock');
    const initWrap = document.getElementById('initials-wrap');
    const nextBtn = document.getElementById('finish-next-btn');
    const initInput = document.getElementById('initials-input');
    initInput.value = save.initials || 'HKG';

    const pos = computePlayerPosition();
    const tracks = window.HK_TRACKS || [];
    const hasNext = save.selectedTrackIdx + 1 < tracks.length;

    if (isGameOver) {
      titleEl.textContent = 'CHECKPOINT EXPIRED';
      titleEl.style.color = '#ff4757';
      sumEl.textContent = reason || 'Out of time before next checkpoint. Tap brake before sharp corners!';
      unlockEl.textContent = '';
      initWrap.style.display = 'none';
      nextBtn.style.display = 'none';
    } else {
      titleEl.textContent = 'FINISH!';
      titleEl.style.color = '#ffcc33';
      sumEl.textContent = `Position: ${pos}/8 • Total Time: ${raceElapsed.toFixed(2)}s`;
      initWrap.style.display = 'flex';

      let unlockedMsg = '';
      if (pos <= 3 && hasNext) {
        const nextIdx = save.selectedTrackIdx + 1;
        if (nextIdx > save.unlockedIdx) {
          save.unlockedIdx = nextIdx;
          persistSave();
          unlockedMsg = `Unlocked: ${tracks[nextIdx].name}!`;
        }
        nextBtn.style.display = 'inline-block';
      } else {
        nextBtn.style.display = 'none';
      }
      unlockEl.textContent = unlockedMsg;
    }
  }

  document.getElementById('save-score-btn').addEventListener('click', () => {
    const code = (document.getElementById('initials-input').value || 'HKG').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'HKG';
    save.initials = code;
    const trId = (currentTrack && currentTrack.id) || 'iec';
    const carName = (playerRacer && playerRacer.carSpec && playerRacer.carSpec.name) || 'Taxi';
    if (!save.leaderboards[trId]) save.leaderboards[trId] = [];
    save.leaderboards[trId].push({ name: code, car: carName, time: raceElapsed });
    save.leaderboards[trId].sort((a, b) => a.time - b.time);
    save.leaderboards[trId] = save.leaderboards[trId].slice(0, 5);
    persistSave();
    document.getElementById('initials-wrap').style.display = 'none';
    renderMenuLists();
  });

  document.getElementById('open-lb-btn').addEventListener('click', () => {
    synthRadio.unlockAndConfirm();
    const tracks = window.HK_TRACKS || [];
    const tr = tracks[save.selectedTrackIdx] || tracks[0];
    if (!tr) return;
    document.getElementById('lb-title').textContent = `${tr.name} — TOP 5`;
    const tbody = document.getElementById('lb-body');
    tbody.innerHTML = '';
    const rows = save.leaderboards[tr.id] || [];
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="color:#9aa8c7;text-align:center;">No times recorded yet</td></tr>';
    } else {
      rows.forEach((r, idx) => {
        const trEl = document.createElement('tr');
        trEl.innerHTML = `<td>#${idx + 1}</td><td>${r.name}</td><td>${r.car}</td><td>${r.time.toFixed(2)}s</td>`;
        tbody.appendChild(trEl);
      });
    }
    lbModal.classList.add('open');
  });

  document.getElementById('close-lb-btn').addEventListener('click', () => {
    lbModal.classList.remove('open');
  });

  function computePlayerPosition() {
    if (!playerRacer) return 8;
    const pProg = (playerRacer.lap - 1) * splineData.totalLen + playerRacer.s;
    let ahead = 0;
    for (const r of racers) {
      if (r === playerRacer) continue;
      const rProg = (r.lap - 1) * splineData.totalLen + r.s;
      if (rProg > pProg) ahead++;
    }
    return ahead + 1;
  }

  // ===== RADAR MINIMAP =====
  const radarCanvas = document.getElementById('radar-canvas');
  const radarCtx = radarCanvas.getContext('2d');

  function drawRadar() {
    const w = radarCanvas.width;
    const h = radarCanvas.height;
    radarCtx.clearRect(0, 0, w, h);
    if (!splineData.samples.length) return;

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const s of splineData.samples) {
      if (s.pos.x < minX) minX = s.pos.x;
      if (s.pos.x > maxX) maxX = s.pos.x;
      if (s.pos.z < minZ) minZ = s.pos.z;
      if (s.pos.z > maxZ) maxZ = s.pos.z;
    }
    const pad = 14;
    const spanX = Math.max(40, maxX - minX);
    const spanZ = Math.max(40, maxZ - minZ);
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
    const ox = (w - spanX * scale) * 0.5 - minX * scale;
    const oy = (h - spanZ * scale) * 0.5 - minZ * scale;

    radarCtx.strokeStyle = 'rgba(255,255,255,0.45)';
    radarCtx.lineWidth = 3;
    radarCtx.beginPath();
    splineData.samples.forEach((sm, idx) => {
      const px = sm.pos.x * scale + ox;
      const py = sm.pos.z * scale + oy;
      if (idx === 0) radarCtx.moveTo(px, py);
      else radarCtx.lineTo(px, py);
    });
    radarCtx.closePath();
    radarCtx.stroke();

    for (const r of racers) {
      const px = r.mesh.position.x * scale + ox;
      const py = r.mesh.position.z * scale + oy;
      radarCtx.fillStyle = r.isPlayer ? '#00e5ff' : '#ffcc33';
      radarCtx.beginPath();
      radarCtx.arc(px, py, r.isPlayer ? 4.2 : 2.6, 0, Math.PI * 2);
      radarCtx.fill();
    }
  }

  // ===== SMOOTH CHASE CAMERA =====
  const _camFwd = new THREE.Vector3();
  const _camDesired = new THREE.Vector3();

  function snapCameraToPlayer() {
    if (!playerRacer) return;
    _camFwd.set(Math.sin(playerRacer.yaw), 0, Math.cos(playerRacer.yaw));
    camera.position.set(
      playerRacer.x - _camFwd.x * 7.6,
      3.6,
      playerRacer.z - _camFwd.z * 7.6
    );
    camera.lookAt(
      playerRacer.x + _camFwd.x * 12,
      1.2,
      playerRacer.z + _camFwd.z * 12
    );
  }

  function updateCamera(dt) {
    if (!playerRacer) return;
    _camFwd.set(Math.sin(playerRacer.yaw), 0, Math.cos(playerRacer.yaw));
    _camDesired.set(
      playerRacer.x - _camFwd.x * 7.6,
      3.6,
      playerRacer.z - _camFwd.z * 7.6
    );
    const alpha = 1 - Math.exp(-16 * dt);
    camera.position.lerp(_camDesired, alpha);
    camera.lookAt(
      playerRacer.x + _camFwd.x * 12,
      1.2,
      playerRacer.z + _camFwd.z * 12
    );
  }

  // ===== MAIN ANIMATION LOOP =====
  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (gameState === 'menu') {
      if (garageCarMesh) garageCarMesh.rotation.y += dt * 0.8;
      gRenderer.render(gScene, gCam);

      const t = now * 0.000045;
      const p = currentSpline ? currentSpline.getPointAt(t % 1) : new THREE.Vector3(0, 12, 0);
      const tan = currentSpline ? currentSpline.getTangentAt(t % 1).normalize() : new THREE.Vector3(1, 0, 0);
      camera.position.set(p.x - tan.x * 18, 12, p.z - tan.z * 18);
      camera.lookAt(p.x + tan.x * 16, 2, p.z + tan.z * 16);
      renderer.render(scene, camera);
      return;
    }

    if (gameState === 'countdown') {
      countdownEl.style.display = 'block';
      countdownTimer -= dt;
      if (countdownTimer > 2) countdownEl.textContent = '3';
      else if (countdownTimer > 1) countdownEl.textContent = '2';
      else if (countdownTimer > 0) countdownEl.textContent = '1';
      else {
        countdownEl.textContent = 'GO!';
        gameState = 'racing';
        setTimeout(() => { countdownEl.style.display = 'none'; }, 550);
      }
      updateCamera(dt);
      renderer.render(scene, camera);
      return;
    }

    if (gameState === 'racing') {
      raceElapsed += dt;
      checkpointTimer -= dt;
      if (checkpointTimer <= 0) {
        checkpointTimer = 0;
        showFinishModal(true, 'Time ran out before reaching the next checkpoint! Tap brake before sharp corners.');
        return;
      }

      const car = playerRacer.carSpec || FALLBACK_CARS[0];
      const maxSpd = 38 + ((car.topSpeed || 75) / 100) * 18;
      const accelRate = 22 + ((car.accel || 75) / 100) * 18;
      const turnRate = 1.65 + ((car.handling || 75) / 100) * 1.15;

      const throttle = keys.gas || autoGas;
      if (throttle) {
        playerRacer.speed = Math.min(maxSpd, playerRacer.speed + accelRate * dt);
      } else if (keys.brake) {
        playerRacer.speed = Math.max(-10, playerRacer.speed - 36 * dt);
      } else {
        playerRacer.speed *= Math.pow(0.45, dt);
        if (Math.abs(playerRacer.speed) < 0.2) playerRacer.speed = 0;
      }

      let steer = 0;
      if (keys.left && !keys.right) steer = 1;
      else if (keys.right && !keys.left) steer = -1;

      const moveFactor = Math.min(1, Math.abs(playerRacer.speed) / 8);
      const revSign = playerRacer.speed >= -0.1 ? 1 : -1;
      if (steer !== 0 && Math.abs(playerRacer.speed) > 0.2) {
        playerRacer.yaw += steer * turnRate * moveFactor * revSign * dt;
      }

      playerRacer.x += Math.sin(playerRacer.yaw) * playerRacer.speed * dt;
      playerRacer.z += Math.cos(playerRacer.yaw) * playerRacer.speed * dt;

      const pTotalProg = (playerRacer.lap - 1) * splineData.totalLen + playerRacer.s;
      for (const r of racers) {
        if (r.isPlayer) continue;
        r.aiLaneTimer -= dt;
        if (r.aiLaneTimer <= 0) {
          r.aiLaneTimer = 1.6 + Math.random() * 2.2;
          const safeSpan = Math.max(1.5, roadHalfWidth - 2.2);
          r.aiTargetLane = (Math.random() * 2 - 1) * safeSpan;
        }
        r.lateral += (r.aiTargetLane - r.lateral) * Math.min(1, dt * 2.2);

        const rTotalProg = (r.lap - 1) * splineData.totalLen + r.s;
        const gap = pTotalProg - rTotalProg;
        let paceMult = 1.0;
        if (gap > 95) paceMult = 1.07;
        else if (gap < -110) paceMult = 0.94;

        r.speed = r.aiBaseSpeed * paceMult;
        let nextS = r.s + r.speed * dt;
        if (nextS >= splineData.totalLen) {
          nextS -= splineData.totalLen;
          r.lap += 1;
        }
        placeRacerAtSpline(r, nextS, r.lateral);
      }

      resolveVehicleCollisions();

      const near = findNearestTrackSample(playerRacer.x, playerRacer.z, lastPlayerSample);
      const sampleIdx = near.idx;
      const sm = splineData.samples[sampleIdx] || { t: 0, pos: new THREE.Vector3(), right: new THREE.Vector3(1, 0, 0), tangent: new THREE.Vector3(0, 0, 1) };
      const maxLat = roadHalfWidth - 1.3;

      if (Math.abs(near.signedLat) > maxLat) {
        const clampedLat = Math.sign(near.signedLat) * maxLat;
        playerRacer.x = sm.pos.x + sm.right.x * clampedLat;
        playerRacer.z = sm.pos.z + sm.right.z * clampedLat;
        playerRacer.speed *= Math.pow(0.65, dt);
        const roadYaw = yawFromTangent(sm.tangent);
        let diff = roadYaw - playerRacer.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerRacer.yaw += diff * Math.min(1, dt * 5);
      }

      playerRacer.mesh.position.set(playerRacer.x, 0.04, playerRacer.z);
      playerRacer.mesh.rotation.set(0, playerRacer.yaw, 0);

      const prevFrac = lastPlayerSample / SAMPLE_COUNT;
      const curFrac = sampleIdx / SAMPLE_COUNT;
      if (prevFrac > 0.75 && curFrac < 0.25 && playerRacer.speed > 5) {
        playerRacer.lap += 1;
        lastCheckpointIndex = 0;
        checkpointTimer = (currentTrack && currentTrack.checkpointTime) || 35;
        if (playerRacer.lap > TOTAL_LAPS) {
          playerRacer.finished = true;
          playerRacer.finishTime = raceElapsed;
          showFinishModal(false);
          return;
        }
      }
      lastPlayerSample = sampleIdx;
      playerRacer.s = curFrac * (splineData.totalLen || 1000);

      const cpQuarter = Math.floor(curFrac * 4);
      if (cpQuarter > lastCheckpointIndex) {
        lastCheckpointIndex = cpQuarter;
        checkpointTimer = Math.min(42, checkpointTimer + ((currentTrack && currentTrack.checkpointTime) || 35) * 0.52);
      }

      const dDist = currentTrack && currentTrack.districts ? currentTrack.districts : [];
      let dName = currentTrack ? currentTrack.name.toUpperCase() : 'HONG KONG';
      for (const d of dDist) {
        if (sm.t >= d.t) dName = d.name;
      }
      document.getElementById('district-text').textContent = dName;

      const upcomingIdx = (sampleIdx + 24) % SAMPLE_COUNT;
      const curv = (splineData.samples[upcomingIdx] && splineData.samples[upcomingIdx].curvature) || 0;
      let cornerLabel = 'STRAIGHT';
      let warnCorner = false;
      if (curv > 0.16) { cornerLabel = '◀ SHARP LEFT'; warnCorner = true; }
      else if (curv < -0.16) { cornerLabel = 'SHARP RIGHT ▶'; warnCorner = true; }
      else if (curv > 0.055) { cornerLabel = '◀ LEFT CURVE'; }
      else if (curv < -0.055) { cornerLabel = 'RIGHT CURVE ▶'; }
      document.getElementById('corner-text').textContent = cornerLabel;
      document.getElementById('info-pill').classList.toggle('warn', warnCorner);

      const kmh = Math.max(0, Math.round(playerRacer.speed * 3.4));
      document.getElementById('hud-speed').textContent = `${kmh} KM/H`;
      document.getElementById('rpm-fill').style.width = `${Math.min(100, (kmh / 195) * 100)}%`;
      document.getElementById('hud-pos').textContent = `${computePlayerPosition()}/8`;
      const timerEl = document.getElementById('hud-timer');
      timerEl.textContent = checkpointTimer.toFixed(1);
      timerEl.classList.toggle('low', checkpointTimer <= 8);
      document.getElementById('hud-lap').textContent = `${Math.min(TOTAL_LAPS, playerRacer.lap)}/${TOTAL_LAPS}`;
      const pct = Math.min(100, Math.round(((playerRacer.lap - 1 + sampleIdx / SAMPLE_COUNT) / TOTAL_LAPS) * 100));
      document.getElementById('hud-prog').textContent = `${pct}%`;

      drawRadar();
    }

    updateCamera(dt);
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    resizeGarage();
  });

  syncTierTabToSelectedTrack();
  renderTierTabs();
  renderMenuLists();
  refreshGaragePreview();
  buildWorldForTrack(save.selectedTrackIdx);
  updateRadioButtons();
  requestAnimationFrame(animate);
})();
