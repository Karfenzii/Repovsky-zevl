// ---------- pohyb pěšky: rozběh a dojezd, klouzání podél zdí, výskok a přelezení nízké překážky ----------
const NIZKE = { lavice: 0.5, stul: 0.8, kvet: 0.65, zahon: 0.7, kola: 0.8 };
let nizM, rekM;
// rastr 1 m: výška nízkých plotů (v decimetrech) a koryto řeky
function chuzeInit() {
  const c = document.createElement('canvas');
  c.width = D.W;
  c.height = D.H;
  const x = c.getContext('2d', { willReadFrequently: true }),
    cti = () => {
      const d = x.getImageData(0, 0, D.W, D.H).data,
        o = new Uint8Array(D.W * D.H);
      for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] > 50 ? 1 : 0;
      x.clearRect(0, 0, D.W, D.H);
      return o;
    },
    cara = (a, b, e, f) => {
      x.beginPath();
      x.moveTo(a + D.W / 2, b + D.H / 2);
      x.lineTo(e + D.W / 2, f + D.H / 2);
      x.stroke();
    };
  x.lineWidth = 0.8;
  for (const [t, g, a, , b, e, , f] of D.ploty) if (g == 1 || (!g && 'PWLMTKCNVAEXU'.includes(t))) cara(a, b, e, f);
  nizM = cti();
  x.lineCap = 'round';
  for (const [w, l] of D.klen) {
    x.lineWidth = w + 0.4;
    for (let i = 3; i < l.length; i += 3) cara(l[i - 3], l[i - 1], l[i], l[i + 2]);
  }
  rekM = cti();
}
const bunka = (x, z) => Math.floor(z + D.H / 2) * D.W + Math.floor(x + D.W / 2),
  vRece = (x, z) => (rekM || chuzeInit(), rekM)[bunka(x, z)] > 0 && !naMostu(x, z);
// plot, který se dá přelézt a přes který je vidět
const nizky = (x, z) => (nizM || chuzeInit(), nizM)[bunka(x, z)] > 0;
// lavičky, truhlíky a stromky návrhu, v Dnes nestojí; obdélník podle natočení
const PRV = {
  lavice: [0.95, 0.28],
  stul: [0.95, 0.9],
  kvet: [1, 0.5],
  zahon: [1.7, 0.65],
  kola: [1.5, 0.4],
  pitko: [0.2, 0.2],
  vyveska: [1, 0.1],
  strom: [0.25, 0.25],
  strom_m: [0.2, 0.2],
  tresen: [0.2, 0.2],
  lampa: [0.1, 0.1],
};
let prvG;
function prvek(x, z, r) {
  if (!navrh) return null;
  if (!prvG) {
    prvG = {};
    for (const p of D.prvky) {
      if (!PRV[p[0]]) continue;
      for (const a of [-2, 2])
        for (const b of [-2, 2]) (prvG[Math.floor((p[1] + a) / 4) + ',' + Math.floor((p[3] + b) / 4)] ??= new Set()).add(p);
    }
  }
  for (const p of prvG[Math.floor(x / 4) + ',' + Math.floor(z / 4)] || []) {
    const [c, n] = vpred(p[4]),
      a = x - p[1],
      b = z - p[3],
      [w, d] = PRV[p[0]];
    if (Math.abs(a * c + b * n) < w + r && Math.abs(a * n - b * c) < d + r) return p;
  }
  return null;
}
const pesKmen = (x, z, r) => {
  const p = prvek(x, z, r);
  if (p) return p;
  const a = Math.floor(x / 4),
    b = Math.floor(z / 4);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      for (const k of kmeny?.[a + i + ',' + (b + j)] || []) if (!k[3] && Math.hypot(k[0] - x, k[1] - z) < k[2] + r) return k;
  return null;
};
// výška nízké překážky v místě, 0 volno, 9 nepřekročitelné
function prekazka(x, z) {
  if (dum) return 9;
  let v = plotU(x, z, 0.24);
  if (v > 2) return 9;
  if (!volnoZdi(x, z)) {
    if (!v && !(nizM || chuzeInit(), nizM)[bunka(x, z)]) return 9;
    v = Math.max(v, 1.3);
  }
  const p = pesKmen(x, z, 0.2);
  if (p) {
    if (!NIZKE[p[0]]) return 9;
    v = Math.max(v, NIZKE[p[0]]);
  }
  return uvnitr(x, z) ? 9 : v;
}
const PSM = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
function pesVolno(x, z, vys = 0) {
  if (dum) return rdVolno(x, z);
  if (plotU(x, z, 0.3)) return false;
  for (const [a, b] of PSM) if (!volnoZdi(x + a * 0.28, z + b * 0.28)) return false;
  const p = pesKmen(x, z, 0.28);
  return !(p && !(NIZKE[p[0]] < vys)) && !uvnitr(x, z);
}
// kam se dá přelézt: první volné místo za nízkou překážkou ve směru u
function prelez(u, max) {
  const h = hra,
    [c, n] = vpred(u);
  let v = 0;
  for (let d = 0.25; d < 2.7; d += 0.12) {
    const x = h.px + c * d,
      z = h.pz + n * d,
      p = prekazka(x, z);
    if (p > max) return null;
    v = Math.max(v, p);
    if (v && !p && pesVolno(x + c * 0.15, z + n * 0.15)) return [x + c * 0.15, z + n * 0.15, v];
    if (!v && d > 1) return null;
  }
  return null;
}
// fáze kroku tak, aby došlápnutá noha neklouzala po zemi
const krokFaze = (v, am, be, m = 1) => (v * 2 * Math.PI) / (dvojkrok(Math.max(0.2, am), be) * m);
// otočení hlavy se do shaderu posílá spolu s během
const hlava = (be, y) => be + 2 * Math.round((clamp(y, -1.4, 1.4) + 1.5) * 50);
function pesKrok(dt) {
  const h = hra,
    f = plyn() - brzda(),
    s = -vlevo();
  if (h.pel) return prelezKrok(dt);
  h.pv ??= 0;
  h.vys ??= 0;
  h.vy ??= 0;
  let u = h.pr,
    cil = 0;
  if (f || s) {
    const th = Math.atan2(s, f);
    if (h.zam && Math.abs(uhel(th - h.zam.T)) > 0.44) h.zam = null;
    h.zpt = Math.abs(th) > 2.6 ? (h.zpt || 0) + dt : 0;
    if (!h.zam && h.zpt > 0.45) h.zam = { T: th, U: h.cr - th };
    u =
      (h.zam ? h.zam.U : h.cr - th) +
      Math.sin(h.dech * 1.3) * Math.min(0.9, h.prom * 0.5) +
      (h.toc > 0 ? Math.sin(h.dech * 3) * 0.6 : 0);
    const mk = Math.min(1, Math.hypot(f, s));
    cil =
      kl.ShiftLeft || kl.ShiftRight ? 6.6 : kou.m > 0 ? (mk < 0.6 ? 0.8 + mk * 3.2 : 2.72 + (mk - 0.6) * 7.2) : h.akt?.beh || 2.6;
    cil *= (h.sil > 0 ? 1.2 : 1) * (h.kouri > 0 ? 0.85 : 1);
    const brod = h.vys < 0.2 && vRece(h.px, h.pz);
    if (brod) {
      cil *= 0.45;
      if (!h.brod) zprava('Brr, Klenice studí. Přes most je to suchou nohou.', 3);
    }
    h.brod = brod;
    // nejdřív se natočí, pak vyrazí; v běhu zatáčí obloukem
    const o = uhel(u - h.pr),
      ot = Math.min(Math.abs(o) * 12, h.pv > 4 ? 8 : 13) * dt;
    h.pr += Math.sign(o) * Math.min(Math.abs(o), ot);
    cil *= Math.abs(o) > 2 ? 0.15 : Math.max(0.35, Math.cos(o * 0.8));
    // pohled se sám stáčí za směrem chůze; rovně zpátky jde postava na kameru
    const a_ = uhel(u - h.cr),
      w_ =
        h.ct < 1.2 || (h.akt?.mic && kl.Space)
          ? 0
          : h.zam
            ? Math.max(-3, Math.min(3, a_ * 4))
            : Math.sign(a_) * Math.min(1.5, Math.max(0, Math.abs(a_) - 0.21) * 1.3);
    h.ws = (h.ws || 0) + (w_ - (h.ws || 0)) * Math.min(1, dt * 6);
    h.cr += h.ws * dt;
  } else {
    h.zam = null;
    h.zpt = 0;
    h.ws = 0;
  }
  if (h.vys <= 0 || cil > h.pv) h.pv += clamp(cil - h.pv, -(cil ? 15 : 18) * dt, (h.pv < 2 ? 12 : 8) * dt);
  // výskok; před lavičkou nebo plotem se rovnou přeleze
  if (kl.Space && !h.akt && !h.mise?.z?.foto && !h.skD && h.vys <= 0) {
    const p = prelez(h.pr, 1.4);
    if (p) return prelezStart(p);
    h.vy = 3.7;
    h.vys = 0.01;
    zv('skok');
  }
  h.skD = kl.Space;
  if (h.vys > 0) {
    h.vy -= 11 * dt;
    h.vys += h.vy * dt;
    if (h.vys <= 0) {
      zv('dopad', -h.vy);
      dosed(h, -h.vy);
      h.vys = h.vy = 0;
    }
  }
  dosedKrok(h, dt);
  let zb = h.pv * dt,
    usel = 0;
  while (zb > 1e-5) {
    const k = Math.min(zb, 0.12);
    zb -= k;
    const d = pesPosun(k);
    usel += d;
    if (d < k * 0.2) break;
  }
  const v = dt > 0 ? usel / dt : 0;
  if (h.pv > 0.8 && v < h.pv * 0.25) {
    h.naz = (h.naz || 0) + dt;
    // do lavičky nebo truhlíku stačí chvíli tlačit
    if (h.naz > 0.22 && !h.akt) {
      const p = prelez(h.pr, 0.9);
      if (p) return prelezStart(p);
    }
    h.pv = Math.max(0.8, h.pv - 20 * dt);
  } else h.naz = 0;
  h.v = v;
  const am = v < 0.12 ? 0 : Math.min(1, 0.45 + v / 2.6),
    be = clamp((v - 1.9) / 3, 0, 1);
  h.pa = (h.pa || 0) + (am - (h.pa || 0)) * Math.min(1, dt * 10);
  h.pb = (h.pb || 0) + (be - (h.pb || 0)) * Math.min(1, dt * 7);
  h.faze += dt * krokFaze(v, h.pa, h.pb, pan.m);
  h.dech = (h.dech || 0) + dt;
  nohy.dt = dt;
  nohy.st = !f && !s;
  pesPostav();
}
function pesPosun(k) {
  const h = hra;
  if (!pesVolno(h.px, h.pz, h.vys)) {
    // stojí v překážce (vystoupil u zdi, auto najelo): nejbližší volné místo
    for (let r = 0.2; r < 4; r += 0.2)
      for (const [a, b] of PSM)
        if (pesVolno(h.px + a * r, h.pz + b * r, h.vys)) {
          h.px += a * Math.min(r, 0.15);
          h.pz += b * Math.min(r, 0.15);
          return k;
        }
  }
  for (const o of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.45, -1.45]) {
    const w = o && (h.klz || 1) < 0 ? -o : o,
      [c, n] = vpred(h.pr + w),
      l = k * Math.cos(w),
      x = h.px + c * l,
      z = h.pz + n * l;
    if (pesVolno(x, z, h.vys) && (!w || pesVolno(x + c * 0.12, z + n * 0.12, h.vys))) {
      h.px = x;
      h.pz = z;
      if (w) h.klz = w;
      return l;
    }
  }
  return 0;
}
// dosednutí: kolena pérují, tělo se do země nezaboří
function dosed(h, v) {
  h.drv = (h.drv || 0) + Math.min(5, v) * 0.95;
}
function dosedKrok(h, dt) {
  h.dr ??= 0;
  h.drv ??= 0;
  h.drv += (-170 * h.dr - 19 * h.drv) * dt;
  h.dr = clamp(h.dr + h.drv * dt, -0.02, 0.24);
}
function prelezStart([x, z, v]) {
  const h = hra;
  h.pel = { t: 0, T: v > 1 ? 0.85 : 0.5, a: h.px, b: h.pz, x, z, v };
  h.vys = h.vy = h.naz = 0;
  h.skD = 1;
}
function prelezKrok(dt) {
  const h = hra,
    p = h.pel;
  p.t = Math.min(1, p.t + dt / p.T);
  const k = p.t * p.t * (3 - 2 * p.t);
  h.px = p.a + (p.x - p.a) * k;
  h.pz = p.b + (p.z - p.b) * k;
  h.vys = Math.sin(Math.PI * p.t) * (p.v + 0.12);
  h.v = h.pv = 2.4;
  h.dech = (h.dech || 0) + dt;
  h.pa = 0.9;
  h.pb = 0.8;
  h.faze += dt * 5;
  dosedKrok(h, dt);
  pesPostav(p.v > 1 && p.t < 0.3 ? 2 : 5);
  if (p.t >= 1) {
    h.pel = null;
    h.vys = 0;
    dosed(h, 2.2);
    zv('dopad', 2.5);
  }
}
// poloha těla pro došlápnuté nohy v měřítku postavy; po přenesení jinam (skok, vstup do domu) se otisky zapomenou
const nohy = { n: [], dt: 1 / 60, x: 0, z: 0, r: 0 };
function nohyN(N, x, z, r, m, skok) {
  x /= m;
  z /= m;
  if (skok || Math.hypot(x - N.x, z - N.z) > 1) N.n.length = 0;
  // skutečná rychlost: pod 0,7 m/s se nohy srovnají krokem, netáhnou se za tělem
  const v = N.dt > 0 ? Math.hypot(x - N.x, z - N.z) / N.dt : 0;
  N.v = skok ? 9 : (N.v || 0) + (v - (N.v || 0)) * 0.6;
  N.x = x;
  N.z = z;
  N.r = r;
  return N;
}
function pesPostav(ruce) {
  const h = hra,
    vz = h.vys > 0.08,
    y = h.v < 0.3 && !h.akt ? uhel(h.cr + h.co - h.pr) : 0;
  h.oth = (h.oth || 0) + ((Math.abs(y) < 2 ? clamp(y, -1, 1) : 0) - (h.oth || 0)) * 0.12;
  nohy.dr = h.dr || 0;
  nohy.sk = h.pel ? Math.cos(Math.PI * h.pel.t) : clamp((h.vy || 0) / 3.4, -1, 1);
  nohy.vp = h.pel ? 0.35 : hla((h.v - 1) / 3);
  nohy.op = !!h.pel;
  nohy.np = h.npr || 0;
  nohy.nk = h.nkl || 0;
  pan.hyb(
    h.faze,
    ruce || (vz ? 5 : h.pa),
    hlava(h.pb, h.oth),
    Math.sin(h.dech * 1.7),
    neseG(h),
    nohyN(nohy, h.px, h.pz, h.pr, pan.scale.x, h.vys > 0.02 || h.pel),
  );
  zmrzVRuce(pan, h.zmD, h.zmr > 0 && !h.ge && !dum && !h.akt);
  pivoVRuce(pan, dum && h.pul && !h.ge, h.pul == 2);
  pan.position.set(
    h.px,
    (dum ? dum.y : vyska(h.px, h.pz)) + (navrh && !dum && Math.hypot(h.px - 124, h.pz - 22) < 20 ? 0.1 : 0) + h.vys,
    h.pz,
  );
  // do zatáčky se nakloní, při rozběhu a brzdění přenese váhu
  const dt = 1 / 60,
    w = uhel(h.pr - (h.ppr ?? h.pr)) / dt,
    z = (h.v - (h.ppv ?? h.v)) / dt;
  h.ppr = h.pr;
  h.ppv = h.v;
  h.nkl = (h.nkl || 0) + (clamp(w * h.v * 0.02, -0.16, 0.16) - (h.nkl || 0)) * 0.1;
  h.npr = (h.npr || 0) + (clamp(z * 0.012, -0.1, 0.09) - (h.npr || 0)) * 0.1;
  pan.rotation.set(-h.nkl, h.pr, -h.npr, 'YZX');
}
