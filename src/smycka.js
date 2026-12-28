// ---------- herní smyčka: pevný krok, interpolace, vykreslení ----------
// Fyzika a pravidla (hraFyz) běží po KROK s, takže se hra chová stejně při 15 i 144 snímcích za sekundu.
// Obraz (hraObraz) běží jednou za snímek a polohu bere mezi posledními dvěma kroky.
const KROK = 1 / 60,
  DT_MAX = 0.25,
  plynule = [], // další pohyblivé objekty řízené v pevném kroku: plynule.push(mesh)
  IP_ = ['x', 'z', 'r', 'px', 'pz', 'pr', 'cr'],
  ip = { a: IP_.map(() => 0), b: IP_.map(() => 0), au: null, let: null, y: 0, y1: 0, n: 0, on: 0, L: [] };
let akum = 0,
  svetT = 0,
  mT = 0,
  mN = 0,
  tStart = 1e12,
  klidT = 1,
  ulozT = 0;
const pauza = () => !!hra && (!!hra.pauza || !$('pan').hidden);

function ipSeznam() {
  const L = ip.L;
  L.length = 0;
  if (hra.au) L.push(hra.au);
  else L.push(pan);
  if (vrat?.visible) L.push(vrat);
  if (hra.akt) {
    if (koule_) L.push(...koule_);
    if (hra.akt.mic) for (const p of hraci) if (p.visible) L.push(p);
    if (hra.akt.vl) L.push(kolo_, ...houp);
  }
  if (hra.akt?.baba) L.push(...deti);
  for (const q of plynule) if (q.visible) L.push(q);
}
function ipUloz() {
  const h = hra;
  ipSeznam();
  for (let i = 0; i < 7; i++) ip.a[i] = h[IP_[i]];
  ip.au = h.au;
  ip.let = h.let;
  ip.y = h.let ? h.let.y : 0;
  ip.n = 1;
  for (const q of ip.L) {
    const s = (q.ip_ ??= {
      p: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      p1: new THREE.Vector3(),
      q1: new THREE.Quaternion(),
    });
    s.p.copy(q.position);
    s.q.copy(q.quaternion);
  }
}
// na dobu obrazu nahradí skutečný stav mezipolohou; po skoku (návrat na silnici, nástup) ne
function ipZap() {
  const h = hra,
    k = akum / KROK;
  ip.on = 0;
  if (!ip.n || ip.au !== h.au || ip.let !== h.let || pauza()) return;
  const [x, z] = h.au ? ['x', 'z'] : ['px', 'pz'],
    i = h.au ? 0 : 3;
  if (Math.hypot(h[x] - ip.a[i], h[z] - ip.a[i + 1]) > 2.5) return;
  ip.on = 1;
  for (let j = 0; j < 7; j++) {
    const n = IP_[j],
      v = (ip.b[j] = h[n]),
      a = ip.a[j];
    h[n] = v - (n == 'r' || n == 'pr' || n == 'cr' ? uhel(v - a) : v - a) * (1 - k);
  }
  ip.b[6] -= h.cr;
  if (h.let) {
    ip.y1 = h.let.y;
    h.let.y = ip.y + (h.let.y - ip.y) * k;
  }
  for (const q of ip.L) {
    const s = q.ip_;
    s.p1.copy(q.position);
    s.q1.copy(q.quaternion);
    if (s.p.distanceToSquared(s.p1) > 6) continue;
    q.position.lerpVectors(s.p, s.p1, k);
    q.quaternion.slerpQuaternions(s.q, s.q1, k);
  }
}
function ipVyp() {
  if (!ip.on || !hra) return;
  ip.on = 0;
  for (let j = 0; j < 6; j++) hra[IP_[j]] = ip.b[j];
  hra.cr += ip.b[6]; // kamera mezitím mohla cr posunout
  if (hra.let && hra.let === ip.let) hra.let.y = ip.y1;
  for (const q of ip.L) {
    q.position.copy(q.ip_.p1);
    q.quaternion.copy(q.ip_.q1);
  }
}
function hraKroky(dt) {
  akum = Math.min(DT_MAX, akum + dt);
  const okno = $('pan').hidden;
  while (akum >= KROK - 1e-6) {
    akum = Math.max(0, akum - KROK);
    if (akum < KROK - 1e-6) ipUloz();
    hraFyz(KROK);
    sim.poKroku?.();
    if (!hra || hra.pauza || $('pan').hidden !== okno) {
      akum = 0;
      break;
    }
  }
}
// celý posun hry o dt bez interpolace (testy)
function hraKrok(dt) {
  if (!hra) return;
  if (dt > 0) hraKroky(dt);
  if (hra) hraObraz(dt);
}

function snimek(ms) {
  if (tStart > 1e11) tStart = ms;
  requestAnimationFrame(snimek);
  if (avatarSnimek(ms)) return;
  const dt = Math.max(0, Math.min(DT_MAX, (ms - t0) / 1000 || 0)),
    da = Math.min(0.1, dt),
    st = pauza();
  t0 = ms;
  // při pauze stačí obraz obnovit čtyřikrát za sekundu, s ostatními hráči na dohled šestnáctkrát
  if (st) {
    mT = ms;
    mN = 0;
    if ((klidT += dt) < (hraciVidet() ? 0.06 : 0.25)) return;
    klidT = 0;
  } else klidT = 1;
  if (let_) {
    let_.t = Math.min(1, let_.t + da / 1.6);
    const k = let_.t,
      s = k * k * (3 - 2 * k);
    cam.position.lerpVectors(let_.a, let_.b, s);
    cam.position.y += Math.sin(Math.PI * s) * let_.a.distanceTo(let_.b) * 0.12;
    orb.target.lerpVectors(let_.c, let_.d, s);
    if (k == 1) let_ = null;
  }
  const dh = st ? 0 : dt;
  svetT += dh;
  kouleKrok(da);
  if (hra) {
    if (dh) hraKroky(dh);
    if (hra) {
      ipZap();
      hraObraz(dh);
    }
  } else if (pes) window.pevna ? cam.rotation.set(smerP.p, smerP.y, 0, 'YXZ') : chuze(da);
  else {
    const g = vyska(cam.position.x, cam.position.z) + 2;
    orb.update();
    if (cam.position.y < g) cam.position.y = g;
  }
  cas_.value = svetT;
  vlnky.offset.x = -svetT / 9;
  obloha.position.copy(cam.position);
  for (let i = 0, n = Math.max(1, Math.ceil(dh / 0.05 - 1e-6)); i < n; i++) krok(dh / n, svetT);
  if (!dum) {
    travaKrok();
    if (!st) prizpusob(ms);
  }
  if (hra && !st && (ulozT += dt) > 10) {
    ulozT = 0;
    mistoUloz();
  }
  skupKrok(da);
  garKam();
  // stíny jdou s kamerou
  const c = pes || hra ? cam.position : orb.target,
    r =
      pes || hra
        ? hra?.let
          ? Math.min(420, 80 + hra.let.nad * 1.6)
          : 80
        : Math.min(420, Math.max(60, cam.position.distanceTo(c) * 0.95));
  if (sitR) {
    sitKrok();
    hraciKrok();
  }
  kvKrok(da);
  stinKrok(c, r);
  if (!pes && !hra) znacKrok();
  lampyKrok();
  ren.render(dum ? dum.sc : scene, cam);
  garKamZpet();
  ipVyp();
}
// přechod mezi stavem Dnes a Návrh
function skupKrok(dt) {
  const c = navrh ? 1 : 0;
  for (let m = 1; m < 10; m++) {
    const s = skup[m];
    if (s.k === c && s.hot === c) continue;
    s.hot = s.k;
    s.k = klid ? c : s.k + Math.max(-dt * 2.2, Math.min(dt * 1.4, c - s.k));
    const e = 1 - (1 - s.k) ** 3;
    s.g.visible = s.k > 0.01;
    s.g.scale.y = Math.max(0.001, e);
    for (const p of s.pl) {
      p.visible = s.k > 0.01;
      p.material.opacity = e;
    }
  }
  skup.lampy.visible = navrh;
  for (const q of jenDnes) q.visible = !navrh;
}
function znacKrok() {
  for (const m in znac) {
    const [x, z] = D.mista[m];
    V3.set(x, vyska(x, z) + 9, z).project(cam);
    const on = V3.z < 1 && Math.abs(V3.x) < 1.05 && Math.abs(V3.y) < 1.05;
    znac[m].style.visibility = on ? '' : 'hidden';
    if (on)
      znac[m].style.transform = `translate(${((V3.x + 1) / 2) * innerWidth - 17}px,${((1 - V3.y) / 2) * innerHeight - 17}px)`;
  }
}
