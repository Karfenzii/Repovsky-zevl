// ---------- věc v ruce: dlaň spočítaná ze stejné pózy, jakou kreslí grafická karta, a podání z ruky do ruky ----------
// klidová dlaň pravé ruky: těžiště vrcholů pod zápěstím
function dlanKlid(typ) {
  const P = (postS[typ * 2 + 1] ??= postavaG(typ, 1)).attributes,
    v = new THREE.Vector3();
  let d = 9,
    n = 0;
  const je = i => P.vb.getY(i) > 0.9 && P.position.getZ(i) > 0;
  for (let i = 0; i < P.position.count; i++) if (je(i)) d = Math.min(d, P.position.getY(i));
  for (let i = 0; i < P.position.count; i++)
    if (je(i) && P.position.getY(i) < d + 0.15) {
      v.x += P.position.getX(i);
      v.y += P.position.getY(i);
      v.z += P.position.getZ(i);
      n++;
    }
  return v.divideScalar(n || 1);
}
const DLAN = new THREE.Vector3(),
  DLN = new THREE.Vector3(),
  DLS = new THREE.Vector3();
// stejné otáčení jako postoj() v lide.js, jen pro jeden bod pravé ruky; DLAN je dlaň, DLN směr z dlaně ven, DLS směr prstů
function dlan(g) {
  const m = (g.siT ??= g.children.find(q => q.poz)),
    k = m.kl,
    o = m.poz.array,
    r = (k.ru ??= dlanKlid(TYPY(g.typ))),
    p = [r.x, r.y, r.z],
    n = [0.25, 0, -0.97],
    w = [0, -1, 0];
  const toc = (a, b, sa, sb, u) => {
    const c = Math.cos(u),
      s = Math.sin(u),
      x = p[a] - sa,
      y = p[b] - sb,
      e = n[a],
      f = n[b],
      i = w[a],
      j = w[b];
    p[a] = c * x - s * y + sa;
    p[b] = s * x + c * y + sb;
    n[a] = c * e - s * f;
    n[b] = s * e + c * f;
    w[a] = c * i - s * j;
    w[b] = s * i + c * j;
  };
  toc(0, 1, k[6], k[7], o[11]);
  toc(2, 0, k.ez, k[6], o[15]);
  toc(0, 1, k[8], k[9], o[9]);
  toc(2, 1, k.sz, k[9], o[13]);
  toc(2, 0, 0, 0, o[16]);
  toc(2, 1, 0, k[5], -0.55 * o[22]);
  toc(0, 1, k[4], k[5], o[17]);
  DLAN.set(p[0], p[1] + o[20] + m.position.y, p[2] + o[21]);
  DLN.set(...n);
  DLS.set(...w);
  return DLAN;
}
// kde se věc drží: [výš od počátku tvaru, jak daleko od dlaně]
const UCHOP = {
  kornout: [0.035, 0.022],
  kornout2: [0.035, 0.022],
  nanuk: [-0.03, 0.012],
  srdce: [-0.03, 0.012],
  trist: [0.005, 0.038],
  dortik: [-0.012, 0.02],
  pullitr: [0.07, 0.048],
  panak: [0.03, 0.026],
  gulas: [0.004, 0.09],
};
function doRuky(g, q, druh) {
  const [y, d] = UCHOP[druh];
  dlan(g);
  q.position.copy(DLAN).addScaledVector(DLN, d);
  q.position.y -= y;
}
// půllitr: stojí-li hráč, nese ho; vsedě ho má na stole a občas ho zvedne
const PIVG = { k: 'pivko', T: 1e9, t: 1, sed: 0, s: 0 },
  PIVS = { ...PIVG, sed: 1 },
  lok = s => {
    const t = (poT + s * 1.7) % 10;
    return hla(t / 0.7) * hla((3 - t) / 0.7);
  };
function pivoVRuce(g, je, kof) {
  const k = kof ? 'kof' : 'piv',
    j = kof ? 'piv' : 'kof';
  if (g[j]) g[j].visible = false;
  if (je && !g[k]) g.add((g[k] = vec('pullitr', kof ? '#3a1c10' : undefined)));
  if (!g[k]) return;
  g[k].visible = !!je;
  if (je) doRuky(g, g[k], 'pullitr');
}
// ---- podání: prodavač se napřáhne, hráč si věc vezme. p = { kdo, druh, cil: [x, z], veci: () => síť, txt }
const PODT = 2.7;
function podej(p) {
  const h = hra;
  h.nab = null;
  panel(false);
  h.ge = null;
  h.pod?.uklid?.();
  h.pod = { t: -(p.pri || 0), x: h.px, z: h.pz, r: h.pr, c: h.cr + h.co, ge: { k: 'bere', T: 1e9, t: 0, q: 0 }, ...p };
  h.co = 0;
  if (!p.pri) p.kdo.ge = { k: 'poda', T: PODT, t: 0 };
}
function podKonec() {
  const p = hra.pod;
  hra.pod = null;
  p?.uklid?.();
}
const podV = new THREE.Vector3();
let podPo = null; // co se stane chvilku po podání, ruce už má hráč volné
function podejKrok(dt) {
  const h = hra,
    p = h?.pod;
  if (podPo && (podPo.t -= dt) <= 0) {
    const f = podPo.f;
    podPo = null;
    f();
  }
  drzKrok(dt);
  if (!p) return;
  if (h.au || h.let || h.sed || h.akt || !p.kdo.visible || !p.kdo.parent) return podKonec();
  // přenesená postava už u pultu nestojí
  if (k2(h.px, h.pz, p.px ?? p.x, p.pz ?? p.z) > 0.6) return podKonec();
  // příprava: natočit, donést; pak teprve podání
  if (p.pri && p.t < 0) {
    if (p.t > -p.pri + 0.7 && jeTah()) p.t = 0;
    else p.deje(p.t);
  }
  p.t += dt;
  if (p.pri && p.t >= 0 && !p.dal) {
    p.dal = 1;
    p.uklid?.();
    p.kdo.ge = { k: 'poda', T: PODT, t: 0 };
  }
  const k = p.kdo.position,
    X = dum ? dum.ox : 0,
    Z = dum ? dum.oz : 0,
    tt = p.t + (p.pri || 0),
    w = hla(tt / 0.8);
  h.px = p.x + (p.cil[0] - p.x) * w;
  h.pz = p.z + (p.cil[1] - p.z) * w;
  p.px = h.px;
  p.pz = h.pz;
  const r = Math.atan2(-(k.z + Z - h.pz), k.x + X - h.px);
  h.pr = p.r + uhel(r - p.r) * w;
  if (tt < 0.9) h.cr = p.c + uhel(r + p.uh - p.c) * w;
  h.v = h.pv = 0;
  p.ge.t = p.t;
  p.ge.q = hla((p.t - 0.85) / 0.6) * hla((2.55 - p.t) / 0.6);
  const q = p.vec();
  if (q) {
    q.visible = p.t > (p.nes ?? 0.75);
    const u = hla((p.t - 1.55) / 0.3);
    if (u < 1 || p.hned) {
      if (p.na) naPult(q, p.na);
      else doRuky(pan, q, p.druh);
      podV.copy(q.position);
    }
    if (u < 1) {
      doRuky(p.kdo, q, p.druh);
      p.kdo.updateMatrixWorld();
      pan.updateMatrixWorld();
      p.kdo.localToWorld(q.position);
      pan.worldToLocal(q.position);
      q.position.lerp(podV, u);
    }
  }
  if (!p.rek && p.t > 1.8) {
    p.rek = 1;
    zprava(p.txt, 4);
    mluvT = 0;
    p.rec?.();
  }
  if (p.t > PODT) {
    h.pod = null;
    p.hned?.();
    podPo = p.po ? { t: 0.9, f: p.po } : null;
  }
}
// póza hráče, který něco nese nebo si bere
const neseG = h =>
  h.akt?.ge || h.ge || (h.pod ? h.pod.ge : dum ? (h.pul ? (h.sed ? PIVS : PIVG) : null) : h.zmr > 0 && !h.akt ? ZMRG : null);
