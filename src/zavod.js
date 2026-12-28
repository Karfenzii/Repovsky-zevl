// ---------- závod s kamarády: společný start, průběžné pořadí a výsledky ----------
// Číslo 21 je mimo řadu jako skok. Server o závodě neví: každý posílá v poli zv jen svůj stav a pořadí si spočítá každý sám.
// zv = [závod, jezdec, stav, místo na startu, projeté brány, čas ms]; stav 1 pořádá (čas = kolik zbývá do startu),
//      2 je na startu, 3 jede, 4 dojel (čas = výsledek), 5 vzdal.
// Hodiny hráčů se neporovnávají: pořadatel každou sekundu opakuje, kolik zbývá, a platí nejdřívější odhad.
// Zpoždění linky tak start posune jen o tolik, kolik trvala nejrychlejší z těch zpráv.
const ZAV_I = 21,
  ZAV_S = [75, 32], // startovní i cílová čára
  ZAV_OD = [-55, 56], // odkud k ní vede ulice s místy na startu
  ZAV_B = [[201, -239], [183, -113], [-264, 109], [-226, -53], [-164, -32], ZAV_S], // prettier-ignore
  ZAV_CEKA = 40000, // jak dlouho se čeká na přihlášky
  ZAV_HNED = 5000, // odpočet po „Odstartovat hned“
  ZAV_N = 20, // nejvíc míst na startu
  ZAV_KC = [400, 250, 150, 100],
  zavKdo = 1 + Math.floor(Math.random() * 1e9), // pozná jezdce i po výpadku, kdy dostane nové číslo hráče
  zavCas = ms => mmss(ms / 1000) + ',' + String(Math.floor((ms % 1000) / 10)).padStart(2, '0'),
  zavZe = n => (/^([23467]|1[2-7]|20)$/.test(n) ? 'ze ' : 'z ') + n, // ze 3, z 5
  zavNe = new Set(); // odmítnuté pozvánky
UKOLY[ZAV_I] = ['Závod s kamarády', 'Společný start, šest bran po obci a výsledky. Ostatním ve hře přijde pozvánka.'];
ODEMK[ZAV_I] = 0;
SEZNAM.push(ZAV_I);
let zav = null, // můj závod, po dojetí zůstává kvůli výsledkům
  zavTr = null,
  zavCara = null,
  zavAuta = [],
  zavPozv = null,
  zavHud = '';

// ---- příjem od ostatních; volá sitPrijmi, t je kdy zpráva přišla
function zavodCti(h, q, t) {
  if (q === h.zvR) return;
  h.zvR = q;
  const [id, kdo, stav, misto, f, cas] = Array.isArray(q) && q.length == 6 && q.every(Number.isInteger) ? q : [];
  if (!(id > 0 && id <= 1e9 && kdo > 0 && kdo <= 1e9 && stav > 0 && stav < 6) || !sitCele(misto, ZAV_N) || !sitCele(f, 7))
    return void (h.zv = null);
  if (!sitCele(cas, stav == 1 ? ZAV_CEKA + 1 : 3.6e6)) return void (h.zv = null);
  const p = h.zv?.id === id ? h.zv.start : 1e15;
  h.zv = { id, kdo, stav, misto, f, cas, start: stav == 1 ? Math.min(p, t + cas) : p };
}
const zavJini = () => [...sit.hraci.values()].filter(h => h.zv && !sit.skryti.has(h.id)),
  zavCeka = () => !!zav && zav.stav < 3,
  zavJede = () => !!zav && zav.stav == 3;
function zavodPosli(zbyva = 0) {
  const z = zav;
  sitPole('zv', z && [z.id, zavKdo, z.stav, z.misto, z.f, Math.round(z.stav == 1 ? clamp(zbyva, 0, ZAV_CEKA) : z.cas)]);
}

// ---- trať: vzdálenosti k branám a místa na startu
function zavodTrat() {
  if (zavTr) return zavTr;
  const B = ZAV_B.map(b => uzel(...b)),
    D_ = B.map(b => delky(b)),
    za = [0];
  // kolik zbývá do cíle za každou branou
  for (let i = B.length - 1; i > 0; i--) za.unshift(za[0] + D_[i].d[B[i - 1]]);
  const { p } = D_[5],
    P = [];
  for (let n = uzel(...ZAV_OD); n >= 0; n = p[n]) P.unshift(graf.N[n]);
  const na = l => {
    for (let i = 1; i < P.length; i++) {
      const d = k2(...P[i - 1], ...P[i]);
      if (l <= d || i == P.length - 1) return [0, 1].map(j => P[i - 1][j] + ((P[i][j] - P[i - 1][j]) * l) / (d || 1));
      l -= d;
    }
  };
  const misto = (l, bok) => {
    const [x, z] = na(l),
      a = na(Math.max(0, l - 3)),
      b = na(l + 3),
      r = Math.atan2(-(a[1] - b[1]), a[0] - b[0]);
    return [x + Math.sin(r) * bok, z + Math.cos(r) * bok, r];
  };
  const mista = [];
  for (let l = 5; mista.length < ZAV_N && l < 118; l += 7)
    for (const s of [1, -1]) {
      const m = [1.6, 1.3, 1].map(b => misto(l, b * s)).find(m => mistoAuta(...m, 4.5));
      if (m && mista.length < ZAV_N) mista.push(m);
    }
  return (zavTr = { D: D_, za, mista, cara: misto(1.5, 0) });
}
// kolik metrů zbývá do cíle tomu, kdo má za sebou f bran
function zavodZbyva(f, x, z) {
  if (f > 5) return 0;
  const { D: L, za } = zavodTrat(),
    { d, p } = L[f],
    n = uzel(x, z),
    k = p[n],
    a = d[n] + k2(x, z, ...graf.N[n]);
  return za[f] + (k < 0 ? a : Math.min(a, d[k] + k2(x, z, ...graf.N[k])));
}
function zavodCaraDej() {
  if (zavCara) return;
  const o = { p: [], c: [] },
    [x, z, r] = zavodTrat().cara,
    M = new THREE.Matrix4().makeRotationY(r).setPosition(x, vyska(x, z), z);
  for (let i = 0; i < 2; i++)
    for (let j = -5; j < 5; j++)
      dil(o, 'k', (i + j) & 1 ? '#f4f4f0' : '#1c1f22', i * 0.55, 0.07, j * 0.55 + 0.27, 0.55, 0.02, 0.55, M);
  zavCara = new THREE.Mesh(
    geo(o.p, { col: o.c, no: o.no }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
  );
  scene.add(zavCara);
  kvMat();
}
// cizí auta má každý hráč jiná, po dobu závodu proto nejezdí nikomu
function zavodProvoz(on) {
  if (!on) {
    for (const q of auta) q.visible = false;
    return void zavAuta.push(...auta.splice(0));
  }
  const h = hra,
    [X, Z] = h ? (h.au ? [h.x, h.z] : [h.px, h.pz]) : [1e6, 0];
  for (const q of zavAuta) if (k2(q.position.x, q.position.z, X, Z) < 30) q.userData.s = (q.userData.s + 60) % q.userData.t.L;
  auta.push(...zavAuta.splice(0));
}

// ---- přihláška
// koho odmítl proužkem, k tomu se dá ještě přidat přes Úkoly (vse)
function zavodPozvanka(vse) {
  const t = sitTed();
  return zavJini()
    .filter(h => h.zv.stav == 1 && h.zv.start - t > 1500 && (vse || !zavNe.has(h.zv.id)) && !(zav?.id === h.zv.id && zavCeka()))
    .sort((a, b) => a.zv.start - b.zv.start || a.zv.id - b.zv.id)[0];
}
function zavodNaMisto() {
  const h = hra,
    M = zavodTrat().mista,
    [x, z, r] = M[zav.misto % M.length];
  if (h.au !== moje) {
    if (h.au) vystup(true);
    nastup(moje);
  }
  opravAuto(moje);
  moje.position.set(x, vyska(x, z) + 0.05, z);
  moje.rotation.set(0, r, 0);
  Object.assign(h, { x, z, r, cr: r, co: 0, sk: null, vx: 0, vz: 0, v: 0, w: 0, st: 0, zl: 0, avys: null, tma: 0.5 });
}
// první volné místo; kdo má přednost, zůstává, ostatní uhnou
function zavodMisto() {
  const S = new Set(
    zavJini()
      .filter(h => h.zv.id === zav.id && (h.zv.stav == 1 || h.zv.kdo < zavKdo || !zav.usazen))
      .map(h => h.zv.misto),
  );
  let i = zav.usazen ? zav.misto : 0;
  if (zav.usazen && !S.has(i)) return false;
  for (const h of zavJini()) if (h.zv.id === zav.id) S.add(h.zv.misto);
  for (i = 0; S.has(i) && i < ZAV_N - 1;) i++;
  zav.misto = i;
  zav.usazen = 1;
  return true;
}
function zavodHned() {
  const t = sitTed() + ZAV_HNED;
  if (zav?.stav != 1 || !zav.L.size || t >= zav.start) return;
  zav.start = t;
  zavodPosli(ZAV_HNED);
}
function zavodZrus(t) {
  const h = hra;
  h.mise = h.cil = h.nav = null;
  zakUklid();
  zprava(t, 4);
}
ZAK[ZAV_I] = {
  od: ZAV_S,
  auto: 1,
  zavod: 1,
  // jde to vůbec? volá ukol() ještě před zrušením rozdělané práce
  smi() {
    if (zavCeka() && hra.mise === zav.m) return (panel(false), false);
    const t =
      sit.stav != 'je'
        ? 'Závod je pro společnou hru. V pauze zadej kód party'
        : !sit.hraci.size
          ? 'Zatím tu nikdo další není. Pozvi kamarády, pozvánku zkopíruješ v pauze'
          : '';
    if (!t) return true;
    panel(false);
    zprava(t, 5);
    return false;
  },
  start(m) {
    const p = zavodPozvanka(true),
      t = sitTed();
    zav = {
      m, id: p ? p.zv.id : 1 + Math.floor(Math.random() * 1e9), stav: p ? 2 : 1, start: p ? p.zv.start : t + ZAV_CEKA,
      kdo: p ? p.zv.kdo : zavKdo, por: p?.jmeno, misto: 0, usazen: 0, f: 0, cas: 0, L: new Map(), videt: t, posl: t, od: t, cislo: 9, P: [],
    }; // prettier-ignore
    zavodMisto();
    zavodNaMisto();
    zavodPosli(zav.start - t);
    zavodCaraDej();
    zavodProvoz(false);
    zprava(p ? 'Jsi na startu, pořádá ' + p.jmeno : 'Pozvánka odešla všem ve hře', 4);
    zavodTik();
  },
  get navrat() {
    return zavCeka() ? () => zprava('Stojíš na startu, za chvíli se jede', 2) : undefined;
  },
  get smer() {
    const f = zav.f;
    return f == 5 ? ['Projeď cílem', 'Cíl'] : ['Projeď branou', 'Brána ' + (f + 1) + ' z 6'];
  },
  get stav() {
    if (!zav) return '';
    const n = zav.L.size + 1;
    return zavCeka()
      ? 'Závod, na startu ' + n
      : (zav.P.findIndex(q => q.ja) + 1 || 1) +
          '. ' +
          zavZe(n) +
          (zav.stav == 4 ? ', v cíli' : ', brána ' + Math.min(6, zav.f + 1) + '/6');
  },
  rada: () => (zavCeka() ? (zav.start - sitTed() > 3500 ? 'Připrav se, jede se po odpočtu' : '') : ''),
  krok(dt, X, Z, m) {
    const h = hra,
      z = zav,
      t = sitTed(),
      zb = z.start - t;
    if (zavCeka()) {
      m.cas = Math.max(0.01, zb / 1000);
      m.t = 0;
      if (zb > 0) {
        // do startu auto drží na místě
        const [x, y, r] = zavodTrat().mista[z.misto];
        if (h.au !== moje) zavodNaMisto();
        Object.assign(h, { x, z: y, r, vx: 0, vz: 0, v: 0, w: 0 });
        const n = Math.ceil(zb / 1000);
        if (n < z.cislo && n <= 3) {
          zavodCislo(n);
          zv('pip');
        }
        z.cislo = n;
        return;
      }
      zavodTik();
      if (h.mise !== m || zavCeka()) return;
    }
    m.cas = 0;
    m.t = Math.max(0, z.stav == 4 ? z.cas : t - z.start) / 1000;
    if (z.stav == 4) {
      // chvilka na zprávy od těch, kdo dojeli ve stejnou chvíli
      if (t > z.konec + 1200) zavodVyhodnot(m);
      return;
    }
    if (!h.au || k2(X, Z, ...h.cil) > 10) return;
    z.f++;
    m.f = z.f;
    zv('cil');
    if (z.f < 6) cilNa(...graf.N[uzel(...ZAV_B[z.f])]);
    else {
      z.stav = 4;
      z.cas = Math.round(t - z.start);
      z.konec = t;
      bezCile();
      zavodCislo('Cíl!');
    }
    zavodPosli();
    zavodTik();
  },
  konec() {
    zavodProvoz(true);
    if (zavCara) {
      scene.remove(zavCara);
      zavCara.geometry.dispose();
      zavCara.material.dispose();
      zavCara = null;
    }
    // odchod před startem přihlášku stáhne, po startu je to vzdaný závod
    if (zavCeka()) {
      zav = null;
      zavodPosli();
    } else if (zavJede()) {
      zav.stav = 5;
      zav.konec = sitTed();
      zavodPosli();
    }
    zavodTik();
  },
  vysledky() {
    const e = hraciEl('div', { id: 'zvv' });
    $('pu').prepend(e);
    zavHud = '';
    zavodTabulky();
  },
};
function zavodVyhodnot(m) {
  zavodPoradi();
  const p = zav.P.findIndex(q => q.ja) + 1,
    n = zav.P.length;
  m.vyd = ZAV_KC[Math.min(p, 4) - 1];
  hotovo(m, Math.max(1, 4 - p), rod('Dojel', 'Dojela') + ' jsi ' + p + '. ' + zavZe(n) + ', čas ' + zavCas(zav.cas) + '.');
}

// ---- pořadí: kdo dojel podle času, kdo jede podle zbývající cesty, nakonec kdo nedojel
function zavodPoradi() {
  const z = zav,
    t = sitTed(),
    h = hra;
  for (const o of zavJini()) {
    const q = o.zv;
    if (q.id !== z.id || q.kdo === zavKdo) continue;
    const s = z.L.get(q.kdo) || { kdo: q.kdo };
    const dojel = q.stav == 4 && s.stav != 4 && z.stav > 2;
    Object.assign(s, { stav: q.stav, misto: q.misto, f: q.f, cas: q.cas, jmeno: o.jmeno, barva: o.barva, vid: t });
    if (q.stav == 3) {
      // poslední měření se posune o zpoždění, jinak by se každý viděl před ostatními
      const v = o.vz[o.vz.length - 1],
        u = v ? Math.max(0, v.v) * clamp((t - o.off - v.t) / 1000, 0, 0.6) : 0;
      s.d = Math.max(0, zavodZbyva(q.f, v ? v.x : o.x, v ? v.z : o.z) - u);
    }
    z.L.set(q.kdo, s);
    if (dojel && hra && !(hra.zt > 0)) zprava(o.jmeno + ' v cíli, čas ' + zavCas(q.cas), 3);
  }
  for (const [k, s] of z.L) {
    // před startem se dá odejít, za jízdy se chvíli čeká na návrat spojení
    if (zavCeka() ? t - s.vid > 1500 : s.stav < 3 && t - z.start > 3000) z.L.delete(k);
    s.pryc = s.stav == 3 && t - s.vid > 10000;
  }
  const ja = { ja: 1, kdo: zavKdo, stav: z.stav, misto: z.misto, f: z.f, cas: z.cas, jmeno: 'Ty', barva: '#ff2f9a' };
  if (z.stav == 3 && h) ja.d = h.au ? zavodZbyva(z.f, h.x, h.z) : zavodZbyva(z.f, h.px, h.pz);
  const r = s => (s.stav == 4 ? 0 : s.stav == 5 || s.pryc ? 2 : 1);
  z.P = [ja, ...z.L.values()].sort(
    (a, b) =>
      r(a) - r(b) ||
      (r(a) == 0 ? a.cas - b.cas : r(a) == 1 && !zavCeka() ? (a.d ?? 1e9) - (b.d ?? 1e9) : a.misto - b.misto) ||
      a.kdo - b.kdo,
  );
}
// čtyřikrát za sekundu, i v pauze a na skryté kartě: závod na nikoho nečeká
function zavodTik() {
  const z = zav,
    t = sitTed();
  if (z) {
    zavodPoradi();
    if (zavCeka() && hra?.mise === z.m) {
      const P = z.stav == 2 && zavJini().find(h => h.zv.id === z.id && h.zv.kdo === z.kdo);
      if (P) {
        z.videt = t;
        if (P.zv.stav == 1) z.start = Math.min(z.start, P.zv.start);
      }
      if (z.stav == 2 && t - z.videt > 3000) return zavodZrus('Závod se ruší, ' + z.por + ' už není na startu');
      if (zavodMisto()) {
        zavodNaMisto();
        zavodPosli(z.start - t);
      }
      if (z.stav == 1 && t - z.posl > 950 && t < z.start) {
        z.posl = t;
        zavodPosli(z.start - t);
      }
      if (t >= z.start) {
        if (z.stav == 1 && !z.L.size) return zavodZrus('Nikdo se nepřidal, závod se ruší');
        z.stav = 3;
        zavodPosli();
        cilNa(...graf.N[uzel(...ZAV_B[0])]);
        zavodCislo('Jeď!');
        zv('cil');
        zavodPoradi();
      }
    } else if (zavJede() && !z.L.size && t - z.start > 4000 && hra?.mise === z.m) {
      z.stav = 5;
      zavodZrus('Závod se ruší, nikdo další nevyjel');
      zav = null;
      zavodPosli();
    } else if (z.stav > 3 && t - z.konec > 600000) {
      zav = null;
      zavodPosli();
    }
  }
  zavodTabulky();
}

// ---- ukazatele
function zavodCislo(t) {
  const e = $('zvo');
  e.textContent = t;
  e.hidden = false;
  clearTimeout(e.t_);
  e.t_ = setTimeout(() => (e.hidden = true), 950);
  if (klid) return;
  e.style.animation = 'none';
  void e.offsetWidth;
  e.style.animation = '';
}
function zavodRadky(P, popis) {
  return P.map(q => {
    const i = hraciEl('i');
    i.style.background = q.barva;
    return hraciEl(
      'div',
      { className: q.ja ? 'ja' : '' },
      hraciEl('b', { textContent: zav.P.indexOf(q) + 1 + '.' }),
      i,
      hraciEl('span', { textContent: q.jmeno }),
      hraciEl('small', { textContent: popis(q) }),
    );
  });
}
function zavodTabulky() {
  const z = zav,
    h = hra,
    vz = $('zvv'),
    ceka = zavCeka() && h?.mise === z.m,
    po = h && !ceka ? zavodPozvanka() : null,
    t = sitTed();
  let P = [],
    klic = '';
  // za jízdy nejvýš čtyři řádky: první a ti kolem mě
  const jede = z && z.stav > 2 && z.stav < 5 && h?.mise === z.m,
    ja = z ? z.P.find(q => q.ja) : null,
    popis = q => {
      if (q.stav == 4) return zavCas(q.cas);
      if (q.stav == 5) return 'vzdáno';
      if (q.pryc) return 'odpojeno';
      if (vz) return 'ještě jede';
      if (q.ja || ja.d === undefined || q.d === undefined) return '';
      const d = Math.round((q.d - ja.d) / 5) * 5;
      return d ? (d > 0 ? '−' : '+') + Math.abs(d) + ' m' : 'vedle tebe';
    };
  if (jede) {
    const i = z.P.indexOf(ja),
      n = z.P.length;
    P = n < 5 ? z.P : [z.P[0], ...z.P.slice(clamp(i - 1, 1, n - 3), clamp(i - 1, 1, n - 3) + 3)];
  } else if (vz && z) P = z.P;
  const s = ceka ? z.start : po?.zv.start;
  klic = [
    P.map(q => [q.kdo, z.P.indexOf(q), q.jmeno, popis(q)].join('|')).join(';'),
    !!vz,
    ceka,
    po?.zv.id,
    s && Math.ceil((s - t) / 1000),
    ceka && z.P.map(q => q.jmeno).join('|'),
    !!h?.mise,
  ].join('#');
  if (klic === zavHud) return;
  zavHud = klic;
  $('zvp').hidden = !jede;
  if (jede) $('zvp').replaceChildren(...zavodRadky(P, popis));
  if (vz && z) vz.replaceChildren(...zavodRadky(P, popis));
  const e = $('zvn');
  // poslední tři vteřiny patří odpočtu
  e.hidden = ceka ? s - t <= 3000 : !po;
  if (e.hidden) return void (zavPozv = null);
  const n = Math.max(0, Math.ceil((s - t) / 1000)),
    J = ceka ? z.P.filter(q => !q.ja).map(q => q.jmeno) : [],
    text = ceka
      ? (J.length ? 'Na startu s tebou: ' + J.join(', ') : 'Čekáme, kdo se přidá') + '. Start za ' + n + ' s'
      : po.jmeno + ' zve na závod, start za ' + n + ' s' + (h.mise ? '. Rozdělaný úkol se zruší' : ''),
    // tlačítka se nesmí vyměnit pod prstem, mění se jen text
    druh = ceka ? 'c' + z.stav + !!J.length : 'p' + po.zv.id;
  if (e.dataset.d !== druh || zavPozv === null) {
    e.dataset.d = druh;
    const b = (textContent, onclick, zn) => hraciEl('button', { textContent, className: zn ? 'zn' : '', onclick });
    e.replaceChildren(hraciEl('p'));
    if (!ceka) {
      if (zavPozv !== po.zv.id) zv('cil');
      e.append(
        b(mysl() ? 'Přidat se (J)' : 'Přidat se', zavodPridej, 1),
        b('Teď ne', () => (zavNe.add(po.zv.id), zavodTik())),
      );
    } else {
      if (z.stav == 1 && J.length) e.append(b(mysl() ? 'Odstartovat hned (J)' : 'Odstartovat hned', zavodHned, 1));
      e.append(b(z.stav == 1 ? 'Zrušit závod' : 'Odejít ze startu', () => zavodZrus('Závod bez tebe')));
    }
  }
  zavPozv = ceka ? 0 : po.zv.id;
  e.firstChild.textContent = text;
}
function zavodPridej() {
  if (hra && zavodPozvanka()) ukol(ZAV_I);
}
function zavodInit() {
  setInterval(() => sitZkus(zavodTik), 250);
  addEventListener('keydown', e => {
    if (e.code != 'KeyJ' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !hra || pauza() || $('zvn').hidden) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    zavCeka() ? zavodHned() : zavodPridej();
  });
}
const zavodApi = {
  get z() {
    return zav;
  },
  trat: zavodTrat,
  zbyva: zavodZbyva,
  pozvanka: zavodPozvanka,
  B: ZAV_B,
};
