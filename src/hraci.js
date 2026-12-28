// ---------- ostatní hráči ve světě: vyhlazený pohyb, postavy a auta, jména, mapka, seznam a rychlé zprávy ----------
// Srážky s nimi nejsou: projde se jimi i projede. Nikdo tak nikoho nemůže uvěznit, odtlačit ani nabourat a není co dohadovat.
const HRACI_N = 12, // nejvíc nakreslených, ostatní jen na mapce
  HRACI_D = [170, 330, 430], // na jakou dálku se kreslí pěší, auto a let
  HRACI_ZPR = [
    'Jdeš na pivko na Rko?',
    'Počkej na mě!',
    'Pojď sem!',
    'Kde jsi?',
    'Jo, jdu!',
    'Teď ne, díky.',
    'Dáme závod?',
    'Sejdem se na návsi!',
    'Jedem na Leťák!',
    'Ty jo, paráda!',
  ];
const hraciL = [], // právě nakreslení
  hraciBub = [];
let hraciVyber = 0,
  hraciDum = null,
  hraciT = 0, // čas pro dýchání a gesta, běží i při pauze
  hraciC = 0,
  hraciHl, // sdílený obrázek mluvení
  hraciKour,
  hraciOkno = 0,
  hraciOknoT = 0,
  hraciStat = -1,
  hraciRadky = '',
  hraciRekT = -1e9,
  hraciZnam = null;
const hraciVidet = () => hraciL.length > 0;

// ---- pohyb: ukazuje se stav asi před 150 ms, mezi dvěma měřeními se dopočítá, při výpadku chvíli pokračuje
function hraciPohyb(h, ted, dt) {
  const L = h.vz;
  if (!L.length) return;
  h.zp ??= 150;
  h.zp += (clamp(h.mez * 1.25 + h.jit, 150, 400) - h.zp) * Math.min(1, dt * 2);
  const T = ted - h.off - h.zp;
  while (L.length > 2 && L[1].t <= T) L.shift();
  let a = L[0],
    b = L[1],
    P = a,
    k = 0,
    dal = null; // měření, za které se právě dopočítává
  if (b && b.t <= T) {
    // novější měření zatím není
    const e = Math.min(300, T - b.t) / 1000,
      m = (b.t - a.t) / 1000;
    P = b;
    if (!b.skok && m < 0.6 && Math.abs(b.v) > 0.3 && e > 0) {
      // pokračuje podle posledního pohybu a do konce okna dobrzdí
      const s = (e - (e * e) / 0.6) / m;
      P = { x: b.x + (b.x - a.x) * s, y: b.y + (b.y - a.y) * s, z: b.z + (b.z - a.z) * s };
      dal = b;
    }
    a = b;
  } else if (b && !b.skok) {
    k = clamp((T - a.t) / (b.t - a.t), 0, 1);
    P = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
  }
  // každé přenesení jen jednou, měření si značku nechá, ať se přes něj nikdy neprolíná
  const skok = a.skok && h.skV !== a;
  if (skok) h.skV = a;
  const q = k ? b : a,
    pul = k > 0.5 ? b : a,
    mi = n => a[n] + (q[n] - a[n]) * k;
  // po výpadku skutečnost nesedí s dopočítaným: rozdíl se rozpustí, velký skočí
  if (skok) h.ex = h.ey = h.ez = 0;
  else if (h.dal && h.dal !== dal) {
    [h.ex, h.ey, h.ez] = [h.x - P.x, h.y - P.y, h.z - P.z];
    if (Math.hypot(h.ex, h.ez) > 12) h.ex = h.ey = h.ez = 0;
  }
  h.dal = dal;
  const u = Math.exp(-dt * 9);
  h.ex = (h.ex || 0) * u;
  h.ey = (h.ey || 0) * u;
  h.ez = (h.ez || 0) * u;
  const x = P.x + h.ex,
    z = P.z + h.ez,
    [c, n] = vpred(h.r),
    dx = x - h.x,
    dz = z - h.z,
    d = Math.hypot(dx, dz);
  h.usel = skok || d > 8 ? 0 : d;
  h.jel = skok || d > 8 ? 0 : dx * c + dz * n;
  h.x = x;
  h.y = P.y + h.ey;
  h.z = z;
  h.r = uhel(a.r + uhel(q.r - a.r) * k);
  for (const n of ['v', 'n', 'b', 'be', 'hl', 'st', 'ko']) h[n] = mi(n);
  h.br = a.br;
  h.stav = SIT_STAV[pul.s];
  // póza je číslo jen mezi stáním a chůzí, ostatní hodnoty jsou druhy
  const jde = p => p.a >= 0 && p.a <= 1;
  h.a = jde(a) && jde(q) ? mi('a') : pul.a;
}

// ---- kreslení
function hraciPlatno(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}
function hraciSprite(map) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
  );
  s.renderOrder = 8;
  return s;
}
// jmenovka: tečka v barvě hráče, jméno a znak pauzy
function hraciJmenovka(h) {
  const klic = h.jmeno + '|' + h.pauza;
  if (h.jmK === klic) return;
  h.jmK = klic;
  h.jm ??= hraciSprite(hraciPlatno(384, 64));
  const t = h.jm.material.map,
    x = t.image.getContext('2d');
  x.clearRect(0, 0, 384, 64);
  x.font = '700 36px Overpass, "Segoe UI", sans-serif';
  const p = h.pauza ? 34 : 0,
    s = Math.min(270, x.measureText(h.jmeno).width),
    w = s + 62 + p,
    o = (384 - w) / 2;
  h.jmW = w / 64;
  x.fillStyle = 'rgba(19,36,46,.78)';
  x.beginPath();
  x.arc(o + w - 28, 32, 28, -Math.PI / 2, Math.PI / 2);
  x.arc(o + 28, 32, 28, Math.PI / 2, Math.PI * 1.5);
  x.fill();
  x.fillStyle = h.barva;
  x.beginPath();
  x.arc(o + 26, 32, 10, 0, 7);
  x.fill();
  x.fillStyle = '#fff';
  x.textBaseline = 'middle';
  x.fillText(h.jmeno, o + 44, 34, 270);
  if (p) for (const i of [0, 13]) x.fillRect(o + 56 + s + i, 20, 8, 24);
  t.needsUpdate = true;
}
function hraciMluveni() {
  return (hraciHl ??= (() => {
    const t = hraciPlatno(64, 64),
      x = t.image.getContext('2d');
    x.fillStyle = '#2fa35a';
    x.beginPath();
    x.arc(32, 32, 30, 0, 7);
    x.fill();
    x.fillStyle = '#fff';
    [14, 28, 40, 24, 12].forEach((v, i) => x.fillRect(10 + i * 9.5, 32 - v / 2, 6, v));
    return t;
  })());
}
function hraciPostav(h) {
  h.g = avatarPostava(h.avatar, dum?.hala);
  h.gZ = h.avZ;
  h.fz = 0;
  h.g.traverse(q => {
    if (q.isMesh) q.sSt = q.castShadow;
  });
  hraciStat = -1;
  if (KV[kvL].niz) kvMat();
}
function hraciZahod(h) {
  const i = hraciL.indexOf(h);
  if (i >= 0) hraciL.splice(i, 1);
  if (h.g) {
    // vozík ze skladu má každý svůj
    h.g.vozik?.traverse(m => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    avatarUvolni(h.g);
    h.g.removeFromParent();
    h.g = null;
  }
  hraciAutoPryc(h);
  h.jm?.material.map.dispose(); // kouř a znak mluvení mají obrázek společný
  for (const k of ['jm', 'ml', 'kour']) {
    h[k]?.removeFromParent();
    h[k]?.material.dispose();
    h[k] = null;
  }
  h.jmK = '';
  for (const b of hraciBub) if (b.h === h) hraciBubPryc(b);
}
function hraciAutoPryc(h) {
  if (!h.auto) return;
  h.auto.removeFromParent();
  // materiál má každý vůz svůj, tvar je společný
  if (h.auto.material !== vozM[h.auto.barva_ + h.auto.druh_]) h.auto.material.dispose();
  h.auto = null;
}
// koho kreslit: nejbližších dvanáct na dohled ve stejném prostoru (venku, nebo uvnitř hospody)
function hraciVyberKoho() {
  const c = dum ? pan.position : cam.position,
    L = [];
  for (const h of sit.hraci.values()) {
    if (h.stav == 'shora' || h.uvnitr !== haKod() || sit.skryti.has(h.id)) continue;
    const d = Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) * (h.g ? 0.87 : 1);
    if (d < HRACI_D[SIT_STAV.indexOf(h.stav)]) L.push([d, h]);
  }
  L.sort((a, b) => a[0] - b[0]);
  const S = L.slice(0, HRACI_N).map(q => q[1]);
  for (const h of [...hraciL]) if (!S.includes(h)) hraciZahod(h);
  // nejvýš jedna nová postava za výběr, ať obraz neškubne
  for (const h of S) {
    if (h.g && h.gZ === h.avZ) continue;
    hraciZahod(h);
    try {
      hraciPostav(h);
      hraciL.push(h);
    } catch (e) {
      console.warn('avatar', e);
      hraciZahod(h);
      sit.skryti.add(h.id);
    }
    return true;
  }
  return false;
}
function hraciKresli(h, dt) {
  const S = dum ? dum.sc : scene,
    auto = h.stav == 'auto',
    druh = SIT_DRUHY[h.druh],
    G = h.g;
  if (G.parent !== S) S.add(G);
  G.visible = !auto;
  if (auto) {
    const la = druh == 'hatch' && h.la ? h.la.join() : '';
    if (h.auto && (h.auto.druh_ !== druh || h.auto.la_ !== la)) hraciAutoPryc(h);
    if (!h.auto) {
      h.auto = ozivit(vuz(h.barva, druh));
      h.auto.userData = { l: { bus: 11, kamion: 12, traktor: 4.6 }[druh] || 4.5 };
      h.auto.la_ = la;
      // původní lak nechá autu barvu hráče
      if (la) garVzhled(h.auto, h.la[0], h.la[1], !h.la[0] && h.barva);
      h.toc = 0;
    }
    const q = h.auto;
    if (q.parent !== S) S.add(q);
    q.position.set(h.x, h.y, h.z);
    q.rotation.set(h.b, h.r, h.n, 'YZX');
    h.toc = (h.toc + h.jel) % 1000;
    q.material.uk?.value.set(h.st, h.toc, h.ko, 0);
    q.material.us?.value.set(h.br, 0);
    if (q.de_ !== h.de) promackyDo(q, (q.de_ = h.de));
  } else {
    hraciAutoPryc(h);
    if (dum?.hala) haHost(h);
    G.position.set(h.x, h.y, h.z);
    // opilý se kymácí i vestoje
    const o = h.prom && !avDite(h.avatar?.t) && h.stav == 'pesky' && h.a >= 0 ? Math.sin(hraciT * 1.3 + G.s) * 0.035 * h.prom : 0,
      v = dt > 0 ? h.usel / dt : 0;
    G.rotation.set(h.b + o, h.r, h.n, 'YZX');
    h.vk = (h.vk || 0) + (Math.min(v, 9) - (h.vk || 0)) * Math.min(1, dt * 12);
    // nohy jdou podle skutečně uražené dráhy, takže po zemi nekloužou
    h.fz = h.a > 5.5 ? 0.6 : (h.fz + dt * krokFaze(h.vk, h.a > 0 && h.a <= 1 ? h.a : 0.6, h.be, G.m || 1)) % 6283.1853;
    if (h.ge && (h.ge.t += dt) > h.ge.T) h.ge = null;
    h.nohy ??= { n: [], x: 0, z: 0, r: 0 };
    h.nohy.dt = dt;
    h.nohy.st = h.vk < 0.7;
    // skok a dosednutí spoluhráče se poznají ze svislé rychlosti
    const vs = dt > 0 ? (h.y - (h.yp ?? h.y)) / dt : 0,
      letel = h.a > 4.5 && h.a < 5.5;
    h.yp = h.y;
    h.vsv = (h.vsv || 0) + (vs - (h.vsv || 0)) * Math.min(1, dt * 14);
    if (h.letel && !letel && h.stav == 'pesky') dosed(h, 3);
    h.letel = letel;
    dosedKrok(h, Math.min(dt, 0.03));
    h.nohy.sk = clamp(h.vsv / 3.4, -1, 1);
    h.nohy.vp = hla((h.vk - 1) / 3);
    h.nohy.dr = h.dr;
    G.hyb(
      h.fz,
      h.a,
      hlava(h.be, h.hl),
      Math.sin(hraciT * 1.7 + G.s),
      h.ge || (h.drzi > 2 && h.stav == 'pesky' ? ZMRG : h.drzi == 2 && !auto ? (h.a < -0.5 ? PIVS : PIVG) : null),
      nohyN(h.nohy, h.x, h.z, h.r, G.scale.x, h.stav != 'pesky'),
    );
  }
  hraciDrzi(h, auto);
  // jméno roste s dálkou, aby šlo přečíst, a pak zmizí
  hraciJmenovka(h);
  const J = h.jm,
    vy = auto ? { bus: 3.4, kamion: 3.7, traktor: 3 }[druh] || 1.75 : h.a < -0.5 ? 1.75 : h.stav == 'let' ? 1.5 : 1.98,
    d = Math.hypot(h.x - cam.position.x, h.y - cam.position.y, h.z - cam.position.z),
    ml = clamp(+hlasMluvi(h.id) || 0, 0, 1),
    dl = (auto || h.stav == 'let' ? 110 : 60) * (ml > 0.03 ? 1.6 : 1),
    vid = clamp((dl - d) / 15, 0, 1),
    // na telefonu na šířku by písmo mělo jen 7 bodů
    m = clamp(d * 0.034 * clamp(540 / innerHeight, 1, 1.5), 0.13, 2.6);
  if (J.parent !== S) S.add(J);
  J.visible = vid > 0;
  J.material.opacity = vid * (h.pauza ? 0.65 : 1);
  J.scale.set(m * 6, m, 1);
  J.position.set(h.x, h.y + vy + m * 0.5 + (h.jz ||= 0), h.z);
  h.mlu = Math.max(ml, (h.mlu || 0) * Math.exp(-dt * 6));
  if (h.mlu > 0.03 && !h.ml) h.ml = hraciSprite(hraciMluveni());
  if (h.ml) {
    if (h.ml.parent !== S) S.add(h.ml);
    h.ml.visible = h.mlu > 0.03 && vid > 0;
    h.ml.scale.setScalar(m * (0.9 + h.mlu * 0.7));
    h.ml.position.set(h.x, h.y + vy + m * 1.8 + h.jz, h.z);
  }
}
// jména, která by se na obrazovce kryla, se srovnají nad sebe; bližší zůstane dole
const jmV = new THREE.Vector3();
function hraciJmenaKrok(dt) {
  const L = hraciL.filter(h => h.jm?.visible);
  if (!L.length) return;
  cam.updateMatrixWorld();
  for (const h of L) {
    jmV.copy(h.jm.position);
    jmV.y -= h.jz;
    jmV.applyMatrix4(cam.matrixWorldInverse);
    const d = (h.jd = -jmV.z);
    h.jx = jmV.x / d;
    h.jy = h.j0 = jmV.y / d;
    h.jh = (h.jm.scale.y * 0.5) / d;
  }
  L.sort((a, b) => a.jd - b.jd);
  for (let i = 0; i < L.length; i++) {
    const h = L[i];
    if (h.jd < 0.3) continue;
    // po každém posunu znovu od začátku, výš může stát další
    for (let j = 0, n = 0; j < i && n < 12; j++) {
      const q = L[j],
        v = (h.jh + q.jh) * 1.05;
      if (q.jd < 0.3 || Math.abs(h.jx - q.jx) > h.jh * h.jmW + q.jh * q.jmW || Math.abs(h.jy - q.jy) >= v - 1e-5) continue;
      h.jy = q.jy + v;
      j = -1;
      n++;
    }
    h.jz += ((h.jy - h.j0) * h.jd - h.jz) * (1 - Math.exp(-dt * 12));
  }
}
// co drží: půllitr na dosah ruky, cigareta je vidět podle obláčku kouře
function hraciDrzi(h, auto) {
  const dosp = !avDite(h.avatar?.t), // dítěti se nevěří ani pivo, ani cigáro
    k = dosp && h.drzi == 1 && !auto;
  zmrzVRuce(h.g, h.drzi - 3, h.drzi > 2 && !auto && !h.ge && h.stav == 'pesky');
  pivoVRuce(h.g, h.drzi == 2 && !auto && !h.ge, !dosp);
  // vsedě stojí půllitr na stole, dokud si nepřihne
  if (h.a < -0.5 && lok(h.g.s) < 0.3) (h.g.piv?.visible ? h.g.piv : h.g.kof)?.position.set(0.42, 1.177, 0.12);
  if (k && !h.kour && kour[0]) {
    h.kour = hraciSprite((hraciKour ??= kour[0].material.map));
    h.kour.material.fog = true;
  }
  if (h.kour) {
    const t = ((hraciT + h.g.s) % 3.2) / 1.6,
      [c, n] = vpred(h.r);
    if (h.kour.parent !== h.g.parent) h.g.parent.add(h.kour);
    h.kour.visible = k && t < 1;
    h.kour.scale.setScalar(0.12 + t * 0.5);
    h.kour.position.set(h.x + c * (0.25 + t * 0.2), h.y + 1.55 + t * 0.6, h.z + n * (0.25 + t * 0.2));
    h.kour.material.opacity = 0.5 * Math.max(0, 1 - t);
  }
}
// jednou za snímek, i při pauze; dt je vlastní, protože svět při pauze stojí
function hraciKrok() {
  const t = sitTed(),
    dt = clamp((t - hraciC) / 1000, 0, 0.25);
  hraciC = t;
  if (hraciOkno && (hraciOknoT -= dt) < 0) {
    hraciOknoT = 1;
    hraciSeznam();
  }
  if (!sit.hraci.size) return;
  hraciT += dt;
  for (const h of sit.hraci.values()) {
    hraciPohyb(h, t, dt);
    if (h.avCeka && sitAvatar(h, t)) sitZmena();
  }
  if ((hraciVyber -= dt) <= 0 || hraciDum !== dum) {
    hraciDum = dum;
    hraciVyber = hraciVyberKoho() ? 0.05 : 0.4;
  }
  const p = poT;
  poT = hraciT;
  for (const h of hraciL) hraciKresli(h, dt);
  hraciJmenaKrok(dt);
  poT = p;
  hraciBubKrok(dt);
}
// kvKrok: vzdálené tvary aut a plošky stínu na nízké kvalitě; auto(síť) a F(x, y, z, r, délka, šířka) jsou jeho
function hraciStiny(auto, F, stat) {
  if (hraciStat !== !!stat) {
    hraciStat = !!stat;
    for (const h of hraciL)
      h.g.traverse(q => {
        if (q.sSt !== undefined) q.castShadow = q.sSt && !stat;
      });
  }
  if (dum) return;
  const c = cam.position;
  for (const h of hraciL) {
    if (h.stav == 'auto') {
      if (h.auto) auto(h.auto);
    } else if (stat && Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) < 60) {
      const y = vyska(h.x, h.z),
        n = Math.max(0, h.y - y);
      if (n < 40) F(h.x, h.stav == 'let' ? y + 0.1 : h.y + 0.05, h.z, 0, 0.75 + n * 0.03, 0.75 + n * 0.03);
    }
  }
}

// ---- mapka: tečky hráčů; kdo se nevejde, je menší na okraji
function hraciMapa(x, na, te, w) {
  const ven = [];
  let n = 0;
  for (const h of sit.hraci.values()) {
    if (h.stav == 'shora' || sit.skryti.has(h.id) || ++n > 64) continue;
    const [a, b] = na(h.x, h.z),
      d = Math.hypot(a - w / 2, b - w / 2);
    if (d < w / 2 - 12) te(a, b, h.barva, 11);
    else ven.push([d, a, b, h.barva]);
  }
  ven.sort((a, b) => a[0] - b[0]);
  for (const [d, a, b, f] of ven.slice(0, 9)) {
    const k = (w / 2 - 14) / d;
    te(w / 2 + (a - w / 2) * k, w / 2 + (b - w / 2) * k, f, 7);
  }
}

// ---- rychlé zprávy z pevného seznamu, posílá se jen číslo
function hraciBubPryc(b) {
  b.h = null;
  b.s.visible = false;
}
function hraciZprava(id, i) {
  const h = sit.hraci.get(id),
    t = sitTed();
  if (
    !h ||
    sit.skryti.has(id) ||
    !sitCele(i, HRACI_ZPR.length) ||
    (!i && (jsemDite() || avDite(h.avatar?.t))) ||
    t - (h.zprT ?? -1e9) < 1500
  )
    return;
  h.zprT = t;
  if (h.g) {
    let b = hraciBub.find(q => q.h === h) || hraciBub.find(q => !q.h);
    if (!b) {
      if (hraciBub.length < 4) {
        hraciBub.push((b = { s: bublina() }));
        b.s.material.toneMapped = false;
      } else b = hraciBub.reduce((a, q) => (q.t < a.t ? q : a));
    }
    b.h = h;
    b.t = 5;
    napisBub(b.s, HRACI_ZPR[i]);
  }
  if (hra && !hra.mise) zprava(h.jmeno + ': ' + HRACI_ZPR[i], 4);
}
function hraciBubKrok(dt) {
  for (const b of hraciBub) {
    if (!b.h) continue;
    if ((b.t -= dt) <= 0 || !b.h.jm) {
      hraciBubPryc(b);
      continue;
    }
    const J = b.h.jm;
    if (b.s.parent !== J.parent) J.parent?.add(b.s);
    b.s.visible = true;
    b.s.position.copy(J.position);
    b.s.position.y += J.scale.y * (b.h.mlu > 0.03 ? 2 : 0.6);
  }
}
async function hraciRekni(i) {
  if (!sitCele(i, HRACI_ZPR.length) || sit.stav != 'je') return false;
  const t = sitTed();
  if (t - hraciRekT < 1600) {
    zprava('Pomaleji, ať to stihnou přečíst', 2);
    return false;
  }
  hraciRekT = t;
  zprava('Říkáš: ' + HRACI_ZPR[i], 3);
  // kde zprávy posílat nesmí každý, projde to vlastním stavem
  if (!(await sitPosli('zprava', i).catch(() => false))) sitPole('z', [((sitMoje.z?.[0] || 0) + 1) % 1e6, i]);
  return true;
}

// ---- přenesení k hráči
function hraciPrenes(id) {
  const h = hra,
    o = sit.hraci.get(id),
    ne = (t, s = 3) => (zprava(t, s), false);
  if (!h || !o || h.pel) return false;
  if (o.stav == 'shora') return ne(o.jmeno + ' teď jen kouká shora');
  if (h.mise) return ne('Nejdřív dokonči nebo zruš úkol');
  if (h.akt) return ne('Nejdřív dokonči, co děláš');
  if (dum) return ne('Nejdřív vyjdi ven');
  const Hd = HALY[HA_KODY[o.uvnitr]],
    [X, Z] = Hd ? Hd.dv : o.uvnitr ? RADV : [o.x, o.z];
  let m = null;
  // kousek vedle, na volném místě; k letícímu dolů na zem
  for (let r = 1.6; r < 60 && !m; r += 1)
    for (let i = 0, n = Math.ceil(r * 5); i < n && !m; i++) {
      const a = -o.r + 0.6 + (i / n) * 6.283,
        x = X + Math.cos(a) * r,
        z = Z + Math.sin(a) * r;
      if ((naVychode(x, z) || (Math.abs(x) < D.W / 2 - 8 && Math.abs(z) < D.H / 2 - 8)) && lzePristat(x, z) && pesVolno(x, z))
        m = [x, z];
    }
  if (!m) return ne('Tam se teď nedá dostat');
  if (h.au) vystup(true);
  if (h.let) letKonec();
  Object.assign(h, { px: m[0], pz: m[1], v: 0, pv: 0, vys: 0, vy: 0, co: 0, tma: 0.6, zam: null, ge: null });
  h.pr = h.cr = Math.atan2(-(Z - m[1]), X - m[0]);
  pan.visible = true;
  pesPostav();
  zprava(
    o.uvnitr ? o.jmeno + (Hd ? ' je uvnitř (' + Hd.jmeno + ')' : ' je na Rku') + ', vejdi dovnitř' : 'Přenos k hráči: ' + o.jmeno,
    3,
  );
  return true;
}

// ---- seznam hráčů a stav spojení
function hraciEl(t, o = {}, ...d) {
  const e = Object.assign(document.createElement(t), o);
  e.append(...d);
  return e;
}
function hraciOtevri(on = !hraciOkno) {
  if (on && sit.stav != 'je') return;
  hraciOkno = on ? 1 : 0;
  $('hhr').setAttribute('aria-expanded', !!on);
  if (on) {
    gestaOtevri(false);
    $('sitp').replaceChildren(
      hraciEl('button', { className: 'zav', textContent: 'Zavřít', onclick: () => hraciOtevri(false) }),
      hraciEl('h2', { textContent: 'Řekni ostatním' }),
      hraciEl(
        'div',
        { id: 'sitz' },
        ...HRACI_ZPR.map((textContent, i) =>
          hraciEl('button', { textContent, hidden: !i && jsemDite(), onclick: () => (hraciRekni(i), hraciOtevri(false)) }),
        ),
      ),
      hraciEl('h2', { id: 'sitn' }),
      hraciEl('div', { id: 'sitl' }),
      hraciEl('p', { textContent: 'Hodinu, provoz a lidi z obce má každý svoje. Společní jste vy a odkopnuté popelnice.' }),
    );
    hraciRadky = '';
    hraciSeznam();
  }
  $('sitp').hidden = !on;
}
function hraciSeznam() {
  const h = hra,
    [X, Z] = h ? (h.au ? [h.x, h.z] : [h.px, h.pz]) : [cam.position.x, cam.position.z],
    L = [...sit.hraci.values()].map(q => [q.stav == 'shora' ? 1e6 : k2(X, Z, q.x, q.z), q]).sort((a, b) => a[0] - b[0]),
    V = L.slice(0, 40),
    kde = ([d, q]) => {
      if (sit.skryti.has(q.id)) return 'skrytý hráč';
      const m = d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m',
        t =
          q.stav == 'shora'
            ? 'kouká shora'
            : (HALY[HA_KODY[q.uvnitr]]
                ? 'uvnitř: ' + HALY[HA_KODY[q.uvnitr]].jmeno
                : q.uvnitr
                  ? 'na Rku'
                  : { pesky: 'pěšky', auto: 'v autě', let: 've vzduchu' }[q.stav]) +
              ', ' +
              m;
      return t + (q.pauza ? ', pauza' : '');
    };
  $('sitn').textContent = L.length ? 'V obci s tebou: ' + L.length : 'Zatím tu nikdo další není';
  // stejní hráči: jen se přepíšou vzdálenosti, řádky pod prstem neposkočí
  const klic = V.map(q => q[1].id + q[1].jmeno + sit.skryti.has(q[1].id))
    .sort()
    .join();
  if (klic === hraciRadky) {
    for (const r of V) {
      const e = [...$('sitl').children].find(e => e.id_ === r[1].id);
      if (e) e.querySelector('small').textContent = kde(r);
    }
    return;
  }
  hraciRadky = klic;
  $('sitl').replaceChildren(
    ...V.map(r => {
      const q = r[1],
        s = sit.skryti.has(q.id),
        t = hraciEl('i');
      t.style.background = q.barva;
      return hraciEl(
        'div',
        { className: 'sith', id_: q.id },
        hraciEl('span', {}, hraciEl('b', {}, t, q.jmeno), hraciEl('small', { textContent: kde(r) })),
        hraciEl('button', {
          textContent: 'Přenést',
          title: 'Přenést k hráči',
          disabled: s,
          onclick: () => {
            if (hraciPrenes(q.id)) hraciOtevri(false);
          },
        }),
        hraciEl('button', {
          textContent: s ? 'Ukázat' : 'Skrýt',
          title: 'Skrytého hráče nevidíš ani neslyšíš',
          onclick: () => {
            if (s) sit.skryti.delete(q.id);
            else sit.skryti.add(q.id);
            hraciVyber = 0;
            hraciSeznam();
          },
        }),
      );
    }),
  );
}
function hraciStav() {
  const je = sit.stav == 'je',
    n = sit.hraci.size,
    b = $('hhr'),
    t = je ? '' + (n + 1) : '…';
  document.body.classList.toggle('sit', je);
  b.hidden = !je && !(sit.stav == 'pripojuji' && hraciZnam);
  b.classList.toggle('ceka', !je);
  if (b.lastChild?.data !== t) b.replaceChildren(document.createElement('i'), hraciEl('span', { textContent: 'Hráči ' }), t);
  txt(
    'pzh',
    sit.stav == 'ne' && !wsKonec && sitBezJmena()
      ? 'Společná hra: nejdřív si nastav přezdívku a postavu.'
      : {
          je: 'Společná hra: ' + (n ? 'hráčů s tebou v obci ' + n : 'zatím tu nikdo další není') + '.',
          pripojuji: wsKonec ? 'Společná hra: ' + wsKonec + '.' : 'Společná hra: připojuji.',
          chyba: 'Společná hra se odpojila. Pomůže obnovit stránku.',
          ne: wsKonec || (wsZde() ? 'Společná hra: zadej kód party.' : 'Společná hra tu není zapnutá.'),
        }[sit.stav],
  );
  wsPanel();
  if (!je) return hraciOtevri(false);
  if (hraciOkno) hraciSeznam();
  // kdo přišel po mně, toho hra jednou ohlásí
  const ted = sitTed();
  hraciZnam ??= { od: ted, posl: 0, S: new Set() };
  for (const h of sit.hraci.values()) {
    if (hraciZnam.S.has(h.id)) continue;
    hraciZnam.S.add(h.id);
    if (ted - hraciZnam.od < 4000 || ted - hraciZnam.posl < 5000 || !hra || hra.mise || hra.zt > 0) continue;
    hraciZnam.posl = ted;
    zprava(h.jmeno + ' je v obci', 3);
  }
}
function hraciInit() {
  sitNa('zprava', hraciZprava);
  sitStavNa(hraciStav);
  $('hhr').onclick = e => {
    hraciOtevri();
    if (e.detail) $('hhr').blur();
  };
  // M otevře seznam, číslice v něm pošle zprávu
  addEventListener(
    'keydown',
    e => {
      if (!hra || hra.pauza || !$('pan').hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
      if (e.code == 'KeyM') return hraciOtevri();
      if (!hraciOkno) return;
      const c = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
      if (c) hraciRekni((+c + 9) % 10);
      else if (e.code != 'Escape') return;
      hraciOtevri(false);
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    true,
  );
}
