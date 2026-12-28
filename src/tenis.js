// ---------- tenis: antukový kurt mezi domy na východě obce, zápas s počítačem na dva vítězné gamy ----------
// Poloha a rozměr z ortofota (ČÚZK, CC BY 4.0), vybavení kurtu je typické, ne doložené.
// Místní osy: u podél kurtu na sever k soupeři, v napříč na východ. Hráč je vždy na jihu (u < 0), síť v u = 0.
const TEN = { c: [353, -284], a: [0.065, -0.998], l: 11.885, w: 4.115, d: 5.485, s: 6.4 },
  TENR = Math.atan2(-TEN.a[1], TEN.a[0]),
  tenB = (u, v) => [TEN.c[0] + TEN.a[0] * u - TEN.a[1] * v, TEN.c[1] + TEN.a[1] * u + TEN.a[0] * v],
  tenUV = (x, z) => {
    const a = x - TEN.c[0],
      b = z - TEN.c[1];
    return [a * TEN.a[0] + b * TEN.a[1], -a * TEN.a[1] + b * TEN.a[0]];
  },
  TENP = [[-18, -9], [18, -9], [18, 9], [-18, 9]].map(q => tenB(...q)), // prettier-ignore
  // pletivo za severní čárou a po stranách; od jihu je kurt otevřený
  TENS = [[-9, -9.4, 19, -9.4], [19, -9.4, 19, 9.4], [19, 9.4, -9, 9.4]]; // prettier-ignore
// jméno, popis, rychlost běhu, úderu, tíha míče s rotací, podání, chybovost, jak často míří mimo hráče, výhra, vzhled
const TEN_S = [
  { n: 'Začátečník', t: 'Hraje pomalu a občas netrefí', v: 4, r: 13.5, g: 12, p: 15, ch: 0.12, kam: 0.35, kc: 80, k: [0, '#c79a3a', '#4a4238', 2] },
  { n: 'Klubový hráč', t: 'Běhá, vrací a čeká na chybu', v: 4.8, r: 17, g: 14, p: 19, ch: 0.07, kam: 0.62, kc: 160, k: [8, '#2f5f96', '#f1f1ec', 0] },
  { n: 'Přebornice okresu', t: 'Rány do rohů a skoro žádné chyby', v: 5.8, r: 19.5, g: 16, p: 22, ch: 0.05, kam: 0.85, kc: 300, k: [3, '#f1f1ec', '#22262c', 3] },
]; // prettier-ignore
const TEN_B = ['0', '15', '30', '40'];
let tenMic, tenStin, tenZn;
const tenSoup = [];

function tenisData() {
  const vne = (q, U, V) => {
    const [u, v] = tenUV(q[0], q[1]);
    return Math.abs(u) > U || Math.abs(v) > V;
  };
  D.kere = D.kere.filter(q => vne(q, 20.4 + q[2], 10 + q[2]));
  D.stromy = D.stromy.filter(q => vne(q, 20, 11));
  // smrk stojí v nástupu na kurt, posune se ke garáži
  for (const q of D.stromy)
    if (!vne(q, 25, 6)) [q[0], q[1]] = tenB(tenUV(q[0], q[1])[0] - 1, tenUV(q[0], q[1])[1] < 0 ? -7.6 : 9);
}
const naTenisu = (x, z) => {
  const [u, v] = tenUV(x, z);
  return Math.abs(u) < 18 && Math.abs(v) < 9;
};
// lajny jdou do společné sítě hřišť v zabavaInit
function tenisCary(cr) {
  const { l, w, d, s } = TEN,
    c = (a, b, e, f, sir) => cr([tenB(a, b), tenB(e, f)], sir);
  for (const e of [-1, 1]) {
    c(-l, e * d, l, e * d);
    c(-l, e * w, l, e * w);
    // napříč jsou lajny širší, z pohledu hráče by z nich zbyl zlomek bodu
    c(e * l, -d - 0.045, e * l, d + 0.045, 0.16);
    c(e * s, -w, e * s, w, 0.16);
    c(e * l, 0, e * (l - 0.25), 0);
  }
  c(-s, 0, s, 0);
}
// síť a pletivo do společné průhledné plochy z chlum()
function tenisSite(sit) {
  const b = (u, v, y) => {
    const [x, z] = tenB(u, v);
    return [x, vyska(x, z) + y, z];
  };
  for (const e of [-1, 1]) sit([b(0, 0, 0.04), b(0, e * 6.4, 0.04), b(0, e * 6.4, 1.05), b(0, 0, 0.9)], 0.8, '#3c4244');
  for (const [a, c, d, e] of TENS) sit([b(a, c, 0.1), b(d, e, 0.1), b(d, e, 3), b(a, c, 3)], 1.4, '#7f9488');
}
function tenis(o) {
  const M = (u, v, r = 0) => {
      const [x, z] = tenB(u, v);
      return new THREE.Matrix4().makeRotationY(TENR + r).setPosition(x, vyska(x, z), z);
    },
    ZE = '#2f5a45',
    DR_ = '#a9794a',
    BI = '#f2f1ea';
  // sloupky sítě, bílá páska a popruh uprostřed
  for (const e of [-1, 1]) {
    dil(o, 'v', ZE, 0, 0.54, e * 6.4, 0.05, 1.08, 0.05, M(0, 0));
    dil(o, 'k', BI, 0, 0.975, 0, 0.035, 0.07, 6.402, M(0, e * 3.2).multiply(new THREE.Matrix4().makeRotationX(-e * 0.0234)));
  }
  dil(o, 'k', BI, 0, 0.46, 0, 0.03, 0.9, 0.05, M(0, 0));
  // pletivo: sloupky po třech metrech a horní trubka
  for (const [a, b, c, d] of TENS) {
    const l = Math.hypot(c - a, d - b),
      n = Math.round(l / 3.1);
    for (let i = 0; i <= n; i++) dil(o, 'v', ZE, 0, 1.52, 0, 0.045, 3.04, 0.045, M(a + ((c - a) * i) / n, b + ((d - b) * i) / n));
    dil(o, 'k', ZE, 0, 3, 0, l, 0.045, 0.045, M((a + c) / 2, (b + d) / 2, -Math.atan2(d - b, c - a)));
    plotPridej(...tenB(a, b), ...tenB(c, d), 9);
  }
  plotPridej(...tenB(0, -6.4), ...tenB(0, 6.4), 1);
  // stolička rozhodčího u východního sloupku, kouká na kurt
  {
    const N = M(0, 7.5),
      k = (b, ...a) => dil(o, 'k', b, ...a, N);
    for (const x of [-0.32, 0.32]) {
      for (const z of [-0.3, 0.34]) k(DR_, x, 0.85, z, 0.06, 1.7, 0.06);
      k(DR_, x, 1.95, 0.02, 0.05, 0.05, 0.6);
    }
    for (const y of [0.4, 0.8, 1.2]) k(DR_, 0, y, -0.32, 0.64, 0.05, 0.05);
    k(DR_, 0, 1.68, 0, 0.7, 0.05, 0.62);
    k(DR_, 0, 2.1, 0.32, 0.7, 0.5, 0.04);
    navesK.push([...tenB(0, 7.5), 0.45]);
  }
  // lavičky pro hráče a koš s míčky
  for (const u of [-4.2, 4.2]) {
    const N = M(u, 8.4);
    for (const x of [-0.75, 0.75]) dil(o, 'k', ZE, x, 0.22, 0, 0.06, 0.44, 0.4, N);
    for (const z of [-0.14, 0, 0.14]) dil(o, 'k', DR_, 0, 0.46, z, 1.9, 0.04, 0.11, N);
    for (const e of [-0.8, 0, 0.8]) navesK.push([...tenB(u + e, 8.4), 0.35]);
  }
  const K = M(-6.4, 8.4);
  dil(o, 'k', '#59646a', 0, 0.32, 0, 0.34, 0.26, 0.34, K);
  for (const [x, z] of [[-0.08, -0.08], [0.08, -0.06], [0, 0.08]]) dil(o, new THREE.IcosahedronGeometry(1, 0), '#cfe03a', x, 0.46, z, 0.07, 0.07, 0.07, K); // prettier-ignore
  navesK.push([...tenB(-6.4, 8.4), 0.3]);
}
// míček, jeho stín a kroužek, kam doběhnout; mimo zápas neviditelné
function tenisInit() {
  const pl = (g, b, o) =>
    new THREE.Mesh(
      g.rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: b, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -9 }),
    ); // prettier-ignore
  tenMic = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: barva('#d9ee3c') }));
  tenStin = pl(new THREE.CircleGeometry(0.12, 14), 0x1c0f0a, 0.6);
  tenZn = pl(new THREE.RingGeometry(0.42, 0.55, 28), 0xff2f9a, 0.85);
  for (const q of [tenMic, tenStin, tenZn]) {
    q.visible = false;
    zab.add(q);
  }
  koule_.push(tenMic);
  plynule.push(tenStin);
}
function tenSouper(i) {
  if (tenSoup[i]) return tenSoup[i];
  const [t, a, b, v] = TEN_S[i].k,
    p = postava(t, a, b, VLAS[v], PLET[i]);
  zab.add(p);
  plynule.push(p);
  return (tenSoup[i] = p);
}
// ---- postoj s raketou: rameno, loket, od těla a kroucení pravé a levé paže, natočení trupu
const TEN_P = {
  ready: [0.62, 1.05, 0.05, 0.42, 0.62, 1.25, 0.04, 0.5, 0],
  fn: [-0.3, 0.45, 0.75, -0.1, 0.9, 0.5, -0.15, 0.3, -0.6],
  fu: [0.85, 0.2, 0.55, 0, 0.4, 0.9, 0, 0.3, 0.1],
  fd: [1.6, 1.3, 0, 0.75, 0.1, 0.9, 0.1, 0.2, 0.6],
  bn: [0.6, 0.9, -0.2, 1.1, 0.55, 1.05, 0, 0.4, 0.7],
  bu: [0.95, 0.15, 0.1, 0.1, 0.2, 0.6, 0.1, 0.1, 0],
  bd: [1.3, 0.2, 0.6, -0.1, -0.2, 0.4, 0.3, 0, -0.45],
  pn: [1.9, 2.1, -0.75, -0.2, 2.6, 0.12, -0.05, 0, -0.45],
  pu: [2.95, 0.08, -0.08, 0, 0.7, 1, 0, 0.3, 0.2],
  pd: [0.55, 0.5, 0.3, 0.6, 0.2, 0.9, 0, 0.3, 0.55],
};
const tenGe = () => ({ k: 'tenis', T: 1e9, t: 1, p: TEN_P.ready.slice(), st: 0, dr: 'f' });
// g.st: 0 čeká, 1 napřažená, 2 udeřila (g.ut běží)
function tenPoza(g, dt) {
  let P = TEN_P.ready,
    r = 9;
  if (g.st == 1) P = TEN_P[g.dr + 'n'];
  if (g.st == 2) {
    g.ut += dt;
    P = TEN_P[g.dr + (g.ut < 0.13 ? 'u' : 'd')];
    r = g.ut < 0.13 ? 26 : 15;
    if (g.ut > 0.5) g.st = 0;
  }
  const e = 1 - Math.exp(-dt * r);
  for (let i = 0; i < 9; i++) g.p[i] += (P[i] - g.p[i]) * e;
}
const tenSvih = (g, dr) => Object.assign(g, { st: 2, ut: 0, dr });
const TENQ = new THREE.Quaternion(),
  TENV = new THREE.Vector3(),
  TENY = new THREE.Vector3(0, 1, 0);
// raketa pokračuje z dlaně ve směru prstů, trochu vytočená dopředu
function tenRaketa(g, je) {
  if (!je) {
    if (g.rak) g.rak.visible = false;
    return;
  }
  if (!g.rak) g.add((g.rak = vec('raketa')));
  g.rak.visible = true;
  dlan(g);
  TENV.copy(DLS).multiplyScalar(0.8).addScaledVector(DLN, 0.15);
  TENV.x += 0.35;
  TENV.y += 0.15;
  g.rak.quaternion.copy(TENQ.setFromUnitVectors(TENY, TENV.normalize()));
  g.rak.position.copy(DLAN).addScaledVector(DLN, 0.025).addScaledVector(TENV, -0.08);
}
// ---- let míčku: rychlost, aby z místa b dopadl na (tu, tv); h vodorovná rychlost, g tíha s rotací
const tenPas = v => 0.914 + (0.15 * Math.min(6.4, Math.abs(v))) / 6.4;
function tenOdpal(b, tu, tv, h, g, doSite) {
  const du = tu - b.u,
    dv = tv - b.v,
    d = Math.hypot(du, dv);
  for (let i = 0; i < 60; i++) {
    const T = d / h,
      Y = (0.05 - b.y + (g * T * T) / 2) / T,
      t = (-b.u / du) * T,
      y = b.y + Y * t - (g * t * t) / 2;
    if (y > tenPas(b.v + dv * (t / T)) + 0.16 || i == 59 || doSite) {
      Object.assign(b, { U: du / T, V: dv / T, Y, g, odr: 0, sit: 0 });
      // zkažený míč skončí v síti
      if (doSite) b.Y -= Math.max(0, (y - 0.45) / t);
      return;
    }
    h *= 0.965;
  }
}
// jeden krok letu; vrací 'sit' nebo 'odraz', když se to právě stalo
function tenLet(b, dt) {
  const u0 = b.u;
  let co = '';
  b.Y -= b.g * dt;
  b.u += b.U * dt;
  b.v += b.V * dt;
  b.y += b.Y * dt;
  if (u0 * b.u <= 0 && u0 != b.u && Math.abs(b.v) < 6.4 && b.y < tenPas(b.v)) {
    b.u = Math.sign(u0 || -b.U) * 0.06;
    b.U *= -0.1;
    b.V *= 0.25;
    b.Y = Math.min(b.Y, 0);
    b.sit = 1;
    co = 'sit';
  }
  if (b.y < 0.05 && b.Y < 0) {
    b.y = 0.05;
    b.dop = -b.Y;
    // antuka míč přibrzdí; ani po vysokém oblouku neodskočí hráči nad hlavu
    b.Y = b.dop > 0.8 ? Math.min(4.7, b.dop * 0.7) : 0;
    b.U *= 0.62;
    b.V *= 0.62;
    b.g = 9.8;
    b.odr++;
    co = 'odraz';
  }
  // pletivo a živý plot míč zastaví
  if (Math.abs(b.u) > 18.6 && b.u * b.U > 0) b.U *= -0.2;
  if (Math.abs(b.v) > 9.1 && b.v * b.V > 0) b.V *= -0.2;
  return co;
}
// kde se dá míč na straně s (1 soupeř, -1 hráč) nejlíp trefit: po odrazu, když je nahoře nebo klesá k pasu
function tenKam(b, s) {
  const q = { ...b };
  let aut = null;
  for (let t = 0; t < 4; t += 1 / 60) {
    const co = tenLet(q, 1 / 60);
    if (co == 'sit') return null;
    if (co == 'odraz' && q.odr == 1) aut = tenAut(q, 0.05);
    if (q.odr > 1) return { t, u: q.u, v: q.v, y: 0.3, aut };
    if (q.odr == 1 && q.u * s > 0 && ((q.Y < 0.4 && q.y < 1.5) || q.u * s > 16.5)) return { t, u: q.u, v: q.v, y: q.y, aut };
  }
  return null;
}
const tenAut = (b, m = 0.05) => Math.abs(b.u) > TEN.l + m || Math.abs(b.v) > TEN.w + m;

function tenisNabidka() {
  nabidka('Tenis', () =>
    TEN_S.map((s, i) => [
      s.n,
      s.t + '. Za výhru ' + kc(s.kc) + '.',
      () => {
        hra.nab = null;
        panel(false);
        tenisHraj(i);
      },
    ]),
  );
}
function tenisHraj(ob) {
  const h = hra,
    S = TEN_S[ob],
    P = tenSouper(ob),
    b = { u: 0, v: 0, y: 1, U: 0, V: 0, Y: 0, g: 9.8, odr: 0, sit: 0 },
    body = [0, 0],
    gamy = [0, 0],
    ge = tenGe(),
    gp = tenGe(),
    K = { p: null, c: new THREE.Vector3() };
  let podava = 0, // 0 hráč, 1 soupeř
    faze = '',
    t = 0,
    druhe = 0,
    kdo = 0, // kdo naposled udeřil: 1 hráč, -1 soupeř
    podani = 0, // míč letí z podání
    uderu = 0,
    nejv = 0,
    svih = null, // hráč pustil tlačítko a raketa letí
    cd = 0,
    drzi = 0,
    kam = null, // předpověď pro hráče
    kamP = null, // předpověď pro soupeře
    reak = 0,
    cil = null;
  P.visible = true;
  P.f = P.am = P.be = 0;
  const strana = () => ((body[0] + body[1]) % 2 ? -1 : 1), // 1 podává se zprava
    stav = () => TEN_B[body[0]] + ':' + TEN_B[body[1]],
    zvuk_ = (d, s) => zv(d, s, ...tenB(b.u, b.v)),
    roz = () => {
      const s = strana();
      faze = 'podani';
      t = 0;
      kdo = podani = uderu = 0;
      svih = kam = kamP = null;
      ge.st = gp.st = 0;
      delete kl.Space;
      drzi = 0;
      this_ && (this_.s = 0);
      const [u, v] = podava ? [-12.4, s * 3] : [-12.2, s * 1.2];
      [h.px, h.pz] = tenB(u, v);
      h.pr = h.cr = TENR;
      h.pv = h.v = 0;
      [P.u, P.v] = podava ? [12.2, -s * 1.2] : [12.6, -s * 3];
      P.U = P.V = 0;
      Object.assign(b, { U: 0, V: 0, Y: 0, sit: 0, odr: 0 });
    },
    // w: 1 bod hráče, -1 soupeře
    bod_ = (w, proc) => {
      if (faze == 'konec') return;
      faze = 'konec';
      t = 0;
      druhe = 0;
      nejv = Math.max(nejv, uderu);
      const i = w > 0 ? 0 : 1;
      let r;
      // při 40:40 rozhoduje jediný míč
      if (body[i] == 3) {
        gamy[i]++;
        body[0] = body[1] = 0;
        podava = 1 - podava;
        r = 'Game ' + (i ? 'soupeř' : rod('vyhrál jsi', 'vyhrála jsi')) + ', ' + gamy.join(':');
        if (!i) zv('cil');
      } else {
        body[i]++;
        r = stav() + (body[0] == 3 && body[1] == 3 ? ', rozhoduje jeden míč' : '');
      }
      zprava(proc + ' ' + r, 2.2);
      P.rad = w < 0 ? 1.4 : 0;
    },
    // podání mimo: poprvé se opakuje, podruhé je bod soupeře
    chyba = () => {
      const w = kdo;
      if (druhe) return bod_(-w, 'Dvojchyba!');
      druhe = 1;
      faze = 'znovu';
      t = 0;
      zprava((b.sit ? 'Síť' : 'Aut') + ', druhé podání', 1.6);
    },
    uder = k => {
      kdo = k;
      podani = 0;
      uderu++;
      zvuk_('raketa', k > 0 ? 6 : 4);
      if (k > 0) kamP = tenKam(b, 1);
      else kam = tenKam(b, -1);
      reak = 0.18;
    },
    miri = () => clamp(-vlevo(), -1, 1);
  zacni({
    nazev: 'Tenis',
    mic: 1,
    beh: 5.1, // po kurtu se běhá i bez držení běhu
    ge,
    gp,
    znovu: () => tenisHraj(ob),
    // pro testy: kde je míč, kam míří a kdo hraje
    get tenis() {
      return { b, kam, faze, podava, body, gamy, kdo, uderu, nejv, P };
    },
    nedohral() {
      zprava('Zápas nedohrán, bez odměny', 3);
    },
    konec() {
      for (const q of [P, tenMic, tenStin, tenZn]) q.visible = false;
      tenRaketa(pan, false);
    },
    rada: () => {
      const T = mysl() ? 'mezerník' : 'Úder';
      if (faze == 'podani' && !podava) return 'Podáváš. Podrž ' + T + ' a pusť v zeleném poli';
      if (uderu < 4 && !gamy[0] && !gamy[1])
        return 'Doběhni do kroužku, podrž ' + T + ' a pusť, až míč doletí. Směr ' + (mysl() ? 'šipkou' : 'koulí');
      return '';
    },
    krok(dt) {
      t += dt;
      cd -= dt;
      let [u, v] = tenUV(h.px, h.pz);
      const naPod = faze == 'podani' && !podava,
        s = strana(),
        // při podání jen kousek podél čáry, jinak celá vlastní půlka
        u1 = naPod || faze == 'znovu' ? -12.2 : clamp(u, -17, -0.9),
        v1 = naPod ? s * clamp(v * s, 0.3, 3.6) : clamp(v, -8.3, 8.3);
      if (u1 != u || v1 != v) {
        [u, v] = [u1, v1];
        [h.px, h.pz] = tenB(u, v);
        pan.position.set(h.px, vyska(h.px, h.pz) + h.vys, h.pz);
      }
      h.cr = TENR;
      h.zam = null;
      const m = miri();
      // ---- podání hráče: držením se nadhodí, puštěním udeří
      if (naPod) {
        const sila = t > 0.5 ? silaKrok(this, dt, 0.72) : null;
        if (t <= 0.5) delete kl.Space;
        if (!cil) {
          const n = this.s ? Math.min(1, this.s * 2.2) : 0;
          Object.assign(b, { u: u + 0.35, v: v - 0.1, y: 1.05 + n * 1.75 });
          ge.st = this.s ? 1 : 0;
          ge.dr = 'p';
        }
        if (sila !== null && !cil) {
          cil = { t: 0.12, e: sila - 0.72 };
          tenSvih(ge, 'p');
        }
        if (cil && (cil.t -= dt) <= 0) {
          const { e } = cil,
            presne = Math.abs(e) < 0.055;
          cil = null;
          b.y = 2.7;
          tenOdpal(
            b,
            // přetažené podání letí za čáru, slabé jen přeplachtí
            e > 0.17 ? 7.6 : presne ? 5.9 : 5 + nah(-0.5, 0.5),
            clamp(-s * 2.05 + m * 1.7 + nah(-0.2, 0.2), -3.9, 3.9),
            presne ? 23 : e > 0 ? 19 : 16 + e * 6,
            presne ? 10.5 : 12.5,
          );
          uder(1);
          podani = 1;
          faze = 'hra';
          $('sila').hidden = true;
          if (presne) zprava('Přesné podání!', 1);
        }
      } else if (faze == 'podani') {
        // ---- podání soupeře
        const n = clamp((t - 0.9) / 0.5, 0, 1);
        Object.assign(b, { u: P.u - 0.35, v: P.v + 0.1, y: 1.05 + n * 1.7 });
        gp.dr = 'p';
        if (n > 0 && gp.st == 0) gp.st = 1;
        if (t > 1.42 && gp.st == 1) tenSvih(gp, 'p');
        if (t > 1.55) {
          const mimo = Math.random() < (druhe ? S.ch * 0.4 : S.ch * 1.6);
          b.y = 2.65;
          tenOdpal(
            b,
            mimo ? -7.7 : -nah(4.2, 5.9),
            s * clamp(2.05 + nah(-1.7, 1.7) * (0.4 + S.kam * 0.6), 0.3, 3.8),
            S.p * (druhe ? 0.8 : nah(0.92, 1.06)),
            12,
          );
          uder(-1);
          podani = 1;
          faze = 'hra';
        }
      } else {
        // ---- míč ve vzduchu
        const co = tenLet(b, dt);
        if (co == 'sit') {
          zvuk_('sit', 5);
          if (faze == 'hra') podani ? chyba() : bod_(-kdo, 'Do sítě!');
        } else if (co == 'odraz') {
          if (b.dop > 0.9) zvuk_('micek', b.dop);
          if (faze == 'hra') {
            if (b.odr == 1) {
              const vlastni = b.u * kdo < 0;
              if (podani) {
                // pole pro podání: úhlopříčně, k čáře 6,4 m
                const vp = podava ? s : -s;
                if (vlastni || Math.abs(b.u) > TEN.s + 0.05 || b.v * vp < -0.05 || Math.abs(b.v) > TEN.w + 0.05) chyba();
              } else if (vlastni || tenAut(b)) bod_(-kdo, 'Aut!');
            } else
              bod_(
                kdo,
                podani
                  ? 'Eso!'
                  : kdo > 0
                    ? ['Vítězný míč!', 'Paráda!', 'To nedoběhl nikdo!'][(uderu + body[0]) % 3]
                    : 'Nedoběhnuto.',
              );
          }
        }
        // ---- hráč
        const D_ = Math.hypot(b.u - u, b.v - v);
        if (kl.Space && faze == 'hra' && kdo < 0) drzi += dt;
        if (!kl.Space && drzi) {
          if (cd <= 0) svih = { t: 0, s: Math.min(1, drzi / 0.7) };
          drzi = 0;
        }
        if (svih && (svih.t += dt) > 0.5) {
          // máchnutí naprázdno
          if (ge.st != 2) tenSvih(ge, b.v < v ? 'b' : 'f');
          svih = null;
          cd = 0.2;
        }
        const hraje = faze == 'hra' && kdo < 0 && b.u < 0 && (b.odr == 1 || (!b.odr && !podani));
        if (hraje && D_ < 4.5 && ge.st != 2) {
          ge.st = 1;
          ge.dr = b.y > 2 && !b.odr ? 'p' : b.v < v - 0.05 ? 'b' : 'f';
        } else if (ge.st == 1) ge.st = 0;
        // raketa potká míč, až je vedle těla; kdo tlačítko jen drží, trefí taky, ale nepřesně
        const vedle = b.u - u < 0.5 || (D_ > (this.D0 ?? 9) && D_ < 1.2);
        this.D0 = D_;
        if (hraje && (svih || drzi > 0) && D_ < 1.6 && b.y < 2.75 && b.u - u > -0.7 && vedle) {
          const sl = svih ? svih.s : Math.min(1, drzi / 0.7),
            // ideál je pustit chviličku před míčem
            vc = svih ? Math.max(0, Math.abs(svih.t - 0.1) - 0.09) : 0.2,
            // v běhu, z natažené ruky a mimo rytmus se míč rozletí
            roz_ = 0.45 + vc * 3 + Math.max(0, D_ - 0.9) * 1.3 + h.v * 0.09 + (sl > 0.9 ? 0.25 : 0) + h.prom * 1.5,
            presne = svih && vc == 0,
            // kraťas: krátké ťuknutí s pohybem dozadu
            kr = sl < 0.25 && plyn() - brzda() < -0.5,
            n = () => (Math.random() + Math.random() - 1) * roz_ * 1.5;
          tenOdpal(
            b,
            clamp((kr ? 4.2 : 8.7 + sl * 1.2) + n(), 2.5, 14),
            m * 3.3 + n(),
            (kr ? 10 : 12.5 + sl * 7) * (presne ? 1.08 : 1),
            kr ? 9.8 : 11 + sl * 3,
            !presne && Math.random() < vc * 0.5,
          );
          tenSvih(ge, ge.dr);
          uder(1);
          svih = null;
          drzi = 0;
          cd = 0.3;
          delete kl.Space;
        }
      }
      // ---- soupeř
      let tu = 12.5,
        tv = clamp(-v * 0.2, -1, 1),
        rych = S.v * 0.8;
      if (faze == 'podani' || faze == 'znovu') [tu, tv, rych] = podava ? [12.2, -s * 1.2, 2] : [12.6, -s * 3, 2.5];
      else if (faze == 'hra' && kdo > 0 && kamP) {
        reak -= dt;
        // jasný aut nechá být
        if (reak < 0 && !(kamP.aut && !podani)) {
          // dvě možnosti, míč po pravé nebo levé ruce; bere tu bližší
          const bl = P.v > kamP.v ? 0.75 : -0.75;
          [tu, tv, rych] = [clamp(kamP.u + 0.35, 1.2, 17), kamP.v + bl, S.v];
        }
      }
      const du = tu - P.u,
        dv = tv - P.v,
        l = Math.hypot(du, dv),
        q = Math.min(rych, l * 5) / (l || 1);
      P.U += (du * q - P.U) * Math.min(1, dt * 8);
      P.V += (dv * q - P.V) * Math.min(1, dt * 8);
      if (faze == 'konec') P.U = P.V = 0;
      P.u += P.U * dt;
      P.v += P.V * dt;
      if (faze == 'hra' && kdo > 0 && b.u > 0) {
        const d = Math.hypot(b.u - P.u, b.v - P.v);
        if (d < 4.5 && gp.st == 0 && !(kamP?.aut && !podani)) {
          gp.st = 1;
          // stojí čelem k jihu, pravou ruku má na západě
          gp.dr = b.v < P.v ? 'f' : 'b';
        }
        if (b.odr == 1 && d < 1.45 && b.u > P.u - 0.5 && b.y < 2.6) {
          const nat = Math.max(0, d - 0.95) + Math.hypot(P.U, P.V) * 0.03,
            kaz = Math.random() < S.ch * (podani ? 1.4 : 1) + nat * 0.3 * (1.3 - S.kam) + Math.max(0, uderu - 5) * 0.013,
            sit = kaz && Math.random() < 0.5,
            roh = Math.random() < S.kam ? -Math.sign(v || 1) * nah(1.9, 3.8) : nah(-2.6, 2.6);
          tenOdpal(
            b,
            kaz && !sit ? -nah(12.6, 14) : -nah(6.8, 10.6),
            roh,
            S.r * nah(0.85, 1.08) * (nat > 0.35 ? 0.75 : 1),
            S.g,
            sit,
          );
          tenSvih(gp, gp.dr);
          uder(-1);
        }
      } else if (gp.st == 1 && faze != 'podani') gp.st = 0;
      // ---- mezi výměnami
      if (faze == 'znovu' && t > 1.4) roz();
      if (faze == 'konec' && t > 2) {
        const w = gamy[0] == 2;
        if (w || gamy[1] == 2)
          return konecAkt(
            'Tenis ' +
              gamy.join(':') +
              (w ? ', výhra!' : ', prohra.') +
              ' Nejdelší výměna ' +
              pocet(nejv, 'úder', 'údery', 'úderů') +
              '.' +
              zapisRekord('tenis', nejv) +
              odmena(gamy[0] * 20 + (w ? S.kc : 0), 'tenis'),
          );
        roz();
      }
      // ---- kreslení postav
      tenPoza(ge, dt);
      tenPoza(gp, dt);
      // při úderu a v klidu čelem k síti
      const cel = ge.st || h.v < 0.4 ? 1 : 0;
      this.ot = (this.ot || 0) + (cel - (this.ot || 0)) * Math.min(1, dt * 11);
      if (h.v < 0.4) h.pr += uhel(TENR - h.pr) * Math.min(1, dt * 9);
      pan.rotation.y = h.pr + uhel(TENR - h.pr) * this.ot;
      tenRaketa(pan, true);
      {
        const [x, z] = tenB(P.u, P.v),
          r = Math.hypot(P.U, P.V),
          be = clamp((r - 1.9) / 3, 0, 1);
        P.am += ((r > 0.35 ? Math.min(1, 0.45 + r / 2.6) : 0) - P.am) * Math.min(1, dt * 9);
        P.be += (be - P.be) * Math.min(1, dt * 7);
        P.f += dt * krokFaze(r, P.am, P.be, P.m);
        P.rad = Math.max(0, (P.rad || 0) - dt);
        P.position.set(x, vyska(x, z) + 0.03, z);
        const kr =
          r > 1 && !gp.st ? Math.atan2(-(P.U * TEN.a[1] + P.V * TEN.a[0]), P.U * TEN.a[0] - P.V * TEN.a[1]) : TENR + Math.PI;
        P.rotation.y += uhel(kr - P.rotation.y) * Math.min(1, dt * 10);
        P.hyb(P.f, P.rad > 0 ? 2 : P.am, P.be, 0, P.rad > 0 ? null : gp);
        tenRaketa(P, true);
      }
      {
        const [x, z] = tenB(b.u, b.v),
          y = vyska(x, z) + 0.05,
          // z dálky by míček nebyl vidět, proto se kreslí o něco větší
          m_ = clamp(Math.hypot(x - cam.position.x, z - cam.position.z) / 12, 1, 3);
        tenMic.visible = tenStin.visible = true;
        tenMic.position.set(x, y + b.y, z);
        tenMic.scale.setScalar(m_);
        tenStin.position.set(x, y + 0.02, z);
        tenStin.scale.setScalar(m_ * clamp(1.2 - b.y * 0.12, 0.6, 1.2));
        const k = faze == 'hra' && kdo < 0 && kam && !kam.aut ? kam : null;
        tenZn.visible = !!k;
        if (k) {
          kam.t -= dt;
          const [X, Z] = tenB(clamp(k.u - 0.3, -17, -0.9), k.v);
          tenZn.position.set(X, vyska(X, Z) + 0.07, Z);
          tenZn.scale.setScalar(1 + clamp(kam.t, 0, 1.2) * 0.9);
        }
      }
      this.stav = stav() + ', gamy ' + gamy.join(':');
    },
    // pohled zezadu shora, aby byl vidět celý kurt; na výšku z větší dálky
    kamera(dt) {
      const [u, v] = tenUV(h.px, h.pz),
        uz = clamp(innerHeight / innerWidth, 0.5, 2),
        [x, z] = tenB(Math.max(-28.5, u - 13), v * 0.75),
        [X, Z] = tenB(u + 9.5, v * 0.5),
        y = vyska(...tenB(0, 0)),
        e = 1 - Math.exp(-dt * 7);
      TENV.set(x, y + 6 + uz * 0.9, z);
      if (!K.p) K.p = TENV.clone();
      else K.p.lerp(TENV, e);
      TENV.set(X, y + 0.7, Z);
      if (!K.c.x) K.c.copy(TENV);
      else K.c.lerp(TENV, e);
      cam.up.set(0, 1, 0);
      cam.position.copy(K.p);
      cam.lookAt(K.c);
      // užší záběr z dálky, aby soupeř nebyl moc malý; na výšku se musí vejít šířka kurtu
      cam.fov = 36 + (uz - 0.5) * 17;
      cam.updateProjectionMatrix();
    },
  });
  this_ = h.akt;
  tlSkok('Úder');
  roz();
}
