// ---------- garáž: laky, kola a silnější motor na tvoje auto za vydělané peníze ----------
// Vchod je kruh před širokými vraty v řadě garáží u hřiště (dům 316). Co máš koupené, zůstává a střídá se zdarma.
// Ostatním hráčům jde pole la = [lak, kola], jen když sedíš ve svém autě a není celé původní.
const GAR_T = 'upravit auto v garáži',
  GAR_R = 3.1, // kruh pro auto; pěšky až uprostřed, ať se neotvírá tomu, kdo jde kolem
  // [název, cena, popis, barva laku | barva a počet paprsků kol | parametry motoru]
  GAR = {
    b: [
      ['Původní', 0, 'Růžová, s ní auto přijelo.', '#c30f71'],
      ['Červená', 250, 'Klasika.', '#c4161c'],
      ['Modrá', 250, 'Jako obloha nad Chlumem.', '#1f5fbf'],
      ['Zelená', 250, 'V lese tě nenajdou.', '#1e6b3c'],
      ['Bílá', 250, 'Každý flek je vidět.', '#e9ebe6'],
      ['Černá', 350, 'Na návsi vážná věc.', '#17191c'],
      ['Oranžová', 350, 'Nepřehlédneš se.', '#f07a12'],
      ['Tyrkysová', 350, 'Jako vrata od garáže.', '#12a5a0'],
      ['Zlatá', 700, 'Pro srdcaře.', '#c79a2e'],
    ],
    k: [
      ['Původní', 0, 'Obyčejná, ale kulatá.', '#a9aeb0', 0],
      ['Stříbrná', 300, 'Pět širokých paprsků.', '#d5dadd', 5],
      ['Černá', 450, 'Deset tenkých paprsků.', '#24272b', 10],
      ['Bílá', 450, 'Šest paprsků, závodní.', '#f4f4f0', 6],
      ['Zlatá', 800, 'Osm paprsků, svítí na dálku.', '#d9a520', 8],
    ],
    m: [
      ['Sériový', 0, 'Nejvýš asi 105 km/h.', null],
      ['Posílený', 900, 'Líp táhne, nejvýš asi 120 km/h.', { a: 6.2, P: 105, mx: 35 }],
      ['Závodní', 2200, 'Pořádně táhne, nejvýš asi 135 km/h.', { a: 7, P: 140, mx: 39 }],
    ],
  },
  GAR_N = { b: 'Lak', k: 'Kola', m: 'Motor' },
  GAR_M = GAR.m.map(q => ({ ...AUTO_, ...q[3] })),
  // uložený stav: co je na autě a co už je koupené; původní díly má každý
  garCti = o => {
    const S = {};
    for (const d in GAR) {
      const je = i => Number.isInteger(i) && i >= 0 && i < GAR[d].length,
        M = new Set([0, ...(Array.isArray(o?.[d]?.[1]) ? o[d][1].filter(je) : [])]);
      S[d] = [M.has(o?.[d]?.[0]) ? o[d][0] : 0, [...M]];
    }
    return S;
  },
  garS = garCti(sklad.cti('garaz'));
let gar = null, // otevřená garáž: { d oddíl, z zkoušený díl, t zpráva, s směr auta }
  garMisto_ = null;
const garMotor = () => GAR_M[garS.m[0]];
// místo před vraty: x, z středu, d podél řady na východ, o od vrat k ulici
const garMisto = () =>
  (garMisto_ ??= (() => {
    const p = D.domy[316][4],
      [ax, az, bx, bz] = [p[6], p[7], p[4], p[5]],
      l = k2(ax, az, bx, bz),
      d = [(bx - ax) / l, (bz - az) / l],
      o = [-d[1], d[0]],
      m = [(ax + bx) / 2, (az + bz) / 2];
    return { x: m[0] + o[0] * 3.9, z: m[1] + o[1] * 3.9, m, d, o };
  })());
// jede sem hráč podle mapky; stojí tu ve svém autě
const garJede = () => !!hra && hra.au === moje && hra.kam?.[0] === MISTA2[14][2],
  garProc = () => !!hra && hra.au === moje && !hra.mise && !hra.akt && Math.abs(hra.v) < 1 && garZde(hra.x, hra.z);
const garZde = (x, z) => k2(x, z, garMisto().x, garMisto().z) < GAR_R;

// ---- vzhled auta: lak je barva materiálu, kola kreslí shader ve vozidla.js
function garVzhled(q, b, k, lak) {
  const m = ozivit(q).material,
    [, , , c, n] = GAR.k[k];
  m.color.copy(barva(lak || GAR.b[b][3]));
  m.kb.value.copy(barva(c));
  m.kn.value = n;
  if (!!m.defines?.KOLA_ === !!n) return;
  m.defines = { ...m.defines };
  if (n) m.defines.KOLA_ = 1;
  else delete m.defines.KOLA_;
  m.needsUpdate = true;
}
function garNasad() {
  const je = d => (gar?.d == d ? gar.z : garS[d][0]);
  if (moje) garVzhled(moje, je('b'), je('k'));
}
// po síti
const garVen = q => (q && q === moje && (garS.b[0] || garS.k[0]) ? [garS.b[0], garS.k[0]] : null),
  garOver = p => (sitDalsi(p) && GAR.b[p[0]] && GAR.k[p[1]] ? p : null);

// ---- nabídka
function garaz() {
  const h = hra,
    { x, z, d } = garMisto();
  // auto se srovná podél vrat, kdo přišel pěšky, tomu ho přistaví
  const c = vpred(moje.rotation.y),
    s = h.au === moje && c[0] * d[0] + c[1] * d[1] < 0 ? -1 : 1,
    r = Math.atan2(-d[1] * s, d[0] * s);
  moje.position.set(x, vyska(x, z) + 0.05, z);
  moje.rotation.set(0, r, 0);
  Object.assign(moje.userData, { vx: 0, vz: 0, w: 0 });
  opravAuto(moje);
  if (h.au === moje) {
    Object.assign(h, { x, z, r, cr: r, vx: 0, vz: 0, w: 0, v: 0, st: 0, avys: null, uv: 0, tk: undefined, tp: undefined });
    karoserie(0);
  } else if (uvnitr(h.px, h.pz)) {
    const m = [3.2, -3.2].map(k => [x + d[0] * k, z + d[1] * k]).find(q => volno(...q) && !uvnitr(...q));
    if (m) [h.px, h.pz] = m;
  }
  h.kam = h.cil = h.nav = null;
  panel(true, 'Garáž');
  gar = { d: 'b', z: garS.b[0], t: '', s };
  $('pan').classList.add('gar');
  h.nab = garKlik;
  garKresli();
}
// volá panel() při každém zavření nebo přepnutí okna: zkoušený díl zmizí
function garKonec() {
  if (!gar) return;
  gar = null;
  $('pan').classList.remove('gar');
  garNasad();
}
function garKresli() {
  const { d, z, t } = gar,
    [ted, mam] = garS[d],
    q = GAR[d][z],
    chybi = q[1] - hra.pen;
  $('pu').innerHTML =
    `<p class="nt">V peněžence ${kc(hra.pen)}</p><div class="gd">` +
    Object.keys(GAR)
      .map(k => `<button data-n="${k}" aria-pressed="${k == d}">${GAR_N[k]}</button>`)
      .join('') +
    '</div><div class="gv">' +
    GAR[d]
      .map(
        ([n, c, , b], i) =>
          `<button data-n="${i}" aria-pressed="${i == z}">${d == 'm' ? '' : `<i style="background:${b}"></i>`}<b>${n}</b><span>${i == ted ? 'na autě' : mam.includes(i) ? 'máš' : kc(c)}</span></button>`,
      )
      .join('') +
    `</div><p class="nt" role="status">${t || q[2]}</p>` +
    (mam.includes(z)
      ? ''
      : `<button data-n="koupit" class="zn${chybi > 0 ? ' ne' : ''}"><b>${chybi > 0 ? 'Chybí ti ' + kc(chybi) : 'Koupit za ' + kc(q[1])}</b></button>`) +
    '<button data-n="x"><b>Hotovo, vyjet ven</b></button>';
  garNasad();
  klidT = 1;
}
function garKlik(b) {
  if (b == 'x') return panel(false);
  gar.t = '';
  if (GAR[b]) {
    gar.d = b;
    gar.z = garS[b][0];
  } else if (b == 'koupit') garKup();
  else if (GAR[gar.d][+b]) {
    gar.z = +b;
    if (garS[gar.d][1].includes(gar.z)) garDej();
  }
  garKresli();
}
function garDej() {
  garS[gar.d][0] = gar.z;
  sklad.pis('garaz', garS);
}
function garKup() {
  const { d, z } = gar,
    [n, c] = GAR[d][z];
  if (garS[d][1].includes(z)) return;
  if (hra.pen < c) {
    gar.t = 'Na to zatím nemáš. Vydělej si úkolem, basketem nebo fotbálkem.';
    return;
  }
  const co = GAR_N[d] + ': ' + n;
  penize(-c, co);
  pocUdal('k', co);
  garS[d][1].push(z);
  garDej();
  gar.t = d == 'm' ? 'Namontováno. Na trávě a v zatáčkách opatrně.' : 'Hotovo, sluší mu to.';
  zv('cil');
}

// ---- kamera: jen na dobu vykreslení, kamera hráče o ní neví; auto stojí v ploše, kterou nezakrývá panel
const GAR_K = { p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 0, on: 0, pan: false };
function garKam() {
  if (!gar) return;
  const { x, z, d, o } = garMisto(),
    kola = gar.d == 'k',
    [dal, u, vys] = kola ? [5, 1.15, 0.9] : [7, 0.72, 1.7],
    a = Math.cos(u) * dal * gar.s,
    b = Math.sin(u) * dal,
    y = vyska(x, z),
    W = innerWidth,
    H = innerHeight,
    P = $('pan').getBoundingClientRect(),
    vedle = P.left > W * 0.3,
    w = vedle ? P.left : W,
    v = vedle ? H : Math.max(80, P.top);
  // kdo přišel pěšky, nestojí v záběru
  Object.assign(GAR_K, { f: cam.fov, on: 1, pan: pan.visible });
  pan.visible = false;
  GAR_K.p.copy(cam.position);
  GAR_K.q.copy(cam.quaternion);
  cam.position.set(x + d[0] * a + o[0] * b, y + vys, z + d[1] * a + o[1] * b);
  cam.lookAt(x, y + 0.65, z);
  cam.fov = clamp((Math.atan(Math.max((2.5 * H) / w, (1.25 * H) / v) / dal) * 360) / Math.PI, 20, 100);
  cam.setViewOffset(W, H, (W - w) / 2, (H - v) / 2, W, H);
  cam.updateMatrixWorld();
}
function garKamZpet() {
  if (!GAR_K.on) return;
  GAR_K.on = 0;
  pan.visible = GAR_K.pan;
  cam.position.copy(GAR_K.p);
  cam.quaternion.copy(GAR_K.q);
  cam.fov = GAR_K.f;
  cam.clearViewOffset();
  cam.updateMatrixWorld();
}
// cedule nad vraty
function garCedule() {
  const { m, d, o } = garMisto(),
    t = platno(512, 96, (g, w, h) => {
      g.fillStyle = '#c30f71';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#fff';
      g.lineWidth = 5;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#fff';
      g.font = '800 62px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('GARÁŽ', w / 2, h / 2 + 4);
    }),
    q = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.6),
      new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.6,
        emissive: 0xffffff,
        emissiveMap: t,
        emissiveIntensity: 0.25,
        side: 2,
      }),
    );
  q.position.set(m[0] + o[0] * 0.12, vyska(m[0] + o[0], m[1] + o[1]) + 2.9, m[1] + o[1] * 0.12);
  q.rotation.y = Math.atan2(o[0], o[1]);
  scene.add(q);
}
