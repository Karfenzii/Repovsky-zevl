// ---------- spojení s ostatními hráči: můj stav ven, ověřené stavy dovnitř ----------
// Odkud místnost je, ví jen sitMistnost(). Můj stav (presence) jsou krátká pole a posílají se jen ta, která se změnila:
// v formát, a avatar a av jeho pořadí, p pohyb, i ostatní, g gesto [pořadí, druh nebo -1], z rychlá zpráva [pořadí, číslo].
// p = celá čísla v poměrech SIT_P: [čas ms, stav, x, y, z, otočení, rychlost, póza, běh, hlava, předklon, náklon, volant, kolébání, brzda],
//     všechno absolutní, nuly na konci se vynechají (chůze kolem 45 B). Při stání se neposílá nic.
// la = [lak, kola] vlastního auta z garáže, popis v garaz.js
// o = odkopnuté popelnice, popis v popelnice.js
// i = [pauza, opilost 0-3, drží 0 nic 1 cigáro 2 pivo, druh vozu, uvnitř]
// Co přijde od ostatních, je nedůvěryhodné: projde jen sitVzor, sitCele a avatarOver.
const SIT_V = 1,
  SIT_P = [1, 1, 100, 100, 100, 100, 10, 50, 50, 20, 100, 100, 50, 100, 1],
  SIT_STAV = ['pesky', 'auto', 'let', 'shora'],
  SIT_DRUHY = ['hatch', 'kombi', 'suv', 'van', 'traktor', 'kamion', 'bus'],
  SIT_BARVY = [
    '#e8482f',
    '#2f86e0',
    '#f2b41c',
    '#2fa35a',
    '#a05ad8',
    '#17b3b8',
    '#ff7ab0',
    '#8a6a3a',
    '#b7d433',
    '#5b6ee0',
    '#ff8a2a',
    '#7f8c93',
  ],
  SIT_MAX = 256;
const sit = { stav: 'ne', ja: null, hraci: new Map(), skryti: new Set(), duvod: '' };
let sitR = null, // místnost
  sitUns = [],
  sitVyp = 0,
  sitZac = 0,
  sitPosl = 0, // kdy odešel poslední stav
  sitZnovu = 0,
  sitText = '',
  sitGe = null;
const sitMoje = (sit.moje = { v: SIT_V, z: [0, -1] }),
  sitTemata = new Map(),
  sitZmeny = new Set(),
  sitE = new THREE.Euler(),
  sitTed = () => performance.now(),
  sitTicho = p => p?.catch?.(() => {}),
  sitZkus = (f, ...a) => {
    try {
      f(...a);
    } catch (e) {
      console.warn('sit', e);
    }
  };
function sitZmena() {
  for (const f of sitZmeny) sitZkus(f, sit);
}
const sitStavNa = f => (sitZmeny.add(f), () => sitZmeny.delete(f));
function sitStavDej(s, duvod = '') {
  if (sit.stav === s && sit.duvod === duvod) return;
  sit.stav = s;
  sit.duvod = duvod;
  sitZmena();
}

// ---- odesílání
function sitPole(k, h) {
  if (h == null) delete sitMoje[k];
  else sitMoje[k] = h;
  if (sitR) sitTicho(sitR.presence({ [k]: h ?? null }));
}
async function sitPosli(tema, data) {
  if (!sitR || sit.stav != 'je') return false;
  try {
    await sitR.emit(tema, data);
    return true;
  } catch (e) {
    // kdo nesmí posílat, musí to volající poznat
    if (e?.code == 'not_permitted') throw e;
    return false;
  }
}
function sitNa(tema, f) {
  if (!sitTemata.has(tema)) {
    sitTemata.set(tema, new Set());
    if (sitR) sitTema(tema);
  }
  sitTemata.get(tema).add(f);
  return () => sitTemata.get(tema).delete(f);
}
function sitTema(tema) {
  const R = sitR;
  sitUns.push(
    R.on(tema, m => {
      if (R !== sitR || !m || m.sameTab || m.kind === 'agent') return;
      const h = sit.hraci.get(m.peer);
      if (!h || sit.skryti.has(h.id)) return;
      // nikdo nesmí zahltit ostatní: nejvýš 50 zpráv za sekundu od jednoho
      const t = sitTed();
      h.zet = Math.min(60, h.zet + (t - h.zetT) * 0.05);
      h.zetT = t;
      if (h.zet < 1) return;
      h.zet--;
      for (const f of sitTemata.get(tema)) sitZkus(f, h.id, m.data);
    }),
  );
}
// Co se posílá, je přesně to, co je u mě vidět: poloha a náklon postavy nebo auta a póza, kterou dostala.
function sitVzorek() {
  const h = hra;
  if (!h || !pan) return [3];
  if (!pan.sitA) {
    const g = pan,
      f = g.hyb;
    g.sitA = [0, 0];
    g.hyb = (...q) => {
      g.sitA[0] = q[1];
      g.sitA[1] = q[2] || 0;
      return f(...q);
    };
  }
  const o = h.au || pan,
    P = o.position,
    e = sitE.setFromQuaternion(o.quaternion, 'YZX'),
    hq = Math.floor(pan.sitA[1] / 2);
  let a = pan.sitA[0] || 0,
    be = pan.sitA[1] - 2 * hq,
    v = h.au || h.let || !h.akt?.vl ? h.v || 0 : 0;
  // kdo dá pauzu v běhu, stojí
  if (pauza()) {
    v = be = 0;
    if (a > 0 && a <= 1) a = 0;
  }
  const L = [h.au ? 1 : h.let ? 2 : 0, P.x, P.y, P.z, uhel(e.y), v];
  if (h.au) L.push(0, 0, 0, e.z, e.x, h.st || 0, h.nak || 0, brzda() && h.v > -0.3 ? 1 : 0);
  else L.push(a, be, hq ? hq / 50 - 1.5 : 0, e.z, e.x);
  for (let i = 0; i < L.length; i++) L[i] = Math.round(L[i] * SIT_P[i + 1]) || 0;
  while (L.length > 1 && !L[L.length - 1]) L.pop();
  return L;
}
// jednou za snímek (před vykreslením, poloha je mezi kroky dopočítaná) a jako záloha z časovače při skryté kartě
function sitKrok(hned) {
  if (!sitR || sit.stav != 'je') return;
  const t = sitTed();
  if (!hned && t - sitPosl < 92) return;
  const h = hra,
    p = sitVzorek(),
    i = h
      ? [
          pauza() || document.hidden ? 1 : 0,
          Math.min(3, Math.round((h.prom || 0) * 2)),
          dum && h.pul ? 2 : h.kouri > 0 ? 1 : h.zmr > 0 && !dum ? 3 + h.zmD : 0,
          Math.max(0, SIT_DRUHY.indexOf(h.au?.druh_)),
          haKod(),
        ]
      : [0, 0, 0, 0, 0];
  const Z = {},
    P = p.join();
  if ((h?.ge || null) !== sitGe) {
    sitGe = h?.ge || null;
    Z.g = [((sitMoje.g?.[0] || 0) + 1) % 1e6, sitGe ? GESTA.findIndex(q => q[1] == sitGe.k) : -1];
  }
  if (i.join() !== sitMoje.i?.join()) Z.i = i;
  const d = promackyVen(h?.au);
  if (d.join() !== (sitMoje.d || []).join()) Z.d = d;
  const la = garVen(h?.au);
  if (la?.join() !== sitMoje.la?.join()) Z.la = la;
  // po zastavení se poloha jednou zopakuje, kdyby se poslední zpráva ztratila; pak je ticho
  if (P !== sitText) sitZnovu = 0;
  if (P !== sitText || (!sitZnovu && t - sitPosl > 400 && (sitZnovu = 1))) Z.p = [Math.round(t), ...p];
  sitText = P;
  if (!Object.keys(Z).length) return;
  sitPosl = t;
  Object.assign(sitMoje, Z);
  sitTicho(sitR.presence(Z));
}

// ---- příjem
const sitCele = (v, n) => Number.isInteger(v) && v >= 0 && v < n,
  sitDalsi = q => Array.isArray(q) && q.length == 2 && Number.isInteger(q[0]) && Number.isInteger(q[1]);
// jedno měření pohybu od cizího hráče, nebo null
function sitVzor(p) {
  if (!Array.isArray(p) || p.length < 2 || p.length > SIT_P.length || !p.every(Number.isFinite)) return null;
  const c = SIT_P.map((k, i) => (p[i] || 0) / k),
    [t, s, x, y, z] = c;
  if (t < 0 || t > 1e13 || !sitCele(s, 4)) return null;
  const o = {
    t,
    s,
    x,
    y,
    z,
    r: uhel(c[5]),
    v: clamp(c[6], -15, 80),
    a: clamp(c[7], -1, 7),
    be: clamp(c[8], 0, 1),
    hl: clamp(c[9], -1.4, 1.4),
    n: clamp(c[10], -1.6, 1.6),
    b: clamp(c[11], -1.6, 1.6),
    st: clamp(c[12], -0.8, 0.8),
    ko: clamp(c[13], -0.3, 0.3),
    br: c[14] ? 1 : 0,
    skok: 0,
  };
  if (s == 3) return Object.assign(o, { x: 0, y: 0, z: 0, v: 0 });
  if (!naVychode(x, z) && (Math.abs(x) > D.W / 2 + 5 || Math.abs(z) > D.H / 2 + 5)) return null;
  // pod zem ani do vesmíru
  if (y > 400 || y < vyska(x, z) - 6) return null;
  return o;
}
const sitJmeno = n =>
  (typeof n == 'string' ? n : '')
    .slice(0, 64)
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
    .replace(/\p{M}{3,}/gu, '')
    .trim()
    .slice(0, 16)
    .trim() || 'Soused';
// avatar se ověřuje jen při změně a nejvýš jednou za sekundu, aby se na něm nedala hra zdržovat
function sitAvatar(h, t) {
  if (t - h.avT < 1000) return false;
  const P = h.avCeka,
    n = h.jmeno;
  h.avCeka = null;
  h.avV = P.av;
  h.avT = t;
  h.avatar = avatarOver(P.a);
  h.jmeno = sitJmeno(h.avatar?.n);
  h.avZ = (h.avZ || 0) + 1;
  return n !== h.jmeno;
}
function sitSmaz(id) {
  const h = sit.hraci.get(id);
  if (!h) return false;
  hraciZahod(h);
  return sit.hraci.delete(id);
}
function sitPrijmi(q) {
  if (!q || typeof q.peer != 'string') return false;
  if (q.sameTab) {
    sit.ja = q.peer;
    return false;
  }
  if (q.kind === 'agent') return false;
  const P = q.presence;
  let h = sit.hraci.get(q.peer);
  if (!P || typeof P != 'object' || P.v !== SIT_V || !P.p) return sitSmaz(q.peer);
  const p = sitVzor(P.p),
    t = sitTed();
  if (!p) return false;
  let novy = false;
  if (!h) {
    if (sit.hraci.size >= SIT_MAX) return false;
    let c = 0;
    for (const z of q.peer) c = (c * 31 + z.charCodeAt(0)) >>> 0;
    h = {
      id: q.peer, by: typeof q.by == 'string' ? q.by : null, guest: !!q.guest, barva: SIT_BARVY[c % SIT_BARVY.length],
      x: p.x, y: p.y, z: p.z, r: p.r, v: 0, stav: SIT_STAV[p.s], avatar: null, jmeno: '', pauza: 0, prom: 0, drzi: 0, druh: 0, uvnitr: 0,
      vz: [], ge: null, avV: null, avT: -1e9, zet: 60, zetT: t, od: t,
    }; // prettier-ignore
    sit.hraci.set(h.id, h);
    novy = true;
  }
  if (!h.avatar || P.av !== h.avV) h.avCeka = P;
  if (h.avCeka) novy = sitAvatar(h, t) || novy;
  const i = P.i;
  if (Array.isArray(i)) {
    h.pauza = i[0] === 1 ? 1 : 0;
    h.prom = sitCele(i[1], 4) ? i[1] : 0;
    h.drzi = sitCele(i[2], 9) ? i[2] : 0;
    h.druh = sitCele(i[3], SIT_DRUHY.length) ? i[3] : 0;
    h.uvnitr = sitCele(i[4], HA_KODY.length) ? i[4] : 0; // 1 Radnice, dál haly podle HA_KODY
  }
  h.de = P.d;
  h.la = garOver(P.la); // lak a kola z garáže
  h.o = P.o; // odkopnuté popelnice, ověřuje popOver
  h.l = P.l; // ohnuté lampy, ověřuje lamPrijmi
  if (sitDalsi(P.g) && P.g[0] !== h.gN) {
    const G = GESTA[P.g[1]];
    if (G && !(G[1] == 'pivo' && avDite(h.avatar?.t))) h.ge = { k: G[1], T: G[2], t: 0 };
    else if (h.ge) h.ge.t = Math.max(h.ge.t, h.ge.T - 0.35);
    h.gN = P.g[0];
  }
  if (sitDalsi(P.z)) {
    if (h.zN !== undefined && P.z[0] !== h.zN) hraciZprava(h.id, P.z[1]);
    h.zN = P.z[0];
  }
  // kdy zpráva opravdu přišla, i když na ni stránka neměla hned čas
  const d = Date.now() - q.updatedAt;
  sitMereni(h, p, t - (d > 0 && d < 2000 ? d : 0));
  return novy;
}
// zařadí měření; off je nejmenší pozorovaný rozdíl hodin (jeho a mých), jit kolísání doručení, mez rozestup měření
function sitMereni(h, p, t) {
  const L = h.vz,
    m = L[L.length - 1],
    d = t - p.t;
  if (h.off === undefined || Math.abs(d - h.off) > 3000 || (m && m.t - p.t > 3000)) {
    h.off = d;
    h.jit = 20;
    h.mez = 100;
    L.length = 0;
    p.skok = 1;
    return L.push(p);
  }
  if (d < h.off) h.off = d;
  else h.off += (d - h.off) * 0.01;
  h.jit = Math.min(250, Math.max(h.jit * 0.985, d - h.off));
  if (m) {
    const g = p.t - m.t;
    if (g <= 0) return;
    if (g < 1000) h.mez += (g - h.mez) * 0.1;
    // rychleji než jeho pohyb umožňuje: přenesl se, přesuň ho bez klouzání
    if (Math.hypot(p.x - m.x, p.z - m.z) > ([12, 70, 65, 0][p.s] * g) / 1000 + 2.5 || Math.abs(p.y - m.y) > (40 * g) / 1000 + 3)
      p.skok = 1;
    // po stání neklouže celou pauzu, ale vyrazí teprve teď
    else if (g > 180 && Math.abs(m.v) < 0.3) L.push({ ...m, t: p.t - 100, skok: 0 });
  }
  L.push(p);
  if (L.length > 24) L.splice(0, L.length - 24);
}

// ---- místnost
function sitPeers(c) {
  let z = false;
  for (const q of c.left || []) z = sitSmaz(q.peer) || z;
  for (const L of [c.joined, c.updated])
    for (const q of L || [])
      try {
        z = sitPrijmi(q) || z;
      } catch (e) {
        console.warn('sit', e);
      }
  if (z) sitZmena();
}
// srovná seznam s místností (po návratu spojení)
function sitSrovnej() {
  const P = sitR?.peers?.();
  if (!P) return;
  const je = new Set(P.map(q => q.peer));
  for (const id of [...sit.hraci.keys()]) if (!je.has(id)) sitSmaz(id);
  sitPeers({ joined: P });
  sitZmena();
}
function sitOdpoj() {
  for (const f of sitUns) sitZkus(f);
  sitUns = [];
  clearTimeout(sitVyp);
  sitVyp = 0;
  sitR = null;
  for (const id of [...sit.hraci.keys()]) sitSmaz(id);
}
function sitVstup(R) {
  sitOdpoj();
  sitR = R;
  sitText = '';
  const chyba = e => {
    if (R !== sitR) return;
    sitOdpoj();
    sitStavDej(e?.code == 'not_granted' ? 'ne' : 'chyba', e?.code || '');
  };
  sitUns.push(R.onPeers(sitPeers, chyba));
  sitUns.push(
    R.onConnection(on => {
      if (R !== sitR) return;
      clearTimeout(sitVyp);
      sitVyp = 0;
      if (on) {
        sitText = '';
        sitStavDej('je');
        sitSrovnej();
        sitKrok(true);
      } else if (sit.stav == 'je')
        // krátké obnovení spojení je běžné, nikdo kvůli němu nemizí
        sitVyp = setTimeout(() => {
          sitStavDej('pripojuji');
          for (const id of [...sit.hraci.keys()]) sitSmaz(id);
          sitZmena();
        }, 2500);
      else sitStavDej('pripojuji');
    }, chyba),
  );
  for (const t of sitTemata.keys()) sitTema(t);
  sitTicho(R.presence({ ...sitMoje }));
}
// Jediné místo, které ví, odkud místnost je: vlastní server (ws.js), jinak claude.ai, jinak null.
// Místnost má presence, onPeers, emit, on, connected a onConnection; peers() je dobré mít.
async function sitMistnost() {
  try {
    // mistnostWS smí být funkce, slib i hotový objekt; null znamená, že server není nastavený
    const f = window.mistnostNahrada || mistnostWS,
      W = await (typeof f == 'function' ? f() : f);
    if (W) return W;
  } catch (e) {
    console.warn('sit', e);
  }
  try {
    // může trvat i minutu, hra na to nečeká
    return (await window.claude?.use?.('room')) || null;
  } catch (e) {
    return null;
  }
}
// společná hra jen s přezdívkou a vlastní postavou; bez nich se nepřipojí a hra zůstane pro jednoho
const sitSpolecna = () => !!(window.mistnostNahrada || (wsZde() ? wsKod() : window.claude?.use)),
  sitBezJmena = () => sitSpolecna() && !avatarMuj().n;
// kdo jednou uloží postavu s přezdívkou, připojí se hned
function sitPockej() {
  hraciStav();
  if (!avatarZmena.includes(sitDoplneno)) avatarZmena.push(sitDoplneno);
  // kdo přišel s kódem party, vyplní to hned
  if (wsZde() && wsKod()) avatarOtevri(true);
}
function sitDoplneno() {
  if (!sitBezJmena()) sitStart();
}
async function sitStart() {
  if (sitZac) return;
  if (sitBezJmena()) return sitPockej();
  sitZac = 1;
  hraciInit();
  sitStavDej('pripojuji');
  const R = await sitMistnost();
  if (!R) return sitStavDej('ne');
  const av = () => {
    sitPole('av', ((sitMoje.av || 0) + 1) % 1e6);
    sitPole('a', avatarMuj());
  };
  av();
  avatarZmena.push(av);
  try {
    sit.bin = !!R.bin;
    sitVstup(R);
  } catch (e) {
    console.warn('sit', e);
    sitOdpoj();
    return sitStavDej('chyba');
  }
  // při skryté kartě snímky neběží; ostatní se mají dozvědět, že mám pauzu
  setInterval(() => sitTed() - sitPosl > 300 && sitKrok(), 500);
  document.addEventListener('visibilitychange', () => sitKrok(true));
}
