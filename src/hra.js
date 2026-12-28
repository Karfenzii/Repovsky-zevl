// ---------- hra: chůze, jízda a úkoly ----------
let hra = null,
  moje,
  pan,
  maj,
  vlakZ = false,
  graf,
  cestM,
  kmeny,
  stoji = [],
  kour = [],
  zvuk = null,
  cUl;
const UKOLY = [
  ['Rozvoz balíků', 'Pět zásilek po obci, než vyprší čas. V kruhu vždy zastav.'],
  ['Na fotbal', 'Vyzvedni tři lidi na návsi a odvez je na hřiště. Každý náraz stojí spropitné.'],
  ['Za přejezd', 'Buď za kolejemi dřív, než se rozsvítí výstraha.'],
  ['Okruh Řepovem', 'Šest bran na čas. Nejlepší čas se pamatuje.'],
  ['Drift u Preymesseru', 'Minuta smyků na prázdném parkovišti. Náraz bere kombo.'],
];
// čísla: uloz(klíč) čte, uloz(klíč, hodnota) zapíše
const uloz = (k, v) => (v === undefined ? +sklad.syrove(k) || 0 : sklad.syrove(k, v));
const kc = n => n.toLocaleString('cs') + ' Kč',
  // počet se správným tvarem slova: 1 bod, 2 body, 5 bodů
  pocet = (n, a, b, c) => n.toLocaleString('cs') + ' ' + (n == 1 ? a : n > 1 && n < 5 ? b : c),
  mmss = s => {
    s = Math.max(0, s);
    return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  };
const vpred = r => [Math.cos(r), -Math.sin(r)],
  uhel = a => Math.atan2(Math.sin(a), Math.cos(a));

const naLavce = (x, z) => naMostu(x, z) && x - moX(z) < -3.9;
// silniční síť pro navigaci, návrat na silnici a povrch
function hraPriprav() {
  const N = [],
    E = [],
    L = [];
  const c = document.createElement('canvas');
  c.width = D.W;
  c.height = D.H;
  const x = c.getContext('2d');
  x.lineWidth = 6.5;
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#fff';
  cUl = new Path2D();
  for (const l of D.ulice) {
    const a = [];
    for (let i = 0; i < l.length; i += 2) {
      const n = N.length;
      N.push([l[i], l[i + 1]]);
      E.push([]);
      // lávka je jen pro pěší, navigace vede po mostě
      if (!naLavce(l[i], l[i + 1])) {
        if (a[a.length - 1] === n - 1) spoj(n, n - 1);
        a.push(n);
      }
      const p = [l[i] + D.W / 2, l[i + 1] + D.H / 2];
      i ? cUl.lineTo(...p) : cUl.moveTo(...p);
    }
    L.push(a);
  }
  function spoj(a, b) {
    const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]);
    E[a].push([b, d]);
    E[b].push([a, d]);
  }
  L.forEach((a, k) => {
    for (const n of [a[0], a[a.length - 1]]) {
      let m = 9,
        q = -1;
      L.forEach((b, j) => {
        if (j != k)
          for (const e of b) {
            const d = Math.hypot(N[n][0] - N[e][0], N[n][1] - N[e][1]);
            if (d < m) {
              m = d;
              q = e;
            }
          }
      });
      if (q >= 0) spoj(n, q);
    }
  });
  // ulice, které běží vedle sebe nebo se překrývají, se propojí všude, kde se dá přejet; jinak navigace posílá zpátky
  const mriz = {};
  L.forEach((a, k) => a.forEach(n => (mriz[Math.floor(N[n][0] / 5) + ',' + Math.floor(N[n][1] / 5)] ??= []).push([n, k])));
  L.forEach((a, k) => {
    for (const n of a) {
      const [i, j] = [Math.floor(N[n][0] / 5), Math.floor(N[n][1] / 5)],
        nej = {};
      for (let u = -1; u < 2; u++)
        for (let v = -1; v < 2; v++)
          for (const [m, l] of mriz[i + u + ',' + (j + v)] || []) {
            const d = Math.hypot(N[n][0] - N[m][0], N[n][1] - N[m][1]);
            if (l > k && d < 5 && !(nej[l]?.[1] <= d) && volno((N[n][0] + N[m][0]) / 2, (N[n][1] + N[m][1]) / 2)) nej[l] = [m, d];
          }
      for (const l in nej) if (!E[n].some(e => e[0] === nej[l][0])) spoj(n, nej[l][0]);
    }
  });
  x.stroke(cUl);
  cestM = x.getImageData(0, 0, D.W, D.H).data;
  // jen propojená část od návsi
  graf = { N, E, ok: null };
  const d = (graf.ok = delky(uzel(118, 20)).d);
  graf.ok = d.map(v => v < 1e8);
  kmeny = {};
  const dej = (x, z, r, n) => {
    if (n ? 0 : naCeste(x, z)) return;
    (kmeny[Math.floor(x / 4) + ',' + Math.floor(z / 4)] ??= []).push([x, z, r, n]);
  };
  for (const [a, b, h] of D.stromy) if (h > 4) dej(a, b, Math.min(0.55, h * 0.02 + 0.12), 0);
  // sloupy a popelnice stojí těsně vedle vozovky, na ulici mimo ni hlídá mobiliar.js
  const pevne = (x, z, r) => (kmeny[Math.floor(x / 4) + ',' + Math.floor(z / 4)] ??= []).push([x, z, r, 0]);
  popel.L.forEach(popPrekazka);
  for (const [a, b] of [...stozary, ...sloupky]) pevne(a, b, 0.1);
  for (const [t, a, , b] of D.prvky) if (!naCeste(a, b)) dej(a, b, 0.4, 1);
  trasyPesi();
}
const ix = (x, z) =>
  (Math.min(D.H - 1, Math.max(0, Math.floor(z + D.H / 2))) * D.W + Math.min(D.W - 1, Math.max(0, Math.floor(x + D.W / 2)))) * 4;
const naCeste = (x, z) => (x > D.W / 2 ? vySilnice(x, z) : cestM[ix(x, z) + 3] > 99);
// mimo silnici zpomalí všechno kromě světlých zpevněných ploch a nových stezek
const naTrave = (x, z) => {
  if (x > D.W / 2) return !vyTvrde(x, z);
  if (naCeste(x, z) || naDrift(x, z) || (navrh && plM[ix(x, z) + 3] > 99)) return false;
  const q = ix(x, z),
    A = oBarva[q],
    B = oBarva[q + 1],
    C = oBarva[q + 2];
  return !(A + B + C > 330 && Math.max(A, B, C) - Math.min(A, B, C) < 26);
};
let ceka = [],
  balik,
  svet;
function uzel(x, z) {
  let m = 1e12,
    n = 0;
  graf.N.forEach((p, i) => {
    if (graf.ok && !graf.ok[i]) return;
    const d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
    if (d < m) {
      m = d;
      n = i;
    }
  });
  return n;
}
function delky(k) {
  const n = graf.N.length,
    d = Array(n).fill(1e9),
    p = Array(n).fill(-1),
    F = [[0, k]];
  d[k] = 0;
  while (F.length) {
    let b = 0;
    for (let i = 1; i < F.length; i++) if (F[i][0] < F[b][0]) b = i;
    const [c, u] = F.splice(b, 1)[0];
    if (c > d[u]) continue;
    for (const [v, w] of graf.E[u])
      if (c + w < d[v]) {
        d[v] = c + w;
        p[v] = u;
        F.push([c + w, v]);
      }
  }
  return { d, p };
}
// mřížka 4 m; řetězcové klíče se skládají jen jednou pro každé políčko
const kmenK = new Map();
const kmen = (x, z, r) => {
  const a = Math.floor(x / 4),
    b = Math.floor(z / 4);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const n = (a + i + 4096) * 8192 + b + j + 4096;
      let k = kmenK.get(n);
      if (k === undefined) kmenK.set(n, (k = a + i + ',' + (b + j)));
      const L = kmeny[k];
      if (L) for (const k of L) if ((!k[3] || navrh) && (k[0] - x) ** 2 + (k[1] - z) ** 2 < (k[2] + r) ** 2) return true;
    }
  return false;
};

// ---- start a konec
function hraStart() {
  if (hra) return;
  if (!graf) hraPriprav();
  if (pes) chodit(false);
  txt('hst', navrh ? 'Návrh' : 'Dnes');
  let_ = null;
  orb.enabled = false;
  document.body.classList.add('hra');
  const byl = provoz;
  if (!provoz) $('prov').click();
  if (!moje) {
    moje = vuz('#c30f71', 'hatch');
    moje.userData = { l: 4.5, moje: 1 };
    scene.add(moje);
    garNasad();
    garCedule();
    svet = new THREE.SpotLight(0xfff0cf, 0, 60, 0.5, 0.6, 1);
    svet.visible = false;
    scene.add(svet, svet.target);
    ceka = [
      postava(5, '#2f5f96', '#33424a', '#3b2a1f', '#dba98a'),
      postava(1, '#c79a3a', '#2b3a55', '#8a5a33', '#e6bc9f'),
      postava(2, '#a8483a', '#5b5148', '#1d1815', '#c98f6e'),
    ];
    for (const q of ceka) {
      q.visible = false;
      scene.add(q);
    }
    balik = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.6, 0.6),
      new THREE.MeshStandardMaterial({
        color: barva('#b98a55'),
        roughness: 0.9,
      }),
    );
    balik.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.62, 0.1), new THREE.MeshStandardMaterial({ color: barva('#e6d6b0') })),
    );
    balik.castShadow = true;
    balik.visible = false;
    scene.add(balik);
    pan = avatarPostava(avatarMuj());
    pan.s = -1;
    scene.add(pan);
    const t = platno(4, 64, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,.75)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
    maj = new THREE.Group();
    maj.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(5, 5, 26, 40, 1, true).translate(0, 13, 0),
        new THREE.MeshBasicMaterial({
          map: t,
          color: barva('#ff2f9a'),
          transparent: true,
          side: 2,
          depthWrite: false,
          fog: false,
        }),
      ),
    );
    scene.add(maj);
    const k = platno(64, 64, x => {
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.8)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    });
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: k,
          transparent: true,
          depthWrite: false,
          opacity: 0,
        }),
      );
      s.visible = false;
      s.t = 9;
      scene.add(s);
      kour.push(s);
    }
  }
  if (!zab) zabavaInit();
  zab.visible = smyk.visible = true;
  moje.visible = pan.visible = true;
  stoji = [moje, ...parkuje];
  hra = {
    au: null,
    x: 0,
    z: 0,
    r: 0,
    vx: 0,
    vz: 0,
    st: 0,
    px: 0,
    pz: 0,
    pr: 0,
    cr: 0,
    cp: 0.0,
    co: 0,
    ct: 9,
    cd: 6,
    pen: uloz('kc'),
    mise: null,
    cil: null,
    zpr: '',
    zt: 0,
    rad: 0,
    mapa: 0,
    faze: 0,
    ot: 0,
    byl,
    dech: 0,
    prom: uloz('prom'),
    kouri: 0,
    zmr: 0,
    zmD: 0,
    sil: 0,
    tma: 0,
    inv: { v: uloz('vod'), c: uloz('cig') },
    akt: null,
  };
  if (jsemDite()) hra.prom = 0;
  const n = uzel(118, 14);
  naSilnici(moje, n);
  const [c, s] = vpred(moje.rotation.y);
  let x = moje.position.x,
    z = moje.position.z;
  for (const k of [2.4, -2.4])
    if (volno(x - s * -k, z - c * k)) {
      x -= s * -k;
      z -= c * k;
      break;
    }
  hra.px = x;
  hra.pz = z;
  hra.pr = hra.cr = moje.rotation.y;
  hra.jinit = 1;
  mistoObnov();
  x = hra.px;
  z = hra.pz;
  kvMat();
  zvukStart();
  zpetHlidej();
  panel(true);
  hraHud(1, x, z);
}
// na náves i s vlastním autem, hráč stojí vedle něj
function naNaves() {
  const h = hra;
  konecAkt();
  letKonec();
  rdVen();
  h.kam = h.cil = h.nav = h.posl = null;
  h.doj = 0;
  panel(false);
  if (h.au) vystup(true);
  naSilnici(moje, uzel(118, 14));
  opravAuto(moje);
  const b = kraj(118, 14);
  Object.assign(h, { px: b[0], pz: b[1], pr: b[2], cr: b[2], v: 0, tma: 0.7 });
  zprava('Zpátky na návsi, auto stojí vedle', 3);
}
function hraKonec() {
  if (!hra) return;
  mistoUloz();
  rdVen();
  $('pauza').hidden = true;
  letKonec();
  konecAkt();
  zakUklid();
  hra.nab = null;
  ulozInv();
  zab.visible = smyk.visible = false;
  if (vrat) vrat.visible = false;
  if (bubL) bubL.visible = false;
  mluvi = null;
  rad = -1;
  txt('hrad', 'Rádio vypnuto');
  if (sipky) sipky.visible = false;
  kruhy.forEach(q => (q.visible = false));
  recTicho();
  cam.up.set(0, 1, 0);
  $('tma').style.opacity = 0;
  if (!hra.byl && provoz) $('prov').click();
  if (hra.au) vystup(true);
  for (const q of [...stoji]) if (q.userData.t) vratit(q);
  for (const q of parkuje) {
    const [x, z, r] = q.userData.dom;
    q.rotation.set(0, r, 0);
    q.position.set(x, vyska(x, z) + 0.04, z);
  }
  moje.visible = pan.visible = maj.visible = false;
  kour.forEach(s => (s.visible = false));
  for (const q of ceka) q.visible = false;
  balik.visible = false;
  svetlomet(null);
  hra = null;
  stoji = [];
  document.body.classList.remove('hra');
  document.body.classList.add('byl');
  for (const k in kl) delete kl[k];
  cam.fov = 50;
  velikost();
  orb.enabled = true;
  trX = 1e9;
  zvukPauza();
  pohled(misto, true);
}
// z pohledu shora rovnou zpátky, bez nabídky
function zpetDoHry() {
  $('ov').classList.remove('on');
  hraStart();
  panel(false);
}
function akce() {
  if (!hra) return;
  if (hra.pod) return objSkok();
  if (dum) return rdBod()?.[4]();
  if (hra.let) return letat();
  if (hra.akt) return konecAkt();
  if (hra.au) return vystup();
  const q = nejblizsi(),
    b = bodBlizko();
  if (b && !(q && hra.prom <= 0.05)) return b[4]();
  if (q) {
    if (hra.prom > 0.05) return zprava(rod('Pil', 'Pila') + ' jsi. Auto nech stát, vyspi se na Rku.', 4);
    nastup(q);
  } else zprava(mysl() ? 'Poblíž není auto. R přivolá tvoje.' : 'Poblíž není auto. Klepni sem a přijede.');
}
const zprava = (t, s = 3) => {
  if (hra) {
    hra.zpr = t;
    hra.zt = s;
  }
};

// ---- krok hry
// klávesy dávají 0 nebo 1, koule plynule; v autě drží plyn i při čistém zatáčení
const kx_ = () => Math.sign(kou.x) * Math.min(1, Math.abs(kou.x) * 1.35) ** 1.4,
  plyn = () =>
    kl.ArrowUp ||
    kl.KeyW ||
    Math.max(
      hra?.au ? pad.g : pad.y,
      hra?.au ? (kou.y > -0.2 ? Math.max(Math.min(1, kou.y * 1.35), Math.abs(kou.x) * 0.4) : 0) : Math.max(0, kou.y),
    ),
  brzda = () =>
    kl.ArrowDown ||
    kl.KeyS ||
    Math.max(hra?.au ? pad.b : -pad.y, hra?.au ? (kou.y < -0.2 ? Math.min(1, (-kou.y - 0.2) * 1.8) : 0) : Math.max(0, -kou.y)),
  vlevo = () => (kl.ArrowLeft || kl.KeyA || 0) - (kl.ArrowRight || kl.KeyD || 0) - (hra?.au ? kx_() : kou.x) - pad.x;
const uvnitr1 = (x, z, L) => {
  for (const q of L) {
    const dx = x - q.position.x,
      dz = z - q.position.z;
    if (dx > 8 || dx < -8 || dz > 8 || dz < -8) continue;
    const c = Math.cos(q.rotation.y),
      n = -Math.sin(q.rotation.y);
    if (Math.abs(dx * c + dz * n) < q.userData.l / 2 + 0.3 && Math.abs(dx * n - dz * c) < 1.2) return true;
  }
  return false;
};
const uvnitr = (x, z) => uvnitr1(x, z, stoji) || uvnitr1(x, z, auta) || posunUvnitr(x, z);
// Pevný krok: fyzika a pravidla běží vždy po KROK sekundách, i víckrát za snímek. Žádná kamera, HUD ani DOM navíc.
function hraFyz(dt) {
  const h = hra;
  h.ct += dt;
  h.nt = (h.nt || 0) - dt;
  gestaKrok(dt);
  lamKrok(dt);
  popKrok(dt); // i z hospody a z letu, ať se nezastaví ve vzduchu
  if (dum) return (rdKrok(dt), podejKrok(dt));
  if (h.let) return letKrok(dt);
  if (h.au) autoKrok(dt);
  else if (!h.akt?.vl) pesKrok(dt);
  zabavaKrok(dt, h.au ? h.x : h.px, h.au ? h.z : h.pz);
  if (!hra) return;
  vratKrok(dt, h.au ? h.x : h.px, h.au ? h.z : h.pz);
  arealKrok(dt, h.au ? h.x : h.px, h.au ? h.z : h.pz);
  zmrzKrok(dt, h.au ? h.x : h.px, h.au ? h.z : h.pz);
  podejKrok(dt);
  const X = h.au ? h.x : h.px,
    Z = h.au ? h.z : h.pz;
  posunHrac();
  // vlak má přednost
  for (const w of vlak)
    if (w.visible) {
      const [c, n] = vpred(w.rotation.y),
        dx = X - w.position.x,
        dz = Z - w.position.z,
        l = h.au ? h.au.userData.l / 2 : 0.3;
      if (Math.abs(dx * c + dz * n) < 12 + l * 0.5 && Math.abs(dx * n - dz * c) < 1.6 + l) {
        zv('bum', 20);
        h.tres = 0.6;
        const s = PREJ + (Z < bod(cesty.s3, PREJ).z ? -30 : 30),
          b = bod(cesty.s3, s);
        if (h.au) naSilnici(h.au, uzel(b.x, b.z));
        else {
          h.px = b.x + 3;
          h.pz = b.z;
        }
        if (h.mise) konecUkolu(false, 'Vlak nezastaví. Na výstraze se čeká.');
        else zprava('Vlak nezastaví. Na výstraze se čeká.', 5);
        break;
      }
    }
  ukolKrok(dt, X, Z);
  // radar na návsi
  h.rad -= dt;
  if (h.au && h.rad < 0 && Math.abs(h.v) * 3.6 > 58 && naCeste(X, Z) && Math.hypot(X - 118, Z - 15) < 35) {
    h.rad = 25;
    h.blesk = 1;
    const p = -penize(-200, 'Pokuta z radaru na návsi');
    zprava('Radar na návsi: ' + Math.round(Math.abs(h.v) * 3.6) + ' km/h, ' + (p ? 'pokuta ' + kc(p) : 'na pokutu nemáš'), 4);
  }
}
// Jednou za snímek se skutečným dt: kamera, ukazatele, zvuk. Poloha hráče je tu interpolovaná, jen ke čtení.
function hraObraz(dt) {
  const h = hra,
    X = h.au ? h.x : h.px,
    Z = h.au ? h.z : h.pz;
  if (dt <= 0) ukolKrok(0, X, Z);
  if (h.let) letObraz(dt, X, Z);
  else {
    kouKrok(dt);
    for (let i = stoji.length; i--;) {
      const q = stoji[i];
      if (q.userData.t && Math.hypot(q.position.x - X, q.position.z - Z) > 90 && !vidno(q.position.x, 0, q.position.z)) vratit(q);
    }
    zabPred();
    kameraKrok(dt, X, Z);
    zabKrok(dt);
  }
  smerKrok(dt, X, Z);
  if (h.let) sipky.visible = false;
  mluvKrok(dt);
  radioKrok();
  svetlomet(h.au);
  zvukKrok();
  hlasKrok(dt);
  hraHud(dt, X, Z);
}
function kouKrok(dt) {
  for (const s of kour)
    if (s.t <= 1) {
      s.t += dt * 1.1;
      s.visible = s.t < 1;
      s.scale.setScalar(1 + s.t * 3.2);
      s.position.y += dt * 0.8;
      s.material.opacity = 0.4 * (1 - s.t);
    }
}
let hTxt = {};
const txt = (i, t) => {
  if (hTxt[i] !== t) {
    hTxt[i] = t;
    $(i).textContent = t;
  }
};
const mysl = () => !document.body.classList.contains('dotyk');
let uC = [1e9, 1e9, 0];
const uzelR = (x, z) => {
  if (Math.hypot(x - uC[0], z - uC[1]) > 4) uC = [x, z, uzel(x, z)];
  return uC[2];
};
function hraOvladani() {
  if (matchMedia('(pointer:coarse)').matches || (mobil && navigator.maxTouchPoints > 0)) document.body.classList.add('dotyk');
  addEventListener('touchstart', () => document.body.classList.add('dotyk'), {
    passive: true,
    once: true,
  });
  $('hbtn').onclick = () => {
    $('ov').classList.remove('on');
    hraStart();
  };
  $('zhry').onclick = zpetDoHry;
  $('hkon').onclick = hraKonec;
  $('hmen').onclick = () => {
    if (!$('pan').hidden) panel(false);
    pauzaDej(true);
  };
  $('hlet').onclick = () => letat();
  $('pol').onclick = () => {
    $('ov').classList.remove('on');
    prochazka();
    hra.cr = hra.pr = Math.PI / 2;
    letat(45);
  };
  $('hrad').onclick = () => radio();
  $('walk').onclick = () => {
    $('ov').classList.remove('on');
    prochazka();
  };
  $('hzpr').onclick = () => {
    const t = $('hzpr').textContent;
    if (hra?.au && garProc()) garaz();
    else if (hra && !hra.au && /Klepni sem/.test(t)) navrat();
    else if (hra && t && t == vyzva) akce();
  };
  $('hkc').onclick = () => hra && !hra.akt && !hra.pauza && vypis();
  $('hkc').onkeydown = e => {
    if (e.code == 'Enter' || e.code == 'Space') (e.preventDefault(), e.stopPropagation(), $('hkc').click());
  };
  $('ubtn').onclick = () => {
    hra.nab = null;
    panel($('pan').hidden);
  };
  $('pu').onclick = e => {
    const n = e.target.closest('[data-n]');
    if (n) return hra.nab?.(n.dataset.n);
    const m = e.target.closest('[data-m]');
    if (m) return kamDal(+m.dataset.m);
    if (e.target.closest('[data-z]')) {
      const f = hra.znovu;
      panel(false);
      return f?.();
    }
    const k = e.target.closest('[data-k]');
    if (k) {
      panel(false);
      return k.dataset.k == 'v' ? vypij() : zapal();
    }
    const b = e.target.closest('[data-u]');
    if (!b) return;
    const u = b.dataset.u;
    if (u == 'v') {
      konecAkt();
      hra.mise = hra.cil = hra.nav = hra.kam = null;
      panel(false);
    } else if (u == 'x') {
      hra.mise = hra.cil = hra.nav = null;
      hra.zt = 0;
      hra.kam = null;
      panel(false);
    } else if (u == 'n') naNaves();
    else ukol(+u);
  };
  $('hst').onclick = () => {
    if (!NAVRH) return;
    stav(!navrh);
    zprava(navrh ? 'Obec po úpravách' : 'Obec dnes');
  };
  gestaInit();
  haInit();
  $('hzv').onclick = () => zvukDal();
  document.querySelectorAll('#hud button').forEach(b =>
    b.addEventListener('click', e => {
      if (e.detail) b.blur();
    }),
  );
  addEventListener('keydown', e => {
    if (e.code == 'Escape' && pes && !hra) return chodit(false);
    if (!hra || e.repeat || e.ctrlKey || e.metaKey) return;
    const k = e.code;
    if (k == 'Escape') return ((hra.nab = null), $('pan').hidden ? pauzaDej(true) : panel(false));
    if (!$('pan').hidden) {
      if ($('pan').classList.contains('ceka')) return;
      const n = +(/^(?:Digit|Numpad)(\d)$/.exec(k)?.[1] ?? e.key); // česká klávesnice má na číslech písmena
      if (n >= 1 && n <= 9)
        hra.nab
          ? hra.nab(n - 1)
          : document.querySelectorAll('#pu [data-u]:not([data-u=v]):not([data-u=x]):not(:disabled)')[n - 1]?.click();
      return;
    }
    const cis = /^(?:Digit|Numpad)([1-7])$/.exec(k);
    if (cis) return gesto(cis[1] - 1);
    if (k == 'KeyG') return gestaOtevri();
    if (k == 'KeyL') return letat();
    if (hra.let && /Key[VCRF]/.test(k)) return;
    if (k == 'KeyV') vypij();
    if (k == 'KeyC') zapal();
    if (k == 'KeyE' || k == 'KeyF') akce();
    if (k == 'KeyR') navrat();
    if (k == 'KeyB' && (hra.au || naRku())) radio();
    if (k == 'KeyH') zv('tut');
    if (k == 'KeyN') $('hst').click();
  });
  document.addEventListener('visibilitychange', zvukPauza);
}
