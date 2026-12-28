// ---------- postoj a chůze: chodidlo se postaví na zem a kyčel s kolenem se k němu dopočítají ----------
// Jedna póza je 24 čísel: [kyčel L,P, koleno L,P | kotník L,P, odtažení nohy L,P | rameno L,P, loket L,P |
// odtažení paže L,P, vtočení paže L,P | otočení trupu, předklon, otočení hlavy, sklon hlavy | výška, posun do strany, sklon pánve, barva 5]
const POZ = 24;
let poT = 0; // čas pro dýchání a přenášení váhy
const mez = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  hla = x => ((x = mez(x)), x * x * (3 - 2 * x));
// délka dvojkroku a podíl opory podle rozsahu chůze a běhu
const dvojkrok = (am, be) => (am < 0.45 ? Math.max(0.15, am * 1.11) : 0.5 + 1.8 * (am - 0.45)) + 1.85 * be,
  opora = be => 0.62 - 0.28 * hla(be * 1.6) - 0.08 * be;
// jak se drží paže, když se stojí: [rameno L,P, loket L,P, odtažení L,P, vtočení L,P]
const PAZE = [
  [0.05, -0.02, 0.32, 0.38, 0.2, 0.22, 0.4, 0.34], // volně podél těla
  [0.2, 0.2, 0.62, 0.66, 0.04, 0.04, 0.95, 0.95], // ruce spojené vpředu
  [-0.02, -0.3, 0.24, 1.25, 0.05, 0.62, 0.4, 0.75], // ruka v bok
  [-0.42, -0.42, 0.75, 0.75, 0.12, 0.12, 1.5, 1.5], // ruce za zády
  [0.3, 0.22, 1.42, 1.5, 0.05, 0.05, 1.28, 1.35], // založené
];
// Skok podle toho, jak rychle tělo letí: [odraz, vrchol, dopad], zvlášť s rozběhem a z místa.
// [kyčel L,P, koleno L,P, kotník L,P | rameno L,P, loket L,P, odtažení L,P, vtočení L,P | předklon]
const SKOK = [
    [
      [0.95, -0.42, 1.15, 0.45, -0.25, -0.75, -0.55, 0.95, 1.05, 1.3, 0.25, 0.25, 0.2, 0.2, -0.16],
      [0.92, 0.0, 1.2, 1.05, -0.2, -0.65, -0.1, 0.6, 0.95, 1.05, 0.55, 0.55, 0.2, 0.2, -0.2],
      [0.5, -0.12, 0.4, 0.5, 0.0, -0.45, 0.35, 0.25, 0.7, 0.75, 0.75, 0.75, 0.2, 0.2, -0.1],
    ],
    [
      [0.02, -0.04, 0.14, 0.18, -0.75, -0.8, 1.5, 1.4, 0.75, 0.8, 0.3, 0.3, 0.15, 0.15, 0.02],
      [0.62, 0.5, 1.12, 1.02, -0.3, -0.35, 0.55, 0.6, 0.75, 0.85, 0.65, 0.65, 0.2, 0.2, -0.16],
      [0.3, 0.2, 0.42, 0.38, -0.12, -0.16, 0.25, 0.2, 0.55, 0.6, 0.8, 0.8, 0.2, 0.2, -0.08],
    ],
  ],
  // přelézání: ruce se opřou o překážku a odtlačí
  OPORA = [
    [1.45, 1.35, 0.7, 0.8, 0.12, 0.12, 0.35, 0.35],
    [0.55, 0.45, 0.35, 0.4, 0.2, 0.2, 0.5, 0.5],
    [-0.15, 0.1, 0.6, 0.7, 0.5, 0.5, 0.3, 0.3],
  ],
  tri = (K, s, j) => (s > 0 ? K[1][j] + (K[0][j] - K[1][j]) * hla(s) : K[1][j] + (K[2][j] - K[1][j]) * hla(-s));
const _p = new Float32Array(POZ),
  _x = [0, 0],
  _y = [0, 0],
  _w = [0, 0],
  _r = [0, 0],
  _y0 = [0, 0]; // výška chodidla v cyklu kroku
// Došlápnutá noha drží na místě: N.n[i] = poslední otisk ve světě, výsledek je odchylka [vpřed, do strany, výš] od cyklu kroku.
// Za chůze se odchylka vrátí při přenášení nohy; kdo se zastaví nebo otočí na místě, srovná nohy krátkým úkrokem.
const NOHA = [0, 0, 0];
function nohaDrz(N, i, u, op, g, X, Z, m, y, y2) {
  const n = (N.n[i] ??= { k: 0, s: 0, c: 0, d: 0, x: 0, z: 0, a: 0, b: 0, q: 0 }),
    j = N.n[1 - i],
    co = Math.cos(N.r),
    si = Math.sin(N.r),
    // kdo chce stát, srovná nohy už při posledním půlmetru; noha ve vzduchu nejdřív dopadne
    klid_ = g < 0.35 || (N.st && N.v < 0.7 && y < 0.03 * m);
  let v = 0;
  if (n.s > 0 && klid_) {
    // úkrok
    n.s = Math.max(0, n.s - N.dt / 0.24);
    const k = 1 - hla(1 - n.s);
    n.c = n.a * k;
    n.d = n.b * k;
    v = 0.055 * m * Math.sin(Math.PI * (1 - n.s));
    n.k = 0;
  } else if (klid_ || u < op) {
    n.s = 0;
    if (n.k) {
      const dx = n.x - N.x,
        dz = n.z - N.z;
      n.c = dx * co - dz * si - X;
      n.d = dx * si + dz * co - Z;
      const e = Math.hypot(n.c, n.d),
        // dál než na dosah nohy se otisk neudrží
        w = Math.hypot(X + n.c, Z + n.d),
        L = 0.62 * m;
      if (w > L) {
        n.c = ((X + n.c) * L) / w - X;
        n.d = ((Z + n.d) * L) / w - Z;
      }
      if (klid_ && e > 0.07 * m && !(j?.s > 0) && y2 < 0.03 * m) {
        n.s = 1;
        n.a = n.c;
        n.b = n.d;
      }
    }
    n.k = klid_ ? 2 : 1;
  } else {
    // přenášená noha se vrací do cyklu
    const q = (u - op) / (1 - op);
    if (n.k || n.s) {
      n.a = n.c;
      n.b = n.d;
      n.q = Math.min(0.7, q);
      n.k = n.s = 0;
    }
    const k = 1 - hla(((q - n.q) / (1 - n.q)) * 1.25);
    n.c = n.a * k;
    n.d = n.b * k;
  }
  n.x = N.x + (X + n.c) * co + (Z + n.d) * si;
  n.z = N.z - (X + n.c) * si + (Z + n.d) * co;
  NOHA[0] = n.c;
  NOHA[1] = n.d;
  NOHA[2] = v + (X + n.c) * (N.np || 0) - (Z + n.d) * (N.nk || 0); // náklon celého těla by nohu zatlačil pod zem
}
// N: {x, z, r poloha a natočení těla, dt, n: []}; v jednotkách modelu, zvětšenou postavu přepočítá volající
// kl: klouby typu; f fáze, a stav, r běh + hlava, d dech, s osobní číslo
function poza(o, kl, f, a, r, d, s, ge, N) {
  const hq = Math.floor(r / 2),
    be = r - 2 * hq,
    hy = hq > 0 ? hq / 50 - 1.5 : 0,
    se = a < 0 ? Math.min(1, -a) : 0,
    ruce = a > 1.5 && a < 2.5 ? 1 : a > 6.5 ? 1 : 0,
    mav = a >= 2.5 && a < 4.5 ? 1 : 0,
    vzd = a > 4.5 ? (a > 5.5 ? 2 : 1) : 0, // 1 výskok, 2 let
    am = mav ? a - 3 : a > 1.5 ? 0 : Math.max(0, a),
    g = hla(am / 0.45), // 0 stojí, 1 jde
    st = (1 - g) * (1 - se),
    [ax, ay, kx, ky, , hh] = kl,
    l1 = Math.hypot(kx, hh - ky),
    l2 = Math.hypot(ax - kx, ky - ay),
    t1 = Math.atan2(kx, hh - ky),
    t2 = Math.atan2(ax - kx, ky - ay),
    m = hh / 0.95, // měřítko postavy
    Lk = dvojkrok(am, be) * m * (am < 0.02 ? 0 : 1),
    op = opora(be),
    u0 = f / (2 * Math.PI) - 0.25,
    U = [u0 - Math.floor(u0), u0 + 0.5 - Math.floor(u0 + 0.5)],
    bh = hla(be * 1.6),
    // přenášení váhy: chvíli na jedné, chvíli na druhé noze
    va = st * mez(Math.sin(poT * (0.32 + 0.05 * Math.sin(s * 3.1)) + s * 2.4) * 2.6, -1, 1),
    c0 = Math.cos(2 * Math.PI * U[0]),
    stoj = 2 * Math.PI * (U[0] - op / 2);
  // gesto: gt čas, gw náběh a doznění, tw tanec na místě
  const gt = ge ? Math.max(0, ge.t) : 0,
    gw = ge && !ruce && !vzd ? hla(gt / 0.3) * hla((ge.T - gt) / 0.35) : 0,
    tw = gw && ge.k == 'tanec' ? gw * st : 0,
    ry = Math.PI * 1.9 * gt;
  // chodidla
  const D = op * Lk,
    xs = D * (0.47 - 0.09 * be),
    W0 = 0.33 * g * (1 - 0.75 * bh) * Math.min(1, am * 1.1),
    Wt = g * (0.35 + 0.55 * Math.min(1, am) + 0.12 * bh);
  for (let i = 0; i < 2; i++) {
    const u = U[i];
    let x,
      w,
      y = 0;
    if (u < op) {
      const p = u / op;
      x = xs - Lk * u;
      w = W0 * (1 - hla(p / 0.17)) - Wt * hla((p - 0.5) / 0.62) * 1.12;
    } else {
      const q = (u - op) / (1 - op),
        // v běhu jede noha už kousek před dopadem rychlostí země, jinak by podjela
        qe = 1 - 0.09 * bh,
        q1 = Math.min(1, q / qe),
        q2 = q1 * q1,
        q3 = q2 * q1,
        t = -Lk * (1 - op),
        x1 = xs - t * (1 - qe);
      x =
        q > qe
          ? xs - t * (1 - q)
          : (xs - D) * (2 * q3 - 3 * q2 + 1) +
            t * qe * (0.8 - 0.5 * be) * (q3 - 2 * q2 + q1) +
            x1 * (3 * q2 - 2 * q3) +
            t * qe * (0.5 + 0.35 * bh * (1 - be)) * (1 - 0.62 * be) * (q3 - q2);
      w =
        -Wt * hla(0.5 / 0.62) * 1.12 * (1 - hla(q / 0.62)) +
        W0 * hla((q - 0.45) / 0.55) -
        bh * be * 1.1 * Math.sin(Math.PI * Math.pow(q, 0.7)) * (1 - q);
      y =
        g *
        m *
        ((0.03 + 0.03 * am) * Math.sin(Math.PI * q) * (1 - bh * 0.5) +
          (0.1 * bh + 0.36 * be) * Math.sin(Math.PI * Math.pow(q, 0.8 - 0.06 * bh)) +
          0.1 * be * Math.sin(Math.PI * q) ** 2);
    }
    // stoj: chodidla nejsou vedle sebe jako u figuríny
    x += st * m * (i ? -1 : 1) * 0.09 * Math.sin(s * 1.7 + 0.9);
    // sezení: chodidla vpředu na zemi pod lavicí
    x += se * m * (0.4 + (i ? 0.07 : -0.05) * Math.sin(s * 2.3));
    y += se * 0.42;
    const px = w > 0 ? ax - 0.055 * m : ax + 0.125 * m,
      c = Math.cos(w),
      q = Math.sin(w),
      e = ax - px;
    _r[i] = x;
    _y0[i] = y;
    _x[i] = x + px + c * e - q * ay;
    _y[i] = y + q * e + c * ay;
    _w[i] = w;
  }
  // pánev: co nejvýš, ale tak, aby na zem dosáhla noha v opoře
  const Lm = (l1 + l2) * 0.998,
    sk = va * 0.055 - g * am * 0.05 * (1 - 0.3 * be) * Math.cos(stoj);
  // rozkročený postoj, žena v sukni o něco užší; při chůzi blíž k ose
  const dz = m * (va * 0.05 - g * 0.03 * Math.cos(stoj) * (1 - 0.6 * be) + tw * 0.07 * Math.sin(ry)),
    _z = [-1, 1].map(
      z =>
        z * m * (g * (0.1 - 0.035 * be) + (1 - g) * ((kl.su ? 0.15 : 0.235) + 0.025 * Math.sin(s * 5.3)) + se * 0.01) -
        dz -
        z * kl.hz,
    );
  if (N && !se && !vzd)
    for (let i = 0; i < 2; i++) {
      const b = dz + (i ? kl.hz : -kl.hz);
      nohaDrz(N, i, U[i], op, g, _r[i] + kl[4], _z[i] + b, m, _y0[i], _y0[1 - i]);
      _x[i] += NOHA[0];
      _z[i] += NOHA[1];
      _y[i] += NOHA[2];
    }
  else if (N) N.n.length = 0;
  let hip = hh - m * (0.008 + 0.012 * g + 0.055 * bh) + g * m * (0.012 * (1 - bh) - 0.04 * be) * Math.cos(2 * stoj);
  if (!se && !vzd) {
    let v = Math.exp(-(hip - hh) / 0.01);
    for (let i = 0; i < 2; i++) {
      const u = U[i],
        q = (u - op) / (1 - op),
        vul = u < op ? 0 : 1.2 * Math.min(q, 1 - q);
      v += Math.exp(
        -(_y[i] + Math.sqrt(Math.max(0.01, Lm * Lm - _x[i] * _x[i] - _z[i] * _z[i])) + vul - (i ? 1 : -1) * sk * kl.hz - hh) /
          0.01,
      );
    }
    // po doskoku se pokrčí v kolenou
    hip = hh - 0.01 * Math.log(v) - (N?.dr || 0) * m - tw * m * (0.04 + 0.03 * Math.cos(2 * ry));
  }
  for (let i = 0; i < 2; i++) {
    const z = i ? 1 : -1,
      y = _y[i] + Math.hypot(hip + z * sk * kl.hz - _y[i], _z[i]),
      e = Math.min(Lm, Math.max(0.2, Math.hypot(_x[i], y - _y[i]))),
      b = Math.atan2(_x[i], y - _y[i]),
      A = Math.acos(mez((l1 * l1 + e * e - l2 * l2) / (2 * l1 * e), -1, 1)),
      B = Math.acos(mez((l2 * l2 + e * e - l1 * l1) / (2 * l2 * e), -1, 1)),
      H = b + A - t1,
      K = H - (b - B - t2);
    o[i] = H;
    o[2 + i] = K;
    o[4 + i] = _w[i] - (H - K);
    // švih v běhu řídí klouby, ne dráha chodidla: pata jde dozadu k zadku, koleno dopředu jen do půli stehna.
    // Na krajích švihu váha mizí, odraz i dopad zůstávají přesně tam, kam noha došlápne.
    const q = (U[i] - op) / (1 - op),
      wq = q > 0 && !se && !vzd ? g * hla((be - 0.12) * 4) * hla(q / 0.22) * hla((1 - q) / 0.34) : 0;
    if (wq) {
      const Hm = 0.46 + 0.38 * be,
        Ht = q < 0.72 ? -0.3 + (Hm + 0.3) * hla(q / 0.72) : Hm - 0.2 * hla((q - 0.72) / 0.28),
        Kt = 0.3 + (0.7 + 0.8 * be) * Math.sin(Math.PI * Math.pow(q, 0.78));
      o[i] += (Ht - o[i]) * wq;
      o[2 + i] += (Kt - o[2 + i]) * wq;
      o[4 + i] += (-0.22 * (1 - q) - o[4 + i]) * wq;
    }
    o[6 + i] = Math.atan2(_z[i], hip - _y[i]) - sk;
  }
  // paže: protipohyb k noze na stejné straně, loket se zpožďuje
  const rz = Math.min(1, am) * (0.4 - 0.04 * bh) + 0.34 * be;
  let k0 = 0,
    P = PAZE[0],
    Q = P;
  if (st > 0.01) {
    const t = poT / 13 + s * 0.37,
      j = Math.floor(t),
      vyb = q => (s < 0 ? [0, 1, 0, 2][q & 3] : [0, 1, 0, 2, 3, 0, 4, 0][(((q * 5 + Math.floor(s * 7.3)) % 8) + 8) % 8]);
    P = PAZE[vyb(j - 1)];
    Q = PAZE[vyb(j)];
    k0 = hla((t - j) * 11);
  }
  const di = 0.012 * d;
  for (let i = 0; i < 2; i++) {
    const c = i ? -c0 : c0,
      l = Math.cos(2 * Math.PI * U[i] - 0.5),
      z = j => P[j + i] + (Q[j + i] - P[j + i]) * k0;
    o[8 + i] = st * (z(0) + di) + g * (-rz * c - 0.03 - 0.06 * be) + se * (0.27 + 0.06 * i);
    o[10 + i] =
      st * z(2) + g * (0.02 + 0.05 * am + 0.17 * bh + 1.15 * bh * (0.45 + 0.55 * be) - (0.17 + 0.16 * be) * l) + se * 0.5;
    o[12 + i] = st * (z(4) + di * 0.5) + g * (0.15 + 0.06 * be) + se * 0.06;
    o[14 + i] = st * z(6) + g * (0.07 + 0.1 * bh) + se * 0.35;
  }
  if (ruce)
    for (let i = 0; i < 2; i++) ((o[8 + i] = 2.65 - 0.08 * i), (o[10 + i] = 0.35), (o[12 + i] = -0.02), (o[14 + i] = 0.2));
  if (mav) {
    o[8] = 2.35;
    o[10] = 0.75 + 0.2 * Math.sin(poT * 7 + s);
    o[12] = -0.38 - 0.2 * Math.sin(poT * 7 + s + 0.6);
    o[14] = -0.5;
  }
  const sko = j => {
    const s = N?.sk ?? 0,
      a = tri(SKOK[0], s, j);
    return a + (tri(SKOK[1], s, j) - a) * (1 - mez(N?.vp ?? 1));
  };
  if (vzd) {
    const v = vzd == 2,
      k = v ? 0.06 * Math.sin(poT * 1.3) : 0;
    if (v) [o[0], o[1], o[2], o[3], o[4], o[5]] = [0.12 + k, -0.12 - k, 0.35 + k, 0.2 - k, -0.6, -0.65];
    else for (let j = 0; j < 6; j++) o[j] = sko(j);
    if (!ruce) {
      const q = [0.15, 0.05, 0.4, 0.45, 0.42 + k, 0.42 + k, 0.3, 0.3];
      for (let i = 0; i < 8; i++) o[8 + i] = v ? q[i] : N?.op ? tri(OPORA, N.sk, i) : sko(6 + i);
    }
    // ve vzduchu nohy od sebe, před dopadem víc
    o[6] = v ? 0 : -0.1 - 0.06 * hla(-(N?.sk ?? 0));
    o[7] = -o[6];
    hip = hh;
  }
  let hy2 = 0;
  if (gw) {
    const R = (i, w, ...q) => q.forEach((v, j) => (o[8 + 2 * j + i] += (v - o[8 + 2 * j + i]) * w)),
      vl = (c, w) => Math.max(0, 1 - ((gt - c) / w) ** 2),
      S = Math.sin;
    if (ge.k == 'mav' || ge.k == 'cau') R(1, gw, 2.35, 0.7 + 0.1 * S(gt * 9), -0.35 - 0.28 * S(gt * 9), -0.5);
    // přivolá rukou k sobě
    if (ge.k == 'pojd' || ge.k == 'hra')
      R(1, gw * (ge.k == 'hra' ? hla((1.05 - gt) / 0.25) : 1), 0.85, 1.15 - 0.75 * Math.cos(gt * 7.5), 0.2, 0.25);
    // přivolá a naznačí, že si loknou
    if (ge.k == 'pivo') {
      const q = hla((gt - 1.1) / 0.35);
      R(
        1,
        gw,
        0.85 + 0.4 * q,
        (1.15 - 0.75 * Math.cos(gt * 7.5)) * (1 - q) + (1.95 + 0.12 * vl(1.9, 0.5)) * q,
        0.2 + 0.05 * q,
        0.25 + 0.6 * q,
      );
      hy2 = 0.28 * vl(1.95, 0.55) * gw;
    }
    // jí zmrzlinu: drží ji před sebou a občas si lízne
    if (ge.k == 'zmrz') {
      const q = zmrzLiz(poT);
      R(1, gw, 0.72 + 0.15 * q, 1.75 + 0.25 * q, 0.16, 0.5 + 0.2 * q);
      hy2 = -0.12 * q * gw;
    }
    // nese půllitr; vsedě ho zvedá jen k napití
    if (ge.k == 'pivko') {
      const q = lok(s);
      if (!ge.sed) R(1, gw, 0.3, 1.42, 0.14, 0.45);
      R(1, gw * q, 1.2, 1.95, 0.24, 0.85);
      hy2 = 0.2 * q * gw;
    }
    // nese v ruce před sebou
    if (ge.k == 'nese') R(1, gw, 0.3, 1.42, 0.14, 0.45);
    // točí: pravou drží kohout, levou sklenici pod ním
    if (ge.k == 'cepuje') {
      R(1, gw, 1.5 + 0.04 * S(gt * 3), 0.55, 0.06, 0.2);
      R(0, gw, 0.95, 0.55 + 0.03 * S(gt * 2.3), 0.05, 0.4);
      hy2 = -0.3 * gw;
    }
    // drží kornout pod tryskou
    if (ge.k == 'drzi') {
      R(1, gw, 0.95, 0.62, 0.08, 0.25);
      hy2 = -0.22 * gw;
    }
    // jí u pultu lžící: nabere, donese k puse
    if (ge.k == 'ji') {
      const q = hla(0.5 - 0.75 * Math.cos(gt * 3.4));
      R(1, gw, 0.55 + 0.6 * q, 0.75 + 1.25 * q, 0.15, 0.3 + 0.55 * q);
      hy2 = -0.32 * (1 - q) * gw;
    }
    // podává přes pult a bere si
    if (ge.k == 'poda') {
      const q = hla((gt - 0.75) / 0.6);
      R(1, gw, 0.45 + 0.85 * q, 1.15 - 0.95 * q + (1 - q) * 0.2 * S(gt * 9), 0.05, 0.3 - 0.25 * q);
      hy2 = -0.25 * (1 - q) * gw;
    }
    if (ge.k == 'bere') {
      const q = ge.q;
      if (gt < 1.5) R(1, q, 1.25, 0.2, 0.02, 0.1);
      else (R(1, 1, 0.4, 1.5, 0.15, 0.45), R(1, q, 1.25, 0.2, 0.02, 0.1));
    }
    // u stolu si přihne z půllitru
    if (ge.k == 'pije') {
      R(1, gw, 1.2, 1.95, 0.24, 0.85);
      hy2 = 0.2 * vl(1.4, 0.7) * gw;
    }
    // tenis: paže i trup vede přímo zápas (tenPoza)
    if (ge.k == 'tenis') {
      R(1, gw, ge.p[0], ge.p[1], ge.p[2], ge.p[3]);
      R(0, gw, ge.p[4], ge.p[5], ge.p[6], ge.p[7]);
    }
    if (ge.k == 'tlesk') for (const i of [0, 1]) R(i, gw, 0.62, 1.2, 0.12, 0.72 + 0.2 * S(gt * 17));
    if (tw) for (const i of [0, 1]) R(i, tw, 0.75 + 0.55 * S(ry + i * Math.PI), 1.45 + 0.35 * S(2 * ry + i), 0.3, 0.35);
    // naznačí kop
    if (ge.k == 'hra') {
      const q = st * gw,
        H = q * (0.95 * vl(1.5, 0.25) - 0.5 * vl(1.15, 0.25)),
        K = q * (0.95 * vl(1.15, 0.3) + 0.15 * vl(1.5, 0.25));
      o[1] += H;
      o[3] += K;
      o[5] -= q * 0.35 * vl(1.5, 0.25);
    }
  }
  // trup jde proti pánvi, hlava zůstává klidná
  const tr = g * am * (0.11 + 0.07 * be) * c0,
    pr =
      -g * (0.04 * am + 0.2 * be) -
      (N?.dr || 0) * 1.6 * (1 - se) +
      (vzd == 1 ? sko(14) : 0) +
      0.014 * st * Math.sin(poT * 0.7 + s) +
      0.006 * d +
      se * (0.1 + 0.05 * Math.sin(s * 4.1)) -
      g * 0.02 * Math.cos(2 * stoj);
  o[16] = tr + tw * 0.3 * Math.sin(ry) + st * 0.05 * Math.sin(poT * 0.23 + s * 1.9);
  if (gw && ge.k == 'tenis') o[16] += ge.p[8] * gw;
  o[17] = pr;
  o[18] = hy - o[16] + st * (0.3 * Math.sin(poT * 0.41 + s) * Math.sin(poT * 0.173 + s * 2)) * Math.max(0, 1 - Math.abs(hy) * 4);
  o[19] = hy2 - pr * 0.75 - 0.03 + 0.04 * st * Math.sin(poT * 0.31 + s * 1.3);
  o[20] = vzd ? 0 : hip - hh;
  o[21] = vzd ? 0 : dz;
  o[22] = vzd ? 0 : sk;
}
// zápis pózy i-té postavy; při změně stavu (sedne si, zamává, skočí) se přejde plynule
function pozaDej(m, i, f, a, r, d, s, ge, N) {
  const A = m.poz.array,
    o = i * POZ,
    q = (m.poS[i] ??= { t: -9, k: null, z: new Float32Array(POZ) }),
    k = a < -0.5 ? 1 : a > 4.5 ? (a > 5.5 ? 2 : 3) : a > 2.5 ? 4 : a > 1.5 ? 5 : 0;
  poza(_p, m.kl, f, a, r, d, s, ge, N);
  if (q.k !== k) {
    if (q.k !== null) {
      q.z.set(A.subarray(o, o + POZ));
      q.t = poT;
      q.T = k == 3 || q.k == 3 ? 0.12 : 0.3;
    }
    q.k = k;
  }
  const w = hla((poT - q.t) / (q.T || 0.3));
  if (w < 1 && poT >= q.t) for (let j = 0; j < 23; j++) _p[j] = q.z[j] + (_p[j] - q.z[j]) * w;
  for (let j = 0; j < 23; j++) A[o + j] = _p[j];
  m.poz.needsUpdate = true;
}
