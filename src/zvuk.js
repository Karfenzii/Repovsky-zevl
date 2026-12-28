// ---------- zvuk: vše se skládá ve Web Audio; jen motory vozidel mají předem spočítané smyčky (motory.js) ----------
// Cesty: svet (motor, rádio, okolí; při pauze ztichne) a ui (mince, pivo, gong) → out (hlasitost) → omezovač.
// venku je část světa, kterou v autě tlumí karoserie. Stav hry se jen čte, zvukKrok běží každý snímek.
const ZV_UR = [0, 0.32, 0.62, 1],
  ZV_MAX = 22, // nejvíc krátkých zvuků naráz
  ZV_AUT = 4, // nejvíc slyšitelných cizích aut
  ZV_ZVON = [86.4, -6.6],
  ZV_PREV = [455, 265, 177, 133, 104]; // otáčky motoru na 1 m/s pro pět převodů
let zvUr = null,
  zvJinde = false,
  zvUspi = 0,
  zvCeka = false,
  zvChyba = null;
const zvKonec = p => p?.catch?.(() => {});
const zvCil = (p, v, k = 0.06) => {
  if (p.z !== undefined && Math.abs(p.z - v) <= Math.abs(p.z) * 0.01 + 1e-5) return;
  p.z = v;
  p.setTargetAtTime(v, zvuk.ctx.currentTime, k);
};

// ---- start, hlasitost, pauza
// c: vlastní kontext pro měření v testu; jinak se čeká na první klik nebo klávesu
function zvukStart(c) {
  zvUr ??= (uloz('zvuk') || 3) - 1;
  zvTlac();
  if (zvuk && !c) return zvukPauza();
  if (!c && navigator.userActivation && !navigator.userActivation.hasBeenActive) {
    if (zvCeka) return;
    zvCeka = true;
    const f = () => {
      for (const u of ['pointerup', 'keydown']) removeEventListener(u, f, true);
      zvCeka = false;
      if (hra) zvukStart();
    };
    for (const u of ['pointerup', 'keydown']) addEventListener(u, f, true);
    return;
  }
  try {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!c && !A) return;
    zvuk = zvGraf(c || new A({ latencyHint: 'balanced' }));
    radStan = null;
    // až po startu, ať nezdržuje načítání; kdo nastoupí dřív, stáhne si ho hned (zvMotor)
    setTimeout(motNacti, 1200);
    zvukPauza();
  } catch (e) {
    zvChyba = e;
    zvuk = null;
  }
}
addEventListener('blur', () => ((zvJinde = true), zvukPauza()));
addEventListener('focus', () => ((zvJinde = false), zvukPauza()));
for (const u of ['pointerup', 'keydown'])
  addEventListener(
    u,
    () => {
      if (zvJinde || (zvuk && zvuk.ctx.state != 'running')) {
        zvJinde = false;
        zvukPauza();
      }
    },
    true,
  );
// ztiší a uspí zvuk mimo hru, ve skryté stránce a bez fokusu; jinak ho plynule vrátí
// hlasy hráčů mají vlastní větev: kvůli nim zvuk běží i při pauze a bez fokusu, jen hra v něm mlčí
function zvukPauza() {
  if (!hra && hlMic) hlasVyp();
  if (!zvuk) return;
  const z = zvuk,
    hraje = !!hra && !hra.pauza && z.on && !document.hidden && !zvJinde;
  proudPauza(hraje);
  clearTimeout(zvUspi);
  zvCil(z.out.gain, hraje ? ZV_UR[zvUr] : 0, hraje ? 0.08 : 0.02);
  if (hraje || (hra && !document.hidden && hlasPotreba())) zvKonec(z.ctx.resume());
  else if (!z.ctx.startRendering) zvUspi = setTimeout(() => zvKonec(z.ctx.suspend()), 150);
}
function zvTlac() {
  $('hzv').textContent = zvUr ? 'Zvuk ' + zvUr : 'Ticho';
  $('hzv').setAttribute('aria-pressed', zvUr > 0);
  $('hzv').setAttribute('aria-label', zvUr ? `Hlasitost ${zvUr} ze 3` : 'Zvuk vypnutý');
}
// tlačítko přepíná 1, 2, 3, ticho
function zvukDal(n) {
  zvUr = n ?? ((zvUr ?? 2) + 1) % ZV_UR.length;
  uloz('zvuk', zvUr + 1);
  zvTlac();
  if (!zvUr) recTicho();
  if (!zvuk) return;
  zvuk.on = zvUr ? 1 : 0;
  zvukPauza();
}

// ---- graf
function zvGraf(c) {
  const G = (v, kam) => {
      const g = c.createGain();
      g.gain.value = v;
      if (kam) g.connect(kam);
      return g;
    },
    F = (t, f, q, kam) => {
      const n = c.createBiquadFilter();
      n.type = t;
      n.frequency.value = f;
      n.Q.value = q;
      if (kam) n.connect(kam);
      return n;
    },
    z = { ctx: c, on: zvUr ? 1 : 0, G, F, h: [], nMax: 0, zahoz: 0, buf: {}, vyr: [], t: c.currentTime, st: {} };
  // omezovač: kompresor srovná špičky, křivka zaručí, že nic nepřeteče
  const kon = c.createWaveShaper(),
    k = new Float32Array(2049),
    l = (z.lim = c.createDynamicsCompressor());
  for (let i = 0; i < k.length; i++) {
    const x = (i / 1024 - 1) * 2,
      a = Math.abs(x);
    k[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
  }
  kon.curve = k;
  kon.connect(c.destination);
  const pul = G(0.5, kon);
  l.threshold.value = -10;
  l.knee.value = 6;
  l.ratio.value = 12;
  l.attack.value = 0.002;
  l.release.value = 0.18;
  l.connect(pul);
  z.pred = G(0.8, l);
  z.out = G(0, z.pred);
  z.svet = G(1, z.out);
  z.ui = G(1, z.out);
  z.venF = F('lowpass', 16000, 0.5, z.svet);
  z.venku = G(1, z.venF);
  // společné šumy, ze kterých si filtry berou vítr, vodu, kola i silnici
  const sum = (n, hn) => {
    const s = c.sampleRate,
      L = Math.floor(n * s),
      P = Math.floor(0.2 * s),
      a = new Float32Array(L + P),
      b = c.createBuffer(1, L, s),
      o = b.getChannelData(0);
    let p = 0,
      q = 0,
      e = 0;
    for (let i = 0; i < a.length; i++) {
      const w = Math.random() * 2 - 1;
      if (hn) {
        p = 0.997 * p + w * 0.06;
        q = 0.96 * q + w * 0.12;
        a[i] = p + q + w * 0.04;
      } else a[i] = w;
    }
    // konec přejde do začátku bez švu
    for (let i = 0; i < L; i++) {
      const u = i < P ? i / P : 1;
      o[i] = a[i] * Math.sqrt(u) + (i < P ? a[L + i] * Math.sqrt(1 - u) : 0);
      e += o[i] * o[i];
    }
    e = 0.25 / Math.sqrt(e / L);
    for (let i = 0; i < L; i++) o[i] *= e;
    return b;
  };
  z.buf.bily = sum(2, 0);
  z.buf.hnedy = sum(5, 1);
  const smyc = b => {
    const s = c.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.start();
    return s;
  };
  z.smyc = smyc;
  z.bily = smyc(z.buf.bily);
  z.hnedy = smyc(z.buf.hnedy);
  z.vet = (s, t, f, q, kam) => {
    const g = G(0, kam),
      n = F(t, f, q, g);
    s.connect(n);
    return { f: n.frequency, g: g.gain, o: g };
  };
  z.vitr = z.vet(z.hnedy, 'bandpass', 380, 0.6, z.svet);
  z.svist = z.vet(z.bily, 'bandpass', 900, 1.2, z.svet);
  z.voda = z.vet(z.bily, 'bandpass', 900, 0.5, z.venku);
  z.sil = z.vet(z.hnedy, 'lowpass', 400, 0.3, z.venku);
  z.halaS = z.vet(z.hnedy, 'lowpass', 210, 0.8, z.svet);
  z.halaV = z.vet(z.bily, 'bandpass', 620, 1.4, z.svet);
  z.halaM = z.vet(z.bily, 'bandpass', 400, 9, z.svet);
  z.vlakS = z.vet(z.hnedy, 'lowpass', 700, 0.4, z.venku);
  // delší smyčky se dopočítají po jedné za snímek, aby start necukl
  z.buf.motor = zvMotorBuf(c, 0);
  z.auta = Array.from({ length: ZV_AUT }, () => {
    const p = c.createStereoPanner(),
      g = G(0, p),
      f = F('lowpass', 2000, 0.3, g),
      s = smyc(z.buf.motor),
      k = G(0.5, f);
    p.connect(z.venku);
    s.connect(f);
    z.bily.connect(k);
    const zak = G(1, f); // původní jednoduchý motor, než se stáhne pravý
    s.disconnect(f);
    s.connect(zak);
    return {
      q: null,
      s,
      k,
      f,
      g,
      p,
      d: 0,
      dd: 0,
      uv: 0,
      zak,
      sm: null,
      ot: 800,
      ply: 0,
      pr: 0,
      rz: -9,
      v0: 0,
      zr: 0,
      vm: 0,
      fz: 0,
    };
  });
  z.vyr = [
    () => (z.buf.plyn = zvMotorBuf(c, 1)),
    () => (z.buf.nafta = zvMotorBuf(c, 2)),
    () => (z.buf.zvon = zvZvonBuf(c)),
    () => {
      const g = G(0, z.venku);
      smyc(zvCvrciBuf(c)).connect(g);
      z.cvrci = g.gain;
    },
    () => {
      const p = c.createStereoPanner(),
        g = G(0, p),
        f = F('lowpass', 1500, 0.3, g);
      p.connect(z.ui);
      z.hosp = { g: g.gain, f: f.frequency, p: p.pan, vstup: f };
    },
  ];
  return z;
}
// smyčka motoru: 0 benzin volně, 1 benzin v tahu (obojí 2000 ot./min), 2 nafta (1000 ot./min)
function zvMotorBuf(c, d) {
  const s = 32000,
    n = d == 2 ? 24 : 32,
    zap = d == 2 ? 50 : 200 / 3,
    L = Math.round((n / zap) * s),
    b = c.createBuffer(1, L, s),
    o = b.getChannelData(0),
    valec = d == 2 ? [1, 0.86, 1.08, 0.93, 1.1, 0.9] : [1, 0.88, 1.06, 0.94],
    sl = [
      [
        [78, 0.6, 42],
        [156, 0.6, 55],
        [310, 0.42, 75],
        [620, 0.2, 120],
      ],
      [
        [78, 0.45, 42],
        [160, 0.65, 55],
        [330, 0.7, 75],
        [690, 0.55, 110],
        [1350, 0.3, 180],
      ],
      [
        [62, 0.55, 34],
        [128, 0.7, 50],
        [420, 0.45, 100],
        [1150, 0.35, 220],
        [2300, 0.1, 380],
      ],
    ][d];
  let e = 0,
    m = 0;
  for (let i = 0; i < n; i++) {
    const od = (i / n) * L + (Math.random() - 0.5) * 10,
      v = valec[i % valec.length] * (0.96 + Math.random() * 0.08);
    for (let j = 0; j < s * 0.11; j++) {
      const t = j / s;
      let y = 0;
      for (const [f, a, k] of sl) y += a * Math.exp(-t * k) * Math.sin(6.2832 * f * t);
      if (d) y += (Math.random() - 0.5) * 0.25 * Math.exp(-t * 90);
      o[Math.floor(od + j + L) % L] += y * v * Math.min(1, j / 24);
    }
  }
  for (const v of o) m += v / L;
  for (let i = 0; i < L; i++) e += (o[i] -= m) ** 2 / L;
  for (let i = 0; i < L; i++) o[i] *= 0.25 / Math.sqrt(e);
  return b;
}
function zvZvonBuf(c) {
  const s = 24000,
    b = c.createBuffer(1, s * 5, s),
    o = b.getChannelData(0),
    f = 587;
  for (const [k, a, d] of [
    [0.5, 0.3, 0.7],
    [1, 0.4, 1.1],
    [1.003, 0.2, 1.1],
    [1.19, 0.34, 1.5],
    [1.5, 0.16, 2.2],
    [2, 0.36, 2.4],
    [2.51, 0.14, 4],
    [3.01, 0.12, 5],
    [4.17, 0.08, 8],
  ])
    for (let i = 0; i < o.length; i++) {
      const t = i / s;
      o[i] +=
        0.4 * a * Math.exp(-t * d) * Math.sin(6.2832 * f * k * t) * Math.min(1, i / 40) * Math.min(1, (o.length - i) / 4000);
    }
  return b;
}
// tři cvrčci, každý jinak rychlý a v jiném uchu
function zvCvrciBuf(c) {
  const s = 24000,
    T = 6,
    b = c.createBuffer(2, s * T, s),
    K = [b.getChannelData(0), b.getChannelData(1)];
  for (const [f, n, p, v] of [
    [4150, 15, 0.25, 0.3],
    [4480, 13, 0.8, 0.22],
    [3890, 11, 0.55, 0.16],
  ])
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) {
        const od = Math.floor(((i + 0.2) / n) * T * s + j * 0.034 * s),
          L = 0.022 * s;
        for (let k = 0; k < L; k++) {
          const y = v * Math.sin((Math.PI * k) / L) ** 2 * Math.sin((6.2832 * f * k) / s);
          K[0][(od + k) % (T * s)] += y * Math.sqrt(1 - p);
          K[1][(od + k) % (T * s)] += y * Math.sqrt(p);
        }
      }
  return b;
}

// ---- krátké zvuky
// posluchač je hráč, směr dává kamera
function zvUcho() {
  const h = hra,
    e = cam.matrix.elements;
  return { x: h.au ? h.x : h.px, z: h.au ? h.z : h.pz, n: h.let?.nad || 0, rx: e[0], rz: e[2] };
}
function zvKde(x, z, dosah = 60) {
  const u = zvUcho(),
    dx = x - u.x,
    dz = z - u.z,
    d = Math.hypot(dx, dz, u.n);
  return {
    d,
    v: d > dosah ? 0 : (6 / (6 + d)) * (1 - (d / dosah) ** 2),
    p: Math.max(-0.85, Math.min(0.85, ((dx * u.rx + dz * u.rz) / (d + 4)) * 0.95)),
  };
}
// místo pro jeden zvuk; při plném počtu ustoupí nejméně důležitý
function zvHlas(delka, v = 1, o = {}) {
  const z = zvuk,
    c = z.ctx,
    t = c.currentTime,
    pri = o.pri ?? 1;
  let p = o.pan || 0;
  if (o.x !== undefined) {
    const k = zvKde(o.x, o.z, o.dosah);
    v *= k.v;
    p = k.p;
  }
  if (v < 0.002) return null;
  z.h = z.h.filter(h => h.k > t);
  if (z.h.length >= ZV_MAX) {
    const n = z.h.reduce((a, b) => (b.pri < a.pri || (b.pri == a.pri && b.k < a.k) ? b : a));
    z.zahoz++;
    if (n.pri > pri) return null;
    n.g.gain.setTargetAtTime(0, t, 0.008);
    for (const s of n.s) s.stop(t + 0.06);
    z.h.splice(z.h.indexOf(n), 1);
  }
  const g = z.G(v);
  let kam = g;
  if (p) {
    const q = c.createStereoPanner();
    q.pan.value = p;
    g.connect(q);
    kam = q;
  }
  kam.connect(o.bus || z.svet);
  const H = { g, k: t + delka, pri, s: [], t: t + 0.004 };
  z.h.push(H);
  z.nMax = Math.max(z.nMax, z.h.length);
  return H;
}
// náběh n, pak drží do b a doznívá s konstantou d; f2 je cílový tón
function zvTon(H, f, a, b, v, d = 0.04, typ = 'sine', f2 = 0, n = 0.004) {
  const c = zvuk.ctx,
    o = c.createOscillator(),
    k = c.createGain(),
    t = H.t + a;
  o.type = typ;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + Math.max(b, n) + d);
  k.gain.setValueAtTime(0, t);
  k.gain.linearRampToValueAtTime(v, t + n);
  k.gain.setTargetAtTime(0, t + Math.max(b, n), d);
  o.connect(k);
  k.connect(H.g);
  o.start(t);
  o.stop(t + Math.max(b, n) + d * 7);
  H.s.push(o);
  return o;
}
function zvSum(H, a, b, v, d, typ, f, q = 0.7, f2 = 0, n = 0.003) {
  const c = zvuk.ctx,
    s = c.createBufferSource(),
    l = c.createBiquadFilter(),
    k = c.createGain(),
    t = H.t + a;
  s.buffer = zvuk.buf.bily;
  s.loop = true;
  l.type = typ;
  l.Q.value = q;
  l.frequency.setValueAtTime(f, t);
  if (f2) l.frequency.exponentialRampToValueAtTime(f2, t + Math.max(b, n) + d * 2);
  k.gain.setValueAtTime(0, t);
  k.gain.linearRampToValueAtTime(v * 3, t + n);
  k.gain.setTargetAtTime(0, t + Math.max(b, n), d);
  s.connect(l);
  l.connect(k);
  k.connect(H.g);
  s.start(t, Math.random() * 1.5);
  s.stop(t + Math.max(b, n) + d * 7);
  H.s.push(s);
}
// jedním oscilátorem celá fráze: [začátek, délka, z tónu, na tón, síla]
function zvFraze(H, noty, typ = 'sine') {
  const c = zvuk.ctx,
    o = c.createOscillator(),
    k = c.createGain();
  let e = 0;
  o.type = typ;
  k.gain.setValueAtTime(0, H.t);
  for (const [a, d, f, f2, v] of noty) {
    const t = H.t + a;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + d);
    k.gain.setValueAtTime(0, t);
    k.gain.linearRampToValueAtTime(v, t + d * 0.25);
    k.gain.linearRampToValueAtTime(0, t + d);
    e = t + d;
  }
  o.connect(k);
  k.connect(H.g);
  o.start(H.t);
  o.stop(e + 0.02);
  H.s.push(o);
}
const zvR = (a, b) => a + Math.random() * (b - a);
// jméno: [délka, hlasitost, priorita, sběrnice, dosah v metrech, jak zní(H, s)]
const ZVUKY = {
  // --- výrobní haly
  pas: [
    0.3,
    0.09,
    0,
    'svet',
    26,
    H => (zvTon(H, 190 * zvR(0.9, 1.1), 0, 0, 0.3, 0.016, 'triangle', 120), zvSum(H, 0, 0, 0.3, 0.01, 'bandpass', 1250, 1.2)),
  ],
  cihla: [
    0.6,
    0.34,
    4,
    'svet',
    30,
    H => {
      for (const f of [640, 1010, 1490]) zvTon(H, f * zvR(0.95, 1.05), 0, 0, 0.32, 0.026, 'triangle');
      zvTon(H, 150, 0, 0, 0.6, 0.03, 'sine', 80);
      zvSum(H, 0, 0, 0.35, 0.014, 'bandpass', 2100, 0.9);
    },
  ],
  strepy: [
    0.9,
    0.36,
    4,
    'svet',
    30,
    H => {
      zvSum(H, 0, 0.01, 0.5, 0.04, 'bandpass', 1500, 0.7);
      for (let i = 0; i < 7; i++) zvTon(H, zvR(900, 2700), i * zvR(0.02, 0.055), 0, 0.24, 0.022, 'triangle');
    },
  ],
  bzuk: [0.5, 0.2, 5, 'ui', 0, H => [0, 0.16].forEach(a => zvTon(H, 150, a, 0.09, 0.42, 0.02, 'square', 0, 0.006))],
  strih: [
    0.7,
    0.2,
    1,
    'svet',
    26,
    H => (zvSum(H, 0, 0.12, 0.3, 0.03, 'highpass', 3600, 0.6, 0, 0.04), zvTon(H, 110, 0.13, 0, 0.6, 0.03, 'sine', 66)),
  ],
  pneu: [
    1,
    0.32,
    4,
    'svet',
    30,
    H => {
      zvSum(H, 0, 0.26, 0.34, 0.05, 'highpass', 2600, 0.6, 5200, 0.02);
      zvTon(H, 96, 0.24, 0.01, 0.8, 0.05, 'sine', 46);
      zvSum(H, 0.25, 0, 0.3, 0.02, 'lowpass', 800);
    },
  ],
  klik: [
    0.2,
    0.22,
    3,
    'ui',
    0,
    H => (zvTon(H, 720, 0, 0, 0.4, 0.014, 'triangle'), zvSum(H, 0, 0, 0.25, 0.006, 'bandpass', 2400, 1)),
  ],
  hydr: [
    1.6,
    0.2,
    3,
    'svet',
    30,
    H => (zvTon(H, 210, 0, 1.1, 0.24, 0.06, 'sawtooth', 330, 0.1), zvSum(H, 0, 1.1, 0.1, 0.06, 'bandpass', 900, 1.6, 0, 0.1)),
  ],
  pip: [0.4, 0.09, 1, 'svet', 30, H => zvTon(H, 1250, 0, 0.17, 0.5, 0.02, 'square', 0, 0.01)],
  tut: [
    0.9,
    0.16,
    5,
    'svet',
    160,
    (H, s, kam) => {
      for (const f of kam ? [185, 233, 277] : [392, 494]) {
        zvTon(H, f, 0, 0.42, 0.5, 0.05, 'sawtooth', 0, 0.015);
        zvTon(H, f * 2.004, 0, 0.42, 0.22, 0.05, 'square', 0, 0.015);
      }
    },
  ],
  cil: [
    1.6,
    0.2,
    5,
    'ui',
    0,
    H => {
      [660, 990].forEach((f, i) => {
        zvTon(H, f, i * 0.11, 0, 0.7, 0.16 + i * 0.09, 'triangle');
        zvTon(H, f * 3, i * 0.11, 0, 0.12, 0.05);
      });
    },
  ],
  vlak: [
    2.6,
    0.34,
    6,
    'venku',
    700,
    H => {
      for (const [a, b] of [
        [0, 0.55],
        [0.8, 1.7],
      ])
        for (const f of [311, 370, 466]) zvTon(H, f, a, b, 0.3, 0.09, 'sawtooth', 0, 0.05);
    },
  ],
  bum: [
    1.4,
    0.75,
    6,
    'svet',
    80,
    (H, s) => {
      if (razHotov()) return razNaraz(H, s);
      const v = Math.min(1, s / 22);
      zvTon(H, 95 + 30 * v, 0, 0.01, 0.14 + v * 0.6, 0.06 + v * 0.06, 'sine', 38);
      zvSum(H, 0, 0.015, 0.16 + v * 0.34, 0.04 + v * 0.09, 'lowpass', 700 + v * 2600, 0.6, 240);
      if (s > 6)
        for (const f of [283, 467, 731, 1190])
          zvTon(H, f * zvR(0.94, 1.06), 0.006, 0, 0.05 + v * 0.1, 0.05 + v * 0.1, 'triangle');
      if (s > 13) for (let i = 0; i < 6; i++) zvTon(H, zvR(2800, 6500), 0.05 + i * zvR(0.03, 0.08), 0, 0.05 * v, 0.03);
    },
  ],
  // ohnutý sloupek značky nebo lampy
  tyc: [
    0.8,
    0.5,
    4,
    'svet',
    60,
    (H, s) => {
      const v = Math.min(1, 0.3 + s / 20);
      if (razHotov()) {
        raz(H, 'tyc', 0, 0.8 * v, 0.8);
        return raz(H, 'plech', 0.03, 0.4 * v, 0.9);
      }
      for (const f of [310, 742, 1340]) zvTon(H, f * zvR(0.95, 1.05), 0, 0, 0.25 * v, 0.09, 'triangle');
      zvSum(H, 0, 0.004, 0.3 * v, 0.03, 'bandpass', 1200, 0.8);
    },
  ],
  dvere: [
    0.9,
    0.32,
    4,
    'svet',
    30,
    (H, s) => {
      zvSum(H, 0, 0, 0.35, 0.012, 'bandpass', 1900, 2);
      zvTon(H, 210, 0, 0, 0.2, 0.02, 'triangle');
      zvSum(H, 0.3, 0.01, 0.75, 0.035, 'lowpass', 620);
      zvTon(H, 88, 0.3, 0.01, 0.45, 0.045, 'sine', 55);
      zvSum(H, 0.325, 0, 0.2, 0.01, 'bandpass', 2600, 2);
    },
  ],
  // vzduchové brzdy: ostré syknutí a krátké dofouknutí
  vzduch: [
    0.9,
    0.3,
    3,
    'svet',
    55,
    (H, s) => {
      zvSum(H, 0, 0.16, 0.03 + s * 0.012, 0.07, 'bandpass', 3400, 0.8, 1700);
      zvSum(H, 0.3, 0.03, 0.05, 0.03, 'bandpass', 2600, 1);
    },
  ],
  // dveře autobusu: vzduch, křídla dojedou na doraz
  dverebus: [
    1.6,
    0.3,
    3,
    'svet',
    40,
    H => {
      zvSum(H, 0, 0.3, 0.09, 0.09, 'bandpass', 2300, 0.9, 1200);
      zvSum(H, 0.25, 0.6, 0.035, 0.05, 'lowpass', 520);
      zvTon(H, 96, 0.92, 0.01, 0.3, 0.04, 'sine', 62);
      zvSum(H, 0.92, 0.01, 0.12, 0.02, 'bandpass', 900, 1.2);
    },
  ],
  couva: [0.6, 0.16, 2, 'svet', 50, H => zvTon(H, 1250, 0, 0.42, 0.22, 0.012, 'square', 0, 0.006)],
  startér: [
    0.75,
    0.3,
    4,
    'svet',
    30,
    H => {
      for (let i = 0; i < 5; i++) {
        zvTon(H, 118 + i * 3, i * 0.075, 0.035, 0.4, 0.014, 'sawtooth', 96);
        zvSum(H, i * 0.075, 0.03, 0.22, 0.014, 'bandpass', 1500, 1.5);
      }
    },
  ],
  razeni: [
    0.3,
    0.32,
    2,
    'svet',
    30,
    (H, s) => {
      zvSum(H, 0, 0, 0.32, 0.014, 'bandpass', 780, 1.6);
      zvTon(H, 150, 0.004, 0, 0.4, 0.02, 'sine', 95);
      if (s > 6) zvSum(H, 0.05, 0.07, 0.28, 0.05, 'highpass', 3200, 0.5);
    },
  ],
  // auto v keři: listí a praskání větviček
  kere: [
    0.35,
    0.3,
    2,
    'svet',
    45,
    (H, s) => {
      const v = Math.min(1, s / 10);
      zvSum(H, 0, 0.03, 0.12 + v * 0.3, 0.07, 'bandpass', 3400 * zvR(0.8, 1.25), 0.7);
      zvSum(H, zvR(0.02, 0.07), 0, 0.08 + v * 0.16, 0.012, 'bandpass', 1500 * zvR(0.8, 1.3), 2);
    },
  ],
  // dutý plast: tupá rána a klapnutí víka
  popel: [
    0.7,
    0.5,
    3,
    'svet',
    60,
    (H, s) => {
      const v = Math.min(1, s / 14);
      zvTon(H, 165 * zvR(0.88, 1.12), 0, 0.004, 0.2 + v * 0.45, 0.05, 'sine', 88);
      zvTon(H, 402 * zvR(0.9, 1.1), 0, 0, 0.1 + v * 0.2, 0.03, 'triangle', 300);
      zvSum(H, 0, 0.004, 0.14 + v * 0.3, 0.03, 'bandpass', 900 + v * 700, 1.1);
      zvSum(H, zvR(0.07, 0.13), 0, 0.05 + v * 0.14, 0.02, 'bandpass', 1900, 1.4);
    },
  ],
  prsk: [
    0.35,
    0.4,
    1,
    'svet',
    50,
    (H, s) => {
      zvSum(H, 0, 0.001, 0.09 * s, 0.022, 'bandpass', 620 * zvR(0.7, 1.5), 0.8);
      zvTon(H, 120 * zvR(0.8, 1.2), 0, 0.002, 0.1 * s, 0.03, 'sine', 62);
    },
  ],
  blik: [0.09, 0.1, 0, 'svet', 20, (H, s) => zvSum(H, 0, 0, 1.6, 0.004, 'bandpass', s ? 2300 : 1750, 5)],
  asfalt: [
    0.22,
    0.2,
    1,
    'svet',
    40,
    (H, s) => {
      zvTon(H, 128 * zvR(0.9, 1.1), 0, 0, 0.22 * s, 0.017, 'sine', 72);
      zvSum(H, 0, 0, 0.3 * s, 0.012, 'bandpass', 1500 * zvR(0.8, 1.25), 0.9);
      zvSum(H, 0.035, 0.012, 0.09 * s, 0.022, 'highpass', 3000, 0.6, 0, 0.012);
    },
  ],
  trava: [
    0.3,
    0.24,
    1,
    'svet',
    40,
    (H, s) => {
      zvTon(H, 82, 0, 0, 0.25 * s, 0.02, 'sine', 58);
      zvSum(H, 0, 0.03, 0.2 * s, 0.032, 'bandpass', 3300 * zvR(0.8, 1.2), 0.6, 1700, 0.018);
      zvSum(H, 0.05, 0.015, 0.1 * s, 0.025, 'bandpass', 5200, 0.8, 0, 0.012);
    },
  ],
  lavka: [
    0.35,
    0.2,
    1,
    'svet',
    40,
    (H, s) => {
      zvTon(H, 148 * zvR(0.93, 1.07), 0, 0, 0.55 * s, 0.042, 'triangle', 118);
      zvTon(H, 393 * zvR(0.95, 1.05), 0, 0, 0.13 * s, 0.024);
      zvSum(H, 0, 0, 0.2 * s, 0.01, 'bandpass', 1100, 1);
    },
  ],
  skok: [0.4, 0.3, 3, 'svet', 40, H => zvSum(H, 0, 0.05, 0.4, 0.05, 'bandpass', 700, 0.8, 1900, 0.03)],
  dopad: [
    0.5,
    0.3,
    3,
    'svet',
    40,
    (H, s) => {
      const v = Math.min(1, 0.4 + s * 0.06);
      zvTon(H, 105, 0, 0.01, 0.8 * v, 0.04, 'sine', 48);
      zvSum(H, 0, 0.008, 0.5 * v, 0.03, 'lowpass', 1300, 0.6);
      zvSum(H, 0.05, 0.01, 0.12 * v, 0.03, 'highpass', 2500);
    },
  ],
  // auto po skoku: rána do pérování, zaduní karoserie a písknou pneumatiky
  dopadAuta: [
    0.9,
    0.5,
    5,
    'svet',
    70,
    (H, s) => {
      const v = Math.min(1, 0.35 + s * 0.1);
      if (razHotov()) {
        raz(H, 'dunt', 0, 0.8 * v, 0.7, 1500);
        raz(H, 'plech', 0.02, 0.22 * v, 0.7, 2600);
      }
      zvTon(H, 82, 0, 0.02, 0.95 * v, 0.09, 'sine', 38);
      zvSum(H, 0, 0.015, 0.7 * v, 0.06, 'lowpass', 900, 0.7);
      zvTon(H, 61, 0.17, 0.02, 0.4 * v, 0.07, 'sine', 40);
      zvSum(H, 0.03, 0.09, 0.22 * v, 0.07, 'bandpass', 1650, 5, 1150, 0.02);
    },
  ],
  mic: [
    0.35,
    0.32,
    3,
    'svet',
    55,
    (H, s) => {
      const v = Math.min(1, 0.25 + s * 0.12);
      zvTon(H, 205, 0, 0, 0.75 * v, 0.032, 'sine', 112);
      zvTon(H, 420, 0, 0, 0.2 * v, 0.018, 'triangle', 300);
      zvSum(H, 0, 0, 0.3 * v, 0.008, 'bandpass', 1400, 0.8);
    },
  ],
  // tenis: struny rakety a dopad míčku na antuku
  raketa: [
    0.3,
    0.34,
    4,
    'svet',
    60,
    (H, s) => {
      const v = Math.min(1, 0.35 + s * 0.1);
      zvTon(H, 520 * zvR(0.95, 1.06), 0, 0, 0.7 * v, 0.022, 'triangle', 330);
      zvTon(H, 1180, 0, 0, 0.18 * v, 0.03, 'sine', 980);
      zvSum(H, 0, 0, 0.4 * v, 0.007, 'bandpass', 2100, 0.8);
    },
  ],
  micek: [
    0.25,
    0.2,
    2,
    'svet',
    45,
    (H, s) => {
      const v = Math.min(1, 0.2 + s * 0.1);
      zvTon(H, 330, 0, 0, 0.55 * v, 0.018, 'sine', 190);
      zvSum(H, 0, 0, 0.3 * v, 0.012, 'bandpass', 1700, 0.7);
    },
  ],
  obruc: [
    0.9,
    0.3,
    3,
    'svet',
    60,
    H => {
      for (const f of [412, 655, 1043, 1580]) zvTon(H, f, 0, 0, 0.26, 0.09, 'triangle');
      zvTon(H, 130, 0, 0, 0.5, 0.05);
    },
  ],
  sit: [
    0.6,
    0.42,
    4,
    'svet',
    60,
    H => {
      zvSum(H, 0, 0.09, 0.42, 0.05, 'bandpass', 2600, 0.8, 5200, 0.03);
      zvSum(H, 0.12, 0.03, 0.2, 0.04, 'highpass', 5200, 0.6, 0, 0.02);
    },
  ],
  // stroj na točenou zmrzlinu: motor a tlustý proud
  stroj: [
    2.6,
    0.3,
    3,
    'ui',
    0,
    H => {
      // trojúhelník a dvě vyšší složky: hrany pily by v tichém hučení lupaly
      zvTon(H, 98, 0, 2, 0.2, 0.09, 'triangle', 104, 0.12);
      zvTon(H, 294, 0, 2, 0.05, 0.09, 'triangle', 312, 0.12);
      zvTon(H, 196, 0, 2, 0.08, 0.09, 'triangle', 206, 0.12);
      zvSum(H, 0, 2, 0.07, 0.09, 'bandpass', 900, 1.4, 1200, 0.15);
      zvSum(H, 0.1, 0, 0.3, 0.012, 'bandpass', 1700, 2);
      zvSum(H, 2.12, 0, 0.3, 0.012, 'bandpass', 1500, 2);
    },
  ],
  pivo: [
    3.2,
    0.4,
    4,
    'ui',
    0,
    H => {
      // proud do sklenice, tón stoupá, jak se plní; pak pěna a ťuknutí o stůl
      zvSum(H, 0, 1.5, 0.14, 0.09, 'bandpass', 620, 2.6, 1500, 0.09);
      zvSum(H, 0.05, 1.4, 0.09, 0.09, 'highpass', 3800, 0.5, 0, 0.12);
      for (let i = 0; i < 9; i++) zvTon(H, 420 + i * 65 + zvR(-40, 40), 0.15 + i * 0.15, 0.01, 0.09, 0.018, 'sine', 700 + i * 80);
      zvSum(H, 1.6, 0.4, 0.05, 0.22, 'highpass', 6000, 0.5, 0, 0.1);
      zvTon(H, 170, 2.25, 0, 0.3, 0.035, 'sine', 110);
      for (const f of [1870, 3120]) zvTon(H, f, 2.25, 0, 0.12, 0.08);
    },
  ],
  panak: [
    1.3,
    0.34,
    4,
    'ui',
    0,
    H => {
      for (let i = 0; i < 4; i++) zvTon(H, 330 + i * 40, i * 0.12, 0.02, 0.32, 0.022, 'sine', 560 + i * 50);
      for (const f of [2210, 3570, 5100]) zvTon(H, f, 0.66, 0, 0.16, 0.09);
      zvTon(H, 190, 0.66, 0, 0.35, 0.025);
    },
  ],
  mince: [
    1,
    0.2,
    4,
    'ui',
    0,
    H => {
      [0, 0.07, 0.17].forEach((a, i) => {
        for (const f of [3150, 4720, 6890]) zvTon(H, f * (1 + i * 0.055), a, 0, 0.3 - i * 0.05, 0.05 + i * 0.02);
        zvSum(H, a, 0, 0.12, 0.004, 'highpass', 5000);
      });
    },
  ],
  foto: [
    0.5,
    0.3,
    4,
    'ui',
    0,
    H => {
      zvSum(H, 0, 0, 0.6, 0.006, 'bandpass', 2600, 1);
      zvSum(H, 0.09, 0, 0.5, 0.01, 'bandpass', 1500, 1);
    },
  ],
  vrz: [
    0.6,
    0.2,
    1,
    'venku',
    45,
    (H, s) => {
      const f = s > 0 ? 610 : 520;
      zvFraze(
        H,
        [
          [0, 0.16, f, f * 1.22, 0.5],
          [0.17, 0.12, f * 1.3, f * 1.12, 0.3],
        ],
        'triangle',
      );
      zvFraze(H, [
        [0.01, 0.15, f * 2.7, f * 3.2, 0.12],
        [0.17, 0.1, f * 3.3, f * 2.9, 0.08],
      ]);
    },
  ],
  cink: [
    0.7,
    0.1,
    0,
    'ui',
    40,
    H => {
      for (const f of [2480, 4010, 5630]) zvTon(H, f * zvR(0.96, 1.04), 0, 0, 0.35, 0.06);
    },
  ],
  vystraha: [
    0.6,
    0.3,
    4,
    'venku',
    230,
    H => {
      for (const [f, v] of [
        [1180, 0.5],
        [1770, 0.3],
        [2960, 0.2],
        [592, 0.22],
      ])
        zvTon(H, f, 0, 0, v, 0.07);
      zvSum(H, 0, 0, 0.15, 0.004, 'bandpass', 3500, 1);
    },
  ],
  kolej: [
    0.4,
    0.4,
    2,
    'venku',
    260,
    H => {
      for (const a of [0, 0.13]) {
        zvTon(H, 118, a, 0, 0.3, 0.03, 'sine', 70);
        zvSum(H, a, 0.004, 0.4, 0.016, 'bandpass', 900, 1);
      }
    },
  ],
  bublina: [
    0.2,
    0.09,
    0,
    'venku',
    45,
    H => {
      const f = zvR(480, 1100);
      zvTon(H, f, 0, 0.012, 0.6, 0.016, 'sine', f * 1.7);
    },
  ],
  zvon: [
    5,
    0.5,
    5,
    'venku',
    900,
    H => {
      if (!zvuk.buf.zvon) return;
      const s = zvuk.ctx.createBufferSource();
      s.buffer = zvuk.buf.zvon;
      s.connect(H.g);
      s.start(H.t);
      H.s.push(s);
    },
  ],
};
// zahraj zvuk jménem; s je síla, x a z místo ve světě (bez něj zní u hráče)
function zv(d, s = 5, x, z) {
  vib(d, s, x, z);
  if (!zvuk?.on || !hra) return;
  zvuk.log?.push(d);
  try {
    const a = hra.akt;
    // úkoly hlásí jen bum a cil, u míče z toho uděláme míč, obroučku a síť
    if (a?.mic && x === undefined) {
      if (d == 'bum')
        d = s > 8 ? 'sit' : a.nazev == 'Basket' && koule_[1].position.y - vyska(hra.px, hra.pz) > 2.6 ? 'obruc' : 'mic';
      else if (d == 'cil') zv('sit', 5, hra.px, hra.pz);
    }
    if (d == 'vlak' && x === undefined) {
      const p = vlak[0].position;
      x = p.x;
      z = p.z;
    }
    const Z = ZVUKY[d] || ZVUKY.bum,
      o = { pri: Z[2], bus: zvuk[Z[3]], dosah: Z[4] || 60 };
    if (x !== undefined) Object.assign(o, { x, z });
    const H = zvHlas(Z[0], Z[1], o);
    if (H) Z[5](H, s, hra.au?.userData.l > 6);
  } catch (e) {
    zvSelhal(e);
  }
}
// chyba ve zvuku nesmí zastavit hru, radši ticho
function zvSelhal(e) {
  zvChyba = e;
  console.warn('zvuk vypnut:', e);
  const c = zvuk?.ctx;
  zvuk = null;
  if (!c?.startRendering) zvKonec(c?.close());
}

// ---- krok: čte stav hry a nastavuje cíle
function zvukKrok() {
  if (!zvuk?.on || !hra) return;
  try {
    const z = zvuk,
      h = hra,
      t = z.ctx.currentTime,
      stop = !$('pan').hidden,
      dt = Math.min(0.1, t - z.t);
    z.vyr.shift()?.();
    zvCil(z.svet.gain, stop ? 0 : 1, 0.05);
    zvUdalosti(z, h, t, stop);
    if (dt < 0.012) return;
    z.t = t;
    zvCil(z.venku.gain, dum?.hala ? 0.06 : dum ? 0.25 : h.au ? 0.5 : 1, 0.15);
    zvOzvena(z, t);
    zvCil(z.venF.frequency, h.au ? 1900 : 16000, 0.15);
    if (h.au && !stop) zvMotor(z, h, t, dt);
    zvAuta(z, t, stop ? 0 : dt);
    if (t > (z.okT || 0)) {
      z.okT = t + 0.3;
      zvOkoli(z, h, t, stop);
    }
    if (!stop) zvVlak(z, h, t, dt);
  } catch (e) {
    zvSelhal(e);
  }
}
// ozvěna v halách a na Radnici: odezva místnosti je šum, který doznívá a postupně tmavne; venku a na velmi nízké neběží
const ZV_OZV = { cihelna: [1.7, 0.34], kola: [1.3, 0.28], regaly: [2, 0.34], rad: [0.6, 0.24] };
function zvOdezva(c, T) {
  const s = c.sampleRate,
    n = Math.round(s * T),
    b = c.createBuffer(2, n, s);
  for (const k of [0, 1]) {
    const o = b.getChannelData(k);
    let y = 0;
    for (let i = Math.round(s * 0.012); i < n; i++) {
      const u = i / n;
      y += (Math.random() * 2 - 1 - y) * (0.55 - 0.45 * u);
      o[i] = y * Math.exp(-6.9 * u);
    }
  }
  return b;
}
function zvOzvena(z, t) {
  const id = dum && kvL != 3 ? (dum.hala ? dum.id : 'rad') : '',
    o = z.ozv;
  if (o && o.id != id) {
    if (!o.kon) {
      o.kon = t + 0.5;
      zvCil(o.g.gain, 0, 0.1);
    }
    if (t < o.kon) return;
    z.svet.disconnect(o.k);
    o.g.disconnect();
    z.ozv = null;
  }
  if (z.ozv || !ZV_OZV[id]) return;
  const [T, v] = ZV_OZV[id],
    k = z.ctx.createConvolver(),
    g = z.G(0, z.out);
  k.buffer = zvOdezva(z.ctx, T);
  z.svet.connect(k);
  k.connect(g);
  zvCil(g.gain, v, 0.2);
  z.ozv = { id, k, g };
}
function zvPovrch(x, z) {
  if (naMostu(x, z)) return x - moX(z) < -4.9 ? 'lavka' : 'asfalt';
  return naTrave(x, z) ? 'trava' : 'asfalt';
}
// jednorázové děje poznáme z rozdílu proti minulému snímku
function zvUdalosti(z, h, t, stop) {
  const s = z.st;
  if (s.h !== h) z.st = { h, au: null, pen: h.pen, let: !!h.let, kr: Math.floor(h.faze / Math.PI - 0.5), my: [], mv: [], hv: [] };
  const o = z.st;
  if (h.au !== o.au) {
    if (o.au) zvMotorPryc(z, t);
    zv('dvere');
    if (h.au) {
      zv('startér');
      zvMotorNovy(z, h, t);
    }
    o.au = h.au;
  }
  if (h.pen != o.pen) {
    zv(h.pen - o.pen == -200 && !h.nab ? 'foto' : 'mince');
    o.pen = h.pen;
  }
  if (!!h.let != o.let) {
    o.let = !!h.let;
    zv(o.let ? 'skok' : 'dopad', 4);
  }
  if (stop) return;
  const k = Math.floor(h.faze / Math.PI - 0.5);
  if (k != o.kr) {
    if (!h.au && !h.let && !h.akt?.vl && h.v > 0.3) zv(zvPovrch(h.px, h.pz), h.v > 4 ? 1 : 0.42 + h.v * 0.09);
    o.kr = k;
  }
  // míče: odraz je obrat z pádu nahoru
  if (h.akt?.mic && t > (o.mt || 0)) {
    const dt = t - (o.mt0 || 0);
    koule_.forEach((m, i) => {
      const y = m.position.y,
        v = dt > 0 && dt < 0.2 ? (y - o.my[i]) / dt : 0;
      if (m !== tenMic && o.mv[i] < -0.9 && v > -0.2 && !kl.Space) zv('mic', Math.min(5, -o.mv[i]), m.position.x, m.position.z);
      o.my[i] = y;
      o.mv[i] = v;
    });
    o.mt0 = t;
    o.mt = t + 0.012;
  }
  // houpačky vržou v krajní poloze, kolotoč každou půlotáčku
  if (houp)
    houp.forEach((g, i) => {
      if (Math.abs(g.a) > 0.12 && g.v * (o.hv[i] || 0) < 0) zv('vrz', g.a, g.position.x, g.position.z);
      o.hv[i] = g.v;
    });
  if (kolo_ && kolo_.v > 0.25) {
    const q = Math.floor(kolo_.rotation.y / 3.14159);
    if (q != o.ko && o.ko !== undefined) zv('vrz', -1, kolo_.position.x, kolo_.position.z);
    o.ko = q;
  }
  if ((vlakZ || posunZ) && provoz && t > (o.vy || 0)) {
    o.vy = t + 0.46;
    const b = (z.prej ??= bod(cesty.s3, PREJ));
    zv('vystraha', 5, b.x, b.z);
  }
  // kdo dlouho čeká za překážkou, zatroubí
  for (const q of auta) {
    const u = q.userData;
    if (u.cek > 3 && !u.zatr) zv('tut', 5, q.position.x, q.position.z);
    u.zatr = u.cek > 3;
  }
}

// ---- vlastní auto
function zvMotorNovy(z, h, t) {
  razNacti();
  const c = z.ctx,
    kam = h.au.userData.l > 6,
    vyst = z.G(0, z.svet),
    lp = z.F('lowpass', 600, 0.6, vyst),
    volne = z.G(1, lp),
    tah = z.G(0, lp),
    chci = motAuta(h.au),
    id = motHotov(chci) ? chci : -1,
    a = z.smyc(kam ? z.buf.nafta || z.buf.motor : z.buf.motor),
    b = z.smyc(kam ? z.buf.nafta || z.buf.motor : z.buf.plyn || z.buf.motor),
    pis = z.G(0, z.svet),
    pf = z.F('bandpass', 1000, 2.2, pis),
    osc = [1, 1.337].map(k => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 760 * k;
      o.k = k;
      o.connect(pf);
      o.start();
      return o;
    }),
    ps = z.G(0.5, pf);
  // zvolený motor nahradí obě základní smyčky
  if (id < 0) {
    a.connect(volne);
    b.connect(tah);
  }
  z.bily.connect(ps);
  z.m = {
    kam,
    id,
    sm: id < 0 ? null : motHraj(z, id, lp),
    gp: -9,
    pn: 0,
    pt: 0,
    vyst,
    lp,
    volne,
    tah,
    a,
    b,
    pis,
    pf,
    osc,
    ps,
    kola: z.vet(z.bily, 'lowpass', 500, 0.4, z.svet),
    dun: z.vet(z.hnedy, 'lowpass', 160, 0.7, z.svet),
    ot: 700,
    pr: 0,
    rz: 0,
    od: t + 0.32,
    bl: 0,
    bs: 0,
    bt: 0,
    bk: 0,
  };
}
function zvMotorPryc(z, t) {
  const m = z.m;
  if (!m) return;
  z.m = null;
  for (const g of [m.vyst.gain, m.pis.gain, m.kola.g, m.dun.g, ...(m.gum ? [m.gum.g.gain] : [])]) g.setTargetAtTime(0, t, 0.06);
  for (const s of [m.a, m.b, ...m.osc, ...(m.sm?.L.map(l => l.s) || []), ...(m.gum?.L.map(l => l.s) || [])]) s.stop(t + 0.6);
  z.zrus = [
    t + 0.6,
    () => {
      z.bily.disconnect(m.ps);
      m.kola.o.disconnect();
      m.dun.o.disconnect();
    },
  ];
}
// prudké ubrání plynu ve vyšších otáčkách: nespálené palivo práskne ve výfuku
function zvPrskani(m, g, n, t) {
  if (g > 0.6 && n > 0.5) m.gp = t;
  else if (g < 0.15 && t - m.gp < 0.2) {
    m.gp = -9;
    m.pn = m.sm.M.pr && 1 + Math.floor(Math.random() * m.sm.M.pr);
    m.pt = t + 0.08;
  }
  if (g > 0.3) m.pn = 0;
  if (m.pn > 0 && t > m.pt) {
    m.pn--;
    m.pt = t + zvR(0.06, 0.24);
    zv('prsk', zvR(3, 7));
  }
}
function zvMotor(z, h, t, dt) {
  let m = z.m;
  if (!m) return;
  // motor se právě stáhl, nebo ho hráč v pauze vyměnil
  if (m.id != motAuta(h.au)) {
    if (motHotov(motAuta(h.au))) {
      const { pr, rz, ot, od } = m;
      if (z.zrus) z.zrus[1]();
      zvMotorPryc(z, t);
      zvMotorNovy(z, h, t);
      m = Object.assign(z.m, { pr, rz, ot, od });
    } else motNacti(motAuta(h.au));
  }
  const v = Math.abs(h.v || 0),
    mrtvy = vrak(h.au),
    g = mrtvy ? 0 : Math.min(1, +plyn() || 0),
    k = m.kam ? 0.38 : 1,
    vo = m.kam ? 560 : 780,
    bok = Math.abs(h.bok || 0),
    tr = v > 0.5 || bok > 1 ? naTrave(h.x, h.z) : false;
  // převodovka: vyšší plyn drží otáčky déle, mezi řazeními půl vteřiny klid
  let ot = v * ZV_PREV[m.pr] * k;
  if (t > m.rz + 0.5 && t > m.od) {
    let p = m.pr;
    if (p < 4 && ot > (2400 + 3000 * g) * k) p++;
    else if (p > 0 && ot < (1250 + 900 * g) * k) p--;
    if (p != m.pr) {
      if (p > m.pr) zv('razeni', m.kam ? 12 : 4);
      m.pr = p;
      m.rz = t;
      ot = v * ZV_PREV[p] * k;
    }
  }
  ot = Math.max(ot, vo + g * (m.kam ? 500 : 1500)) + (tr ? 0 : Math.min(1200, bok * 130) * g * k);
  m.ot += (Math.min(ot, 6300 * k + 200) - m.ot) * (1 - Math.exp(-dt / 0.09));
  const raz = t - m.rz < 0.17 && m.rz ? 0.25 : 1,
    tah = g * raz,
    r = (m.ot * (1 + Math.sin(t * 7.3) * 0.004 + Math.sin(t * 2.1) * 0.006)) / (m.kam ? 1000 : 2000),
    n = Math.min(1, m.ot / (6000 * k));
  if (m.sm) {
    motNastav(z, m.sm, (m.kam ? motOt(m.sm.M, m.ot, 560, 2394) : motOt(m.sm.M, m.ot)) * (1 + Math.sin(t * 7.3) * 0.003), tah);
    zvCil(m.lp.frequency, 2600 + n * 3000 + tah * 3500, 0.06);
    zvCil(m.vyst.gain, mrtvy || t < m.od ? 0 : (0.08 + tah * 0.03 + n * 0.12) * m.sm.M.hl * (m.kam ? 1.35 : 1), 0.07);
    zvPrskani(m, g, n, t);
  } else {
    zvCil(m.a.playbackRate, r, 0.03);
    zvCil(m.b.playbackRate, r, 0.03);
    zvCil(m.volne.gain, 1 - tah * 0.7, 0.05);
    zvCil(m.tah.gain, tah * (m.kam ? 0.6 : 0.9), 0.05);
    zvCil(m.lp.frequency, 650 + n * 1500 + tah * 1500, 0.06);
    zvCil(m.vyst.gain, mrtvy || t < m.od ? 0 : (0.1 + tah * 0.11 + n * 0.07) * (m.kam ? 1.15 : 1), 0.07);
  }
  // velké vozidlo: po zastavení syknou vzduchové brzdy, při couvání pípá
  if (m.kam && !mrtvy) {
    m.vm = Math.max(m.vm || 0, v);
    if (v < 0.25 && m.vm > 2) {
      m.vm = 0;
      zv('vzduch', 6);
    }
    if (h.v < -0.4 && t > (m.pip || 0)) {
      m.pip = t + 1;
      zv('couva', 5);
    }
  }
  // kola: na asfaltu svistí, v trávě duní a šustí
  const w = Math.min(1, v / 30);
  zvCil(m.kola.g, (tr ? 0.24 : 0.17) * w ** 1.3, 0.1);
  zvCil(m.kola.f, tr ? 1500 : 420 + w * 1300, 0.1);
  zvCil(m.dun.g, tr ? Math.min(1, v / 8) * (0.2 + 0.09 * Math.sin(t * 31)) : w * 0.12, 0.05);
  // pneumatiky: pískot podle bočního skluzu nebo zablokovaných kol, na trávě jen dření
  const sm = Math.max(
    Math.min(1, Math.max(0, bok - 2.4) / 5) ** 0.6,
    kl.Space && v > 4 ? 0.45 : 0,
    v > 9 && brzda() > 0.8 && h.v > 0 ? 0.25 : 0,
  );
  if (razHotov() && !m.gum) m.gum = razGumy(z, z.svet);
  if (m.gum) razGumyKrok(m, tr ? 0 : sm, v, t, m.kam);
  zvCil(m.pis.gain, m.gum && !tr ? 0 : sm * (tr ? 0.07 : 0.17), sm ? 0.05 : 0.09);
  if (sm) {
    const f = tr ? 300 : 690 + sm * 260 + Math.sin(t * 23) * 25 + Math.sin(t * 9.7) * 40;
    for (const o of m.osc) zvCil(o.frequency, f * o.k, 0.03);
    zvCil(m.pf.frequency, tr ? 1800 : f * 1.5, 0.04);
    zvCil(m.ps.gain, tr ? 2.2 : 0.5, 0.05);
  }
  // blinkr: h.blik řídí hra (1, -1, 0); bez něj cvaká při pomalém delším zatáčení na silnici
  const s = h.blik ?? (v > 1 && v < 9 && Math.abs(h.st) > 0.16 && !tr && !naDrift(h.x, h.z) ? Math.sign(h.st) : 0);
  m.bs = s ? m.bs + dt : 0;
  if (s && (h.blik || m.bs > 0.6)) m.bl = t + (h.blik === undefined ? 0.7 : 0.05);
  if (t < m.bl && t > m.bt) {
    m.bt = t + 0.36;
    zv('blik', (m.bk ^= 1));
  }
}

// ---- cizí auta: čtyři nejbližší, směr podle kamery, Doppler ze změny vzdálenosti
function zvAuta(z, t, dt) {
  if (z.zrus && t > z.zrus[0]) {
    z.zrus[1]();
    z.zrus = null;
  }
  if (!dt) return;
  const u = zvUcho(),
    N = [];
  for (const q of auta) {
    if (!q.visible) continue;
    const d = Math.hypot(q.position.x - u.x, q.position.z - u.z, u.n);
    if (d < 95) N.push([d, q]);
  }
  N.sort((a, b) => a[0] - b[0]);
  if (N.length > ZV_AUT) N.length = ZV_AUT;
  for (const a of z.auta)
    if (a.q && !N.some(n => n[1] === a.q)) {
      a.q = null;
      a.uv = t + 0.25;
      zvCil(a.g.gain, 0, 0.05);
    } else if (!a.q && a.sm && t > a.uv) motCiziPryc(z, a);
  for (const [d, q] of N) {
    let a = z.auta.find(a => a.q === q);
    if (!a) {
      a = z.auta.find(a => !a.q && t >= a.uv);
      if (!a) continue;
      a.q = q;
      a.d = d;
      a.dd = 0;
      a.kam = q.userData.l > 6;
      a.v0 = Math.abs(q.userData.v || 0);
      a.zr = a.vm = a.pr = 0;
      a.fz = Math.random() * 6;
      motCiziPryc(z, a);
    }
    if (!a.sm && t > a.uv) {
      const i = motAuta(q);
      if (motHotov(i)) {
        a.sm = motHraj(z, i, a.f, MOT_CIZI);
        a.ot = a.sm.M.lo;
        a.ply = 0;
      } else if (t > 10) motNacti(i); // cizí motory až po rozběhu hry, ať nezdrží začátek
      zvCil(a.zak.gain, a.sm ? 0 : 1, 0.05);
    }
    const v = Math.abs(q.userData.v || 0),
      w = (d - a.d) / dt;
    a.dd += ((Math.abs(w) > 75 ? 0 : w) - a.dd) * Math.min(1, dt * 12);
    a.d = d;
    const ot = v < 5 ? 850 + v * 330 : v < 11 ? 1400 + (v - 5) * 220 : 1600 + (v - 11) * 110,
      k = zvKde(q.position.x, q.position.z, 95);
    const dop = 343 / (343 + a.dd * 1.3),
      sil = a.sm ? motCizi(z, a, v, t, dt, dop) : 1;
    zvCil(a.s.playbackRate, ((ot * (a.kam ? 0.62 : 1)) / 2000) * dop, 0.04);
    // kamion a autobus po zastavení upustí vzduch z brzd
    a.vm = Math.max(a.vm, v);
    if (a.kam && v < 0.2 && a.vm > 2) {
      a.vm = 0;
      zv('vzduch', 5, q.position.x, q.position.z);
    }
    zvCil(a.k.gain, Math.min(1, v / 14) * 0.9, 0.1);
    zvCil(a.f.frequency, 380 + (a.kam ? 3400 : 4200) * Math.exp(-d / 32), 0.08);
    zvCil(a.g.gain, k.v * ((a.kam && a.sm ? 0.24 : 0.16) + Math.min(1, v / 13) * 0.3) * (a.kam ? 1.5 : 1) * sil, 0.06);
    zvCil(a.p.pan, k.p, 0.05);
  }
}

// ---- okolí podle místa a hodiny
function zvOkoli(z, h, t, stop) {
  const u = zvUcho(),
    hod = (() => {
      const [a, b] = $('hod').textContent.split(':');
      return +a + +b / 60 || 0;
    })(),
    noc = noc_,
    nad = u.n,
    niz = Math.exp(-nad / 45),
    let_v = h.let ? Math.abs(h.let.v) + Math.abs(h.let.vy) : 0,
    por = 0.75 + 0.25 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1) + 0.12 * Math.sin(t * 1.1),
    // zem jen vánek, ve výšce a v rychlosti sílí
    vi = 0.05 + (h.let ? Math.min(0.2, nad * 0.0016) + Math.min(0.26, let_v * 0.008) : 0);
  zvCil(z.vitr.g, dum?.hala ? 0 : vi * por * (h.au ? 0.3 : 1), 0.4);
  // strojovna: hluboký hukot a ventilátory
  const ha = dum?.hala && !stop ? dum.hluk || 0 : 0;
  zvCil(z.halaS.g, ha * 0.11 * (0.9 + 0.1 * Math.sin(t * 2.3)), 0.3);
  zvCil(z.halaV.g, ha * 0.05, 0.3);
  // elektromotor vozíku stoupá s rychlostí
  const mo = ha ? Math.abs(dum.hra?.jizda && dum.vz ? dum.vz.v : 0) : 0;
  zvCil(z.halaM.g, Math.min(1, mo / 3) * 0.2, 0.08);
  zvCil(z.halaM.f, 260 + mo * 110, 0.08);
  zvCil(z.vitr.f, 260 + por * 160 + let_v * 14, 0.4);
  zvCil(z.svist.g, h.let ? Math.min(0.11, (let_v / 45) ** 1.5 * 0.11) : 0, 0.3);
  zvCil(z.svist.f, 700 + let_v * 22, 0.3);
  // voda: nejbližší bod koryta, širší koryto zní víc
  z.kor ??= D.klen.flatMap(([w, l]) => {
    const p = [];
    for (let i = 0; i < l.length; i += 3) p.push([l[i], l[i + 2], w]);
    return p;
  });
  let vm = 0,
    vb = null;
  for (const p of z.kor) {
    const d = Math.max(0, Math.hypot(p[0] - u.x, p[1] - u.z, nad) - p[2] / 2),
      v = d > 45 ? 0 : (1 - d / 45) ** 2 * Math.min(1, 0.2 + p[2] / 9);
    if (v > vm) {
      vm = v;
      vb = p;
    }
  }
  z.vm = vm;
  zvCil(z.voda.g, vm * 0.3, 0.4);
  zvCil(z.voda.f, 700 + 260 * Math.sin(t * 0.9) * Math.sin(t * 0.53), 0.4);
  // silnice I/16 je slyšet přes pole, v noci řidčeji
  const ds = Math.hypot(Math.sqrt(blizkoR(cesty.s1, u)[1]), nad);
  zvCil(z.sil.g, provoz ? (0.26 / (1 + ds / 70)) * (1 - noc * 0.45) * (0.85 + 0.15 * Math.sin(t * 0.6)) : 0, 0.6);
  zvCil(z.sil.f, 160 + 900 * Math.exp(-ds / 150), 0.6);
  if (z.cvrci) zvCil(z.cvrci, noc * niz * 0.12 * (hod < 4 || hod > 20 || noc > 0.6 ? 1 : 0.5), 0.8);
  if (z.hosp) {
    // hospoda žije od desíti do jedenácti, večer nejvíc; u stolu ji slyšíš i v nabídce
    const k = zvKde(...HOSP, 65),
      uv = (dum && !dum.hala) || (h.nab && k.d < 8),
      ot = hod >= 10 && hod < 23 ? (hod > 17 ? 1 : 0.6) : uv ? 0.35 : 0;
    z.hv = ot * (uv ? 1.1 : stop ? 0 : k.v ** 0.8 * (h.au ? 0.4 : 1));
    hovorKrok(z, z.hv > 0);
    zvCil(z.hosp.g, z.hv * 0.2, stop && !uv ? 0.05 : 0.3);
    zvCil(z.hosp.f, uv ? 3600 : 700 + 1700 * k.v, 0.3);
    zvCil(z.hosp.p, uv ? 0 : k.p, 0.3);
    if (z.hv > 0.12 && Math.random() < 0.025) zv('cink', 5, HOSP[0] + zvR(-3, 3), HOSP[1] + zvR(-3, 3));
  }
  zvZvonek(z, hod, t);
  if (stop) return;
  if (vm > 0.12 && Math.random() < vm * 0.9) zv('bublina', 5, vb[0], vb[1]);
  // ptáci: ráno a večer víc, v noci jen občas sova
  const ruch = noc < 0.5 ? (hod < 9 ? 1.5 : hod > 18 ? 1.2 : 0.8) * (1 - noc * 1.6) * Math.exp(-nad / 70) : 0;
  if (!h.au && Math.random() < 0.3 * 0.55 * ruch)
    zvPtak(ds > 120 && zvPovrch(u.x, u.z) == 'trava' && Math.random() < 0.3 ? 'skrivan' : null);
  if (!h.au && noc > 0.7 && Math.random() < 0.3 * 0.035 * niz) zvPtak('sova');
}
// zvon na návsi bije celou: když ji ukážou hodiny ve hře (počet úderů) a také v celou skutečnou hodinu
function zvZvonek(z, hod, t) {
  const c = Math.floor(hod + 0.001),
    s = new Date().getHours();
  if (z.hodH !== undefined && ((c != z.hodH && Math.abs(hod - c) < 0.35) || s != z.hodS)) {
    z.uder = c % 12 || 12;
    z.uderT = t + 0.3;
  }
  z.hodH = c;
  z.hodS = s;
  if (z.uder > 0 && t >= z.uderT) {
    z.uder--;
    z.uderT = t + 1.9;
    zv('zvon', 5, ...ZV_ZVON);
  }
}
function zvPtak(d) {
  d ??= ['kos', 'vrabec', 'vrabec', 'sykora', 'hrdlicka', 'kos', 'kukacka'][(Math.random() * 6.4) | 0];
  const n = [];
  let a = 0;
  if (d == 'kos') {
    for (let i = 0, k = 4 + ((Math.random() * 4) | 0); i < k; i++) {
      const l = zvR(0.1, 0.24),
        f = [1760, 1980, 2220, 2640, 2960][(Math.random() * 5) | 0];
      n.push([a, l, f, f * zvR(0.86, 1.2), 0.8]);
      a += l + zvR(0.02, 0.09);
    }
    for (let i = 0; i < 4; i++, a += 0.05) n.push([a, 0.04, zvR(4200, 5600), zvR(3600, 6000), 0.25]);
  } else if (d == 'vrabec')
    for (let i = 0, k = 2 + ((Math.random() * 5) | 0); i < k; i++, a += zvR(0.16, 0.34))
      n.push([a, 0.065, zvR(3300, 3900), zvR(4600, 5300), 0.6]);
  else if (d == 'sykora')
    for (let i = 0, k = 3 + ((Math.random() * 3) | 0); i < k; i++, a += 0.29)
      n.push([a, 0.09, 5300, 5150, 0.6], [a + 0.13, 0.11, 3900, 3850, 0.7]);
  else if (d == 'hrdlicka')
    for (let i = 0; i < 3; i++, a += 1.15)
      n.push([a, 0.18, 470, 520, 0.8], [a + 0.24, 0.42, 560, 530, 1], [a + 0.74, 0.2, 480, 455, 0.7]);
  else if (d == 'kukacka') for (let i = 0; i < 4; i++, a += 1.25) n.push([a, 0.16, 690, 670, 0.9], [a + 0.33, 0.24, 550, 535, 1]);
  else if (d == 'skrivan')
    for (let i = 0; i < 26; i++, a += zvR(0.05, 0.085)) n.push([a, 0.045, zvR(3000, 5200), zvR(3000, 5600), zvR(0.3, 0.6)]);
  else n.push([0, 0.5, 375, 360, 1], [1.2, 0.12, 370, 375, 0.6], [1.4, 0.12, 370, 375, 0.6], [1.6, 0.7, 385, 345, 1]);
  const H = zvHlas(n[n.length - 1][0] + 0.8, zvR(0.025, 0.09), { pan: zvR(-0.8, 0.8), pri: 0, bus: zvuk.venku });
  if (H) zvFraze(H, n);
}
function zvVlak(z, h, t, dt) {
  let v = 0,
    n = null;
  for (const w of posun_.v ? [...vlak, posun_.V[6]] : vlak)
    if (w.visible) {
      const k = zvKde(w.position.x, w.position.z, 420);
      if (k.v > v) {
        v = k.v;
        n = w;
      }
    }
  zvCil(z.vlakS.g, Math.min(0.55, v * 0.85), 0.15);
  if (!n) return;
  zvCil(z.vlakS.f, 220 + v * 1500, 0.15);
  if (v > 0.03 && t > (z.kolT || 0)) {
    z.kolT = t + 0.72;
    zv('kolej', 5, n.position.x, n.position.z);
  }
}
// pro testy
const zvukApi = {
  start: zvukStart,
  krok: () => (radioKrok(), zvukKrok()),
  zv,
  radio,
  dal: zvukDal,
  raz: {
    nacti: razNacti,
    hotov: razHotov,
    get buf() {
      return razBuf;
    },
    set buf(v) {
      razBuf = v;
    },
  },
  mot: { MOTORY, buf: motBuf, id: motId, nacti: motNacti, auta: motAuta },
  ptak: zvPtak,
  ZVUKY,
  STAN,
  get z() {
    return zvuk;
  },
  get rad() {
    return radStan;
  },
  // rádio z play.cz a hovor na Radnici
  ZIVE,
  vadne: radVadne,
  prelad: radPrelad,
  get naladeno() {
    return [rad, radHosp()];
  },
  get proud() {
    return proud;
  },
  hovor: async c => (hovorB ??= await hovorBuf(c)),
  get chyba() {
    return zvChyba;
  },
};
