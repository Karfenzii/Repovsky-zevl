// ---------- volný čas: krám, hospoda, prolézačky, basket, fotbálek, drift ----------
const KU = {
    kose: [
      [78.9, -188.6],
      [74.3, -162.6],
    ],
    c: [76.6, -175.6],
  },
  DRIFT = [
    [197, -641],
    [233, -636],
    [223, -536],
    [189, -536],
  ],
  VJEZD = [
    [146, -549],
    [194, -549],
    [194, -533],
    [144, -533],
  ];
const ZASM = [72, -489.6]; // kde se na zastávce čeká na vlak
const MISTA2 = [
  ['Potraviny', 'vodka, cigára, svačina na návsi', ...KRAMB],
  ['Restaurace Radnice', 'na Rko na točenou Plzeň', ...RADV],
  ['Prolézačky', 'blbnutí s dětmi v parku', 91, -55],
  ['Basket na Leťáku', 'červený kurt u Klenice', 76, -172],
  ['Fotbálek na Leťáku', 'umělka u Klenice', 60, -176],
  ['Drift', 'parkoviště u Preymesseru', 206, -545],
  ['Cihelna', 'výrobní hala nad hřištěm', 51.55, 564.75],
  ['Montáž kol', 'Schedl, bílé kanceláře u silnice I/16', 502.68, -539.3],
  ['Sklad', 'regály, vozík a rampa u Preymesseru', 196.56, -480.13],
  ['Zmrzlina Řepov', 'točená, nanuky, tříšť a dorty, 13 až 18 hodin', ...ZMRB],
  ['Fotbálek na Chlumu', 'velké hřiště nahoře u lesa', ...chB(20, 0)],
  ['Výroba sedaček', 'Magna, červený vchod na východě u I/16', 762.2, -451.7],
  ['Preymesser: svitky plechu', 'hala s jeřábem a vlečkou', 194.62, -474.4],
  ['Vlaková zastávka', 'přístřešek a nástupiště, vlak tu staví', ...ZASM],
  ['Tenis', 'antukový kurt mezi domy na východě obce', ...tenB(-14, 0)],
];
// dítěti se nabízí jen to, co si tam smí koupit
const MISTA2_D = ['rohlík a kofola na návsi', 'na Rko na kofolu a guláš'],
  mistoPop = i => (jsemDite() && MISTA2_D[i]) || MISTA2[i][1];
const uvPoly = (P, x, z) => {
  let k = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const A = P[i],
      B = P[j];
    if (A[1] > z != B[1] > z && x < ((B[0] - A[0]) * (z - A[1])) / (B[1] - A[1]) + A[0]) k = !k;
  }
  return k;
};
const naDrift = (x, z) => uvPoly(DRIFT, x, z) || uvPoly(VJEZD, x, z);
let zab = null,
  deti = [],
  hraci = [],
  houp,
  kolo_,
  koule_,
  smyk,
  stamgasti = [];
// popisek dotykového tlačítka mezerníku pěšky
// popisek tlačítka pro skok: Skok, Střela, Foť
let tlSk = 'Skok';
const tlSkok = t => {
  tlSk = t;
};
const nah = (a, b) => a + Math.random() * (b - a),
  k2 = (x, z, a, b) => Math.hypot(x - a, z - b),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const doHr = (u, v) => [HR.c[0] + HR.a[0] * u - HR.a[1] * v, HR.c[1] + HR.a[1] * u + HR.a[0] * v],
  zHr = (x, z) => {
    const a = x - HR.c[0],
      b = z - HR.c[1];
    return [a * HR.a[0] + b * HR.a[1], -a * HR.a[1] + b * HR.a[0]];
  };
function cedule(t, x, z, r, v = 2.6, b = '#c30f71') {
  const m = platno(512, 128, (c, w, h) => {
      c.fillStyle = b;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fff';
      c.lineWidth = 8;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#fff';
      c.font = '800 74px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, w / 2, h / 2 + 4);
    }),
    q = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.65),
      new THREE.MeshStandardMaterial({
        map: m,
        side: 2,
        roughness: 0.7,
        emissive: 0xffffff,
        emissiveMap: m,
        emissiveIntensity: 0.25,
      }),
    );
  q.position.set(x, vyska(x, z) + v, z);
  q.rotation.y = r;
  q.material.side = 0;
  const g = new THREE.Group(),
    e = q.clone();
  e.rotation.y = r + Math.PI;
  g.add(q, e);
  return g;
}
function zabavaInit() {
  zab = new THREE.Group();
  scene.add(zab);
  haDvereVen();
  arealVoz();
  const o = { p: [], c: [] },
    M = new THREE.Matrix4(),
    na = (x, z, r) => M.makeRotationY(r).setPosition(x, vyska(x, z), z).clone(),
    pre = (x, z, r = 0.5) => (kmeny[Math.floor(x / 4) + ',' + Math.floor(z / 4)] ??= []).push([x, z, r, 0]);
  for (const q of navesK) pre(...q);
  deti = [
    [1, '#c79a3a'],
    [0, '#2f5f96'],
    [3, '#a8483a'],
    [0, '#55703f'],
    [1, '#6b4a78'],
  ].map(([t, b], i) => {
    const p = detOblec(postava(10 + t, b, KALH[i % 5], VLAS[(i * 2 + 1) % 4], PLET[i % 4]), [4, 1, 3, 2, 6][i]);
    // školáci mají batoh
    if (i > 1)
      avSloz(
        p.children[0],
        { t: TYPY(p.typ), o: [0, 0, 3, 2, 6][i], z: 1, d: ['#2f5f96', '#c79a3a', '#a8483a'][i - 2], l: VLAS[0] },
        mobil || kvL % 3 == 0 ? 1 : 0,
      );
    p.scale.setScalar(0.64 + i * 0.025);
    p.x = 88 + i * 1.6;
    p.z = -57 + (i % 2) * 2;
    p.r = 0;
    p.f = i;
    p.am = 0;
    zab.add(p);
    return p;
  });
  // koše
  KU.kose.forEach(([x, z], i) => {
    const n = KU.kose[1 - i],
      r = Math.atan2(-(n[1] - z), n[0] - x),
      B = na(x, z, r),
      d = (...a) => dil(o, ...a, B);
    d('v', '#3a4348', -0.95, 1.7, 0, 0.07, 3.4, 0.07);
    d('k', '#3a4348', -0.6, 3.35, 0, 0.75, 0.08, 0.08);
    d('k', '#f4f2ea', -0.24, 3.45, 0, 0.04, 1.05, 1.8);
    d('k', '#c8362c', -0.21, 3.3, 0, 0.02, 0.04, 0.6);
    const k = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.017, 8, 24).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: barva('#e2622a') }),
    );
    k.position.set(x + Math.cos(r) * 0.05, vyska(x, z) + 3.05, z - Math.sin(r) * 0.05);
    zab.add(k);
    const s = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.14, 0.42, 12, 3, true),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0.6,
      }),
    );
    s.position.copy(k.position).y -= 0.21;
    zab.add(s);
    k.y0 = k.position;
    KU.kose[i].p = k.position;
    KU.kose[i].sit = s;
    pre(x - Math.cos(r) * 0.95, z + Math.sin(r) * 0.95, 0.2);
  });
  // branky
  for (const s of [-1, 1]) {
    const [x, z] = doHr(s * (HR.l + 0.1), 0),
      B = na(x, z, Math.atan2(-HR.a[1] * s, HR.a[0] * s)),
      d = (...a) => dil(o, ...a, B);
    for (const w of [-1.5, 1.5]) {
      d('v', '#f4f2ea', 0, 1, w, 0.05, 2, 0.05);
      d('v', '#c9ccd0', 0.9, 0.5, w, 0.025, 1, 0.025);
    }
    d('k', '#f4f2ea', 0, 2, 0, 0.09, 0.09, 3.1);
    const n = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 2.1, 16, 11),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
      }),
    );
    n.rotation.set(0, Math.atan2(-HR.a[1] * s, HR.a[0] * s) + Math.PI / 2, 0);
    const e = doHr(s * (HR.l + 0.9), 0);
    n.position.set(e[0], vyska(x, z) + 1, e[1]);
    zab.add(n);
  }
  // prázdné parkoviště Preymesseru: asfalt, čáry, kužely
  {
    const plo = (P, h, c = '#b9b9bb') => {
      const p = [],
        K = 26,
        L = (a, b, t) => a + (b - a) * t,
        q = (u, v) => {
          const x = L(L(P[0][0], P[1][0], u), L(P[3][0], P[2][0], u), v),
            z = L(L(P[0][1], P[1][1], u), L(P[3][1], P[2][1], u), v);
          return [x, vyska(x, z) + h, z];
        };
      for (let i = 0; i < K; i++)
        for (let j = 0; j < K; j++) {
          const a = q(i / K, j / K),
            b = q((i + 1) / K, j / K),
            e = q((i + 1) / K, (j + 1) / K),
            f = q(i / K, (j + 1) / K);
          p.push(...a, ...f, ...e, ...a, ...e, ...b);
        }
      const uv = [];
      for (let i = 0; i < p.length; i += 3) uv.push(p[i] / 9, p[i + 2] / 9);
      const t = platno(256, 256, (x, w) => {
          x.fillStyle = '#c4c4c4';
          x.fillRect(0, 0, w, w);
          for (let i = 0; i < 5200; i++) {
            const l = (165 + Math.random() * 75) | 0;
            x.fillStyle = `rgba(${l},${l},${l + 2},.55)`;
            x.fillRect(Math.random() * w, Math.random() * w, 2, 2);
          }
        }),
        m = new THREE.Mesh(
          geo(p, { uv }),
          new THREE.MeshStandardMaterial({
            map: t,
            color: barva(c),
            roughness: 0.95,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -4,
          }),
        );
      m.receiveShadow = true;
      zab.add(m);
      return m;
    };
    plo(DRIFT, 0.07, '#77777a');
    plo(VJEZD, 0.06, '#77777a');
    plo(
      [
        [-22, -10.8],
        [22, -10.8],
        [22, 10.8],
        [-22, 10.8],
      ].map(q => doHr(...q)),
      0.05,
      '#5f8a6e',
    );
    plo(
      [
        [71, -193],
        [88, -190.5],
        [82.5, -158],
        [66, -160.5],
      ],
      0.05,
      '#b8604e',
    );
    zblizka.push([plo(TENP, 0.05, '#c56a4c'), ...TEN.c, 260]);
    {
      const lp = [],
        cr = (Q, w = 0.09) => {
          for (let i = 1; i < Q.length; i++) {
            const [a, b] = Q[i - 1],
              [c, d] = Q[i],
              l = Math.hypot(c - a, d - b),
              u = ((-(d - b) / l) * w) / 2,
              v = (((c - a) / l) * w) / 2,
              m = Math.ceil(l / 2);
            for (let e = 0; e < m; e++) {
              const s = e / m,
                t = (e + 1) / m,
                P = (q, k) => {
                  const x = a + (c - a) * q + u * k,
                    z = b + (d - b) * q + v * k;
                  return [x, vyska(x, z) + 0.1, z];
                };
              lp.push(...P(s, -1), ...P(s, 1), ...P(t, 1), ...P(s, -1), ...P(t, 1), ...P(t, -1));
            }
          }
        },
        ob = (f, a, b, c, d) =>
          cr(
            [
              [a, b],
              [c, b],
              [c, d],
              [a, d],
              [a, b],
            ].map(q => f(...q)),
          ),
        kz = (f, u, v, r, a = 0, b = 6.2832) =>
          cr(
            [...Array(33).keys()].map(i => f(u + Math.cos(a + ((b - a) * i) / 32) * r, v + Math.sin(a + ((b - a) * i) / 32) * r)),
          );
      ob(doHr, -HR.l, -HR.w, HR.l, HR.w);
      cr([doHr(0, -HR.w), doHr(0, HR.w)]);
      kz(doHr, 0, 0, 3);
      for (const s of [-1, 1]) ob(doHr, s * HR.l, -4, s * (HR.l - 5), 4);
      const [A, C] = KU.kose,
        L = Math.hypot(C[0] - A[0], C[1] - A[1]),
        e = [(C[0] - A[0]) / L, (C[1] - A[1]) / L],
        ku = (u, v) => [KU.c[0] + e[0] * u - e[1] * v, KU.c[1] + e[1] * u + e[0] * v];
      ob(ku, -14.4, -7.4, 14.4, 7.4);
      cr([ku(0, -7.4), ku(0, 7.4)]);
      kz(ku, 0, 0, 1.8);
      for (const s of [-1, 1]) {
        ob(ku, s * 14.4, -2.45, s * 8.6, 2.45);
        kz(ku, s * 8.6, 0, 1.8);
        kz(ku, s * 12.8, 0, 6.25, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2);
      }
      tenisCary(cr);
      const q = new THREE.Mesh(
        geo(lp),
        new THREE.MeshStandardMaterial({
          color: barva('#f2f1ea'),
          side: 2,
          roughness: 0.9,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -6,
        }),
      );
      zab.add(q);
    }
    const p = [];
    for (let i = 0; i < 28; i++)
      for (const s of [0, 1]) {
        const t = 0.04 + (i / 28) * 0.9,
          x = s ? 233 - 10 * t - 5.2 : 197 - 8 * t + 0.4,
          z = -640 + t * 103;
        const c = [
          [x, z],
          [x, z + 0.12],
          [x + 4.8, z + 0.55],
          [x + 4.8, z + 0.43],
        ].map(([a, b]) => [a, vyska(a, b) + 0.1, b]);
        p.push(...c[0], ...c[1], ...c[2], ...c[0], ...c[2], ...c[3]);
      }
    const m = new THREE.Mesh(
      geo(p),
      new THREE.MeshStandardMaterial({
        color: barva('#dcdcd6'),
        side: 2,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -6,
      }),
    );
    zab.add(m);
    for (const [x, z] of [
      [211, -610],
      [210, -588],
      [207, -566],
    ]) {
      const B = na(x, z, 0);
      dil(o, 'k', '#e2622a', 0, 0.04, 0, 0.5, 0.06, 0.5, B);
      const k = new THREE.Mesh(
        new THREE.ConeGeometry(0.19, 0.75, 16),
        new THREE.MeshStandardMaterial({ color: barva('#e2622a') }),
      );
      k.position.set(x, vyska(x, z) + 0.45, z);
      k.castShadow = true;
      zab.add(k);
    }
    for (const e of [-1.1, 1.1]) dil(o, 'v', '#6d7478', 0, 1.4, e, 0.04, 2.8, 0.04, na(188.05, -553.5, 0));
    zab.add(cedule('PREYMESSER', 188, -553.5, -Math.PI / 2, 2.6, '#1f3f77'));
  }
  const m = new THREE.Mesh(
    geo(o.p, { col: o.c, no: o.no }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
  );
  m.castShadow = m.receiveShadow = true;
  zab.add(m);
  koule_ = [0, 1].map(b => {
    const q = vec(b ? 'micBasket' : 'micFotbal');
    zab.add(q);
    zblizka.push([q, ...(b ? KU.c : HR.c), 70]);
    return q;
  });
  tenisInit();
  hraci = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const a = i < 3,
      p = detOblec(
        postava(i % 2 ? 10 : 8, i == 2 || i == 6 ? '#e0b03a' : a ? '#c30f71' : '#2f5f96', '#22262c', VLAS[i % 5], PLET[i % 4]),
        i % 2 ? 2 : 0,
      );
    p.visible = false;
    p.tym = a ? 1 : -1;
    p.gol = i == 2 || i == 6;
    p.f = i;
    zab.add(p);
    return p;
  });
  // stopy pneumatik
  smyk = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: 0x0b0b0b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: 2,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -9,
    }),
  );
  smyk.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(900 * 18), 3));
  smyk.frustumCulled = false;
  smyk.n = 0;
  scene.add(smyk);
}
const zaplat = c => {
  if (hra.pen < c) {
    nabZprava('Na to nemáš, chybí ti ' + kc(c - hra.pen) + '. Vydělej si úkolem nebo sportem.');
    return false;
  }
  penize(-c, nabCo || 'Nákup');
  pocUdal('k', /^Runda/.test(nabCo) ? 'Runda' : nabCo || 'Nákup');
  return true;
};
let nabT = '';
const nabZprava = t => {
  nabT = t;
};
function nabidka(t, L) {
  panel(true, t);
  const e = $('pu');
  const kr = () => {
    e.innerHTML =
      `<p class="nt">V peněžence ${kc(hra.pen)}</p>` +
      (nabT ? `<p class="nt" role="status">${nabT}</p>` : '') +
      L()
        .map(
          (q, i) =>
            `<button data-n="${i}" class="${q[3] ? 'so' : ''}${+(q[0].match(/, (\d+) Kč/) || [0, 0])[1] > hra.pen ? ' ne' : ''}">${obrTag(q[3])}<b>${q[0].replace(' Kč', '&nbsp;Kč')}</b><span>${q[1]}</span></button>`,
        )
        .join('') +
      '<button data-n="x"><b>Odejít</b></button>';
  };
  nabT = '';
  kr();
  hra.nab = b => {
    if (b == 'x') {
      hra.nab = null;
      return panel(false);
    }
    nabT = '';
    const q = L()[+b];
    if (!q) return;
    nabCo = q[0].replace(/, \d+ Kč$/, '');
    q[2]();
    nabCo = '';
    ulozInv();
    if (hra?.nab) kr();
  };
}
const ulozInv = () => {
  const h = hra;
  if (h) {
    uloz('vod', h.inv.v);
    uloz('cig', h.inv.c);
    uloz('prom', h.prom.toFixed(2));
  }
};
const PROM = () =>
    'V krvi ' +
    hra.prom.toFixed(1).replace('.', ',') +
    ' ‰' +
    (hra.prom > 0.05 ? rod(', střízlivý', ', střízlivá') + ' asi za ' + Math.ceil(hra.prom / 0.0035 / 10) * 10 + ' s' : ''),
  KOUR = () => hra.kouri > 0;
function napij(d, ticho) {
  if (jsemDite()) return;
  hra.prom += d;
  if (!ticho) zv(d < 0.3 ? 'pivo' : 'panak');
  if (hra.prom > 2.6) okno();
}
function okno() {
  const h = hra;
  h.mise = h.cil = h.nav = h.kam = null;
  h.nab = null;
  panel(false);
  konecAkt();
  rdVen();
  h.blesk = 0;
  h.tma = 2.5;
  h.prom = 0;
  h.kouri = 0;
  const b = kraj(118, 14);
  h.px = b[0];
  h.pz = b[1];
  rano();
  zprava(rod('Přebral', 'Přebrala') + ' jsi. Budíš se ráno na návsi.', 6);
}
function rano() {
  $('cas').value = 7.5;
  cas(7.5);
}
function kram() {
  nabidka('Potraviny', () =>
    [
      [
        'Vodka, 180 Kč',
        'Láhev na 8 panáků. Máš ' + pocet(hra.inv.v, 'panák', 'panáky', 'panáků') + '.',
        () => {
          if (zaplat(180)) {
            hra.inv.v += 8;
            nabZprava('Vodka je v kapse.');
          }
        },
        ['lahev'],
      ],
      [
        'Cigára, 140 Kč',
        'Krabička. Máš ' + pocet(hra.inv.c, 'kus', 'kusy', 'kusů') + '.',
        () => {
          if (zaplat(140)) {
            hra.inv.c += 20;
            nabZprava('Krabička je v kapse.');
          }
        },
        ['krabicka'],
      ],
      [
        'Rohlík a kofola, 35 Kč',
        'Svačina. Chvíli běháš rychleji.',
        () => {
          if (zaplat(35)) {
            hra.sil = 90;
            nabZprava('Dobrá svačina.');
          }
        },
        ['svacina'],
      ],
    ].slice(jsemDite() ? 2 : 0),
  );
}
const RECI = [
  '„Zase kamiony přes náves, co?“',
  '„Zas nám tu parkujou na chodníku.“',
  '„V neděli hrajeme doma.“',
  '„U Preymesseru se dá v neděli krásně driftovat.“',
  '„Auto nech stát, jo?“',
];
// 1 pivo, 2 kofola; uvnitř ho hostinská podá přes pult
function naCepu(k, txt, po) {
  rekni(k == 2 ? 'Jednu kofolu, prosím.' : 'Jedno pivo, prosím.', pan);
  if (!dum) return nabZprava(txt);
  hra.pul = k;
  rdPulky();
  const x = clamp(hra.px - dum.ox, 2.6, 6.4);
  const p = {
    kdo: dum.hosp,
    druh: 'pullitr',
    cil: [dum.ox + x, dum.oz + 2.72],
    uh: -0.8,
    vec: () => (k == 2 ? pan.kof : pan.piv),
    txt,
    rec: () => rdRekni(dum.hosp, k == 2 ? 'Hned to bude!' : 'Tak na zdraví!'),
    po: po && (() => dum && !dum.hala && po()),
  };
  rdZaber(rdTocit(p, k == 2), x, 1);
}
function hospoda() {
  if (jsemDite())
    return nabidka('Restaurace Radnice', () => [
      [
        'Točená kofola, 30 Kč',
        'Studená, s pěnou.',
        () => {
          if (zaplat(30)) naCepu(2, 'Ta bodla.');
        },
        ['pullitr', '#3a1c10'],
      ],
      [
        'Dětský guláš, 80 Kč',
        'Zasytí. Chvíli běháš rychleji.',
        () => {
          if (zaplat(80)) {
            hra.sil = 120;
            rekni('Jednou guláš, prosím.', pan);
            if (dum) zPultu('gulas', 'Mňam.');
            else nabZprava('Mňam.');
          }
        },
        ['gulas'],
      ],
    ]);
  const L = dum ? dum.kdo : hosteTu('pivo', 'rad');
  nabidka('Restaurace Radnice', () => [
    ...(L.length ? [runda(L)] : []),
    [
      'Točená Plzeň, 55 Kč',
      PROM(),
      () => {
        if (zaplat(55)) {
          napij(0.25, dum);
          // uvnitř to některý z hostů opravdu řekne, u okénka je to jen napsané
          const host = dum && rdVse().find(p => !p.fan && recRole(p)[0] == 'm');
          if (host)
            naCepu(1, 'Pěna jak má být.', () => {
              mluvT = 0;
              rdRekni(host, recVyber(RECI, host));
            });
          else naCepu(1, 'Štamgast: ' + RECI[(Math.random() * RECI.length) | 0]);
        }
      },
      ['pullitr'],
    ],
    [
      'Rum, 40 Kč',
      'Malý, ale poctivý.',
      () => {
        if (zaplat(40)) {
          napij(0.4, dum);
          rekni('Jeden rum, prosím.', pan);
          if (dum) zPultu('panak', 'Hřeje.');
          else nabZprava('Hřeje.');
        }
      },
      ['panak'],
    ],
    [
      'Guláš, 120 Kč',
      'Zasytí a trochu srovná.',
      () => {
        if (zaplat(120)) {
          hra.prom = Math.max(0, hra.prom - 0.3);
          rekni('Jednou guláš, prosím.', pan);
          hra.sil = 120;
          if (dum) zPultu('gulas', 'Se šesti.');
          else nabZprava('Se šesti.');
        }
      },
      ['gulas'],
    ],
    [
      'Vyspat se',
      rod('Ráno střízlivý', 'Ráno střízlivá') + ', zase můžeš řídit.',
      () => {
        hra.prom = 0;
        hra.nab = null;
        panel(false);
        rdVen();
        hra.tma = 2;
        rano();
        zprava('Dobré ráno. Hlava bolí, řídit můžeš.', 4);
      },
    ],
  ]);
}
function vypij() {
  const h = hra;
  if (jsemDite()) return zprava('Tohle dětem nepatří');
  if (dum?.hala) return zprava('V práci se nepije');
  if (h.let) return zprava('Ve vzduchu ne, nejdřív přistaň');
  if (h.au) return zprava('Za volantem ne');
  if (uDeti() || h.akt) return zprava('Tady a teď ne');
  if (!h.inv.v) return zprava('Vodku mají v krámu');
  h.inv.v--;
  napij(0.35);
  if (h.prom) zprava('Na zdraví. ' + PROM());
  ulozInv();
}
function zapal() {
  const h = hra;
  if (jsemDite()) return zprava('Tohle dětem nepatří');
  if (dum) return zprava(dum.hala ? 'V hale se nekouří' : 'Uvnitř se nekouří, vyjdi na terasu');
  if (h.au) return zprava('V autě se nekouří');
  if (h.let) return zprava('Ve vzduchu ne, nejdřív přistaň');
  if (uDeti() || h.akt) return zprava('Tady a teď ne');
  if (h.kouri > 0) {
    h.kouri = 0;
    return zprava('Típnuto');
  }
  if (h.zmr > 0) return zprava('Nejdřív dojez zmrzlinu');
  if (!h.inv.c) return zprava('Cigára mají v krámu');
  h.inv.c--;
  h.kouri = 35;
  zprava(rod('Zapálil', 'Zapálila') + ' sis');
  ulozInv();
}
const uDeti = () => Math.min(k2(hra.px, hra.pz, 91, -56), k2(hra.px, hra.pz, 82, -66)) < 17;
// ---- aktivity
function zacni(a) {
  const h = hra;
  h.akt = a;
  pocUdal('a', a.nazev);
  if (/Basket|Fotb/.test(a.nazev)) {
    const L = hosteTu('hra', a.nazev == 'Basket' ? 'kurt' : 'hriste', 30);
    if (L[0]) odpovez(L[0], 'Do toho! Fandím ti!');
  }
  document.body.classList.toggle('mic', !!a.mic);
  tlSkok(a.mic ? 'Střela' : 'Skok');
  for (const k in kl) delete kl[k];
}
function konecAkt(t) {
  const h = hra,
    a = h?.akt;
  if (!a) return;
  h.akt = null;
  document.body.classList.remove('mic');
  tlSkok('Skok');
  a.konec?.();
  for (const p of hraci) p.visible = false;
  $('sila').hidden = true;
  if (t) {
    h.posl = null;
    h.znovu = a.znovu;
    panel(true, t);
    panelCeka();
    if (a.znovu) $('pu').firstElementChild.insertAdjacentHTML('afterend', '<button data-z="1"><b>Ještě jednou</b></button>');
  } else a.nedohral?.();
}
function odmena(k, co) {
  penize(k, 'Výhra: ' + co);
  return k ? ' +' + kc(k) : '';
}
function houpani(i) {
  const g = houp[i];
  zacni({
    nazev: 'Houpačka',
    vl: 1,
    rada: 'Dopředu mačkej jen při zhoupnutí dopředu',
    krok(dt) {
      const h = hra;
      g.v += (-4.4 * Math.sin(g.a) - g.v * 0.05 + (plyn() ? (g.v >= 0 ? 1.15 : -1.5) * plyn() : 0)) * dt;
      g.a = clamp(g.a + g.v * dt, -1.35, 1.35);
      this.m = Math.max(this.m || 0, Math.abs(g.a));
      if (this.m > 0.95 && !this.k) {
        this.k = 1;
        zprava('Děti: „Výš! Výš!“', 3);
        rekni('Výš! Výš!', deti[diteNahodou()]);
        zv('cil');
      }
      const y = g.position.y - Math.cos(g.a) * 1.55,
        x = g.position.x + Math.sin(g.a) * 1.55;
      h.px = x;
      h.pz = g.position.z;
      h.pr = 0;
      h.v = 0;
      pan.position.set(x + 0.8 * Math.sin(g.a), y - 0.8 * Math.cos(g.a), g.position.z);
      pan.rotation.set(0, 0, g.a);
      pan.hyb(0, -1, 0);
      g.rotation.z = g.a;
    },
    konec() {
      hra.px = HOUPX + 2.3;
      pan.rotation.set(0, 0, 0);
      zprava(this.k ? 'Vysoko! Děti tleskají.' : rod('Seskočil', 'Seskočila') + ' jsi');
    },
  });
  hra.cr = 0.5;
  hra.ct = 0;
}
function sklouznout() {
  let t = 0;
  zacni({
    nazev: 'Skluzavka',
    vl: 1,
    krok(dt) {
      t += dt;
      const h = hra,
        [vx, vz] = VEZ,
        y0 = vyska(vx, vz),
        // po lezecké stěně nahoru, přes plošinu a dolů na jih
        s = Math.min(1, Math.max(0, t - 2) / 0.95) ** 1.5,
        q =
          t < 1.4
            ? [vx + 1.2, vz, (t / 1.4) * 1.6]
            : t < 2
              ? [vx + 1.2 - ((t - 1.4) / 0.6) * 1.2, vz + ((t - 1.4) / 0.6) * 0.7, 1.6]
              : [vx, vz + 0.8 + s * 2.95, 1.62 - 1.3 * Math.min(1, s * 1.12)];
      h.px = q[0];
      h.pz = q[1];
      h.pr = t < 2 ? Math.PI : -Math.PI / 2;
      pan.position.set(q[0], y0 + q[2] - (t >= 2 ? 0.42 : 0), q[1]);
      pan.rotation.set(0, h.pr, 0);
      pan.hyb(t * 9, t < 1.4 ? 0.8 : t < 2 ? 0 : -1, 0);
      if (t > 3) konecAkt();
    },
    konec() {
      hra.pz = VEZ[1] + 4.8;
      pan.rotation.set(0, 0, 0);
      const k = (Math.random() * 3) | 0;
      zprava(['Jupí!', 'Děti: „Ještě jednou!“', 'Trochu tě přibrzdily kalhoty.'][k]);
      if (k == 1) rekni('Ještě jednou!', deti[diteNahodou()]);
    },
  });
}
function pruzina(i) {
  const g = pruzG[i];
  zacni({
    nazev: i ? 'Pejsek na pružině' : 'Koník na pružině',
    vl: 1,
    rada: 'Mačkej dopředu a dozadu a rozhoupej ho',
    krok(dt) {
      const h = hra,
        t = plyn() - brzda();
      if (t && t !== this.t0) g.v -= t * 2.1;
      this.t0 = t;
      g.v = clamp(g.v, -4, 4);
      this.m = Math.max(this.m || 0, Math.abs(g.a));
      if (this.m > 0.38 && !this.k) {
        this.k = 1;
        zprava('Děti se můžou potrhat smíchy', 3);
        zv('cil');
      }
      h.px = g.position.x;
      h.pz = g.position.z;
      h.pr = g.rotation.y;
      h.v = 0;
      const [c, n] = vpred(h.pr);
      pan.position.set(
        h.px - Math.sin(g.a) * 0.7 * c,
        g.position.y + 0.72 * Math.cos(g.a) - 0.42,
        h.pz - Math.sin(g.a) * 0.7 * n,
      );
      pan.rotation.set(0, h.pr, g.a, 'YZX');
      pan.hyb(0, -1, 0);
    },
    konec() {
      hra.pz += 1.3;
      pan.rotation.set(0, 0, 0);
      zprava(this.k ? 'Pružina to přežila' : rod('Slezl', 'Slezla') + ' jsi');
    },
  });
  hra.cr = g.rotation.y + 0.6;
  hra.ct = 0;
}
function kolotoc() {
  zacni({
    nazev: 'Kolotoč',
    vl: 1,
    rada: 'Drž dopředu a roztáčej',
    u: 0,
    krok(dt) {
      const h = hra;
      kolo_.v = Math.min(7, kolo_.v + plyn() * 2.4 * dt);
      this.m = Math.max(this.m || 0, kolo_.v);
      const a = -kolo_.rotation.y;
      h.px = 87.1 + Math.cos(a) * 1.05;
      h.pz = -53.2 + Math.sin(a) * 1.05;
      h.pr = kolo_.rotation.y - Math.PI / 2;
      pan.position.set(h.px, kolo_.position.y + 0.46, h.pz);
      pan.rotation.set(0, h.pr, 0);
      pan.hyb(0, 0, 0, 1);
      if (this.m > 6 && !this.k) {
        this.k = 1;
        zprava('Děti piští radostí', 3);
      }
    },
    konec() {
      const h = hra;
      h.pz = -56;
      h.px = 87.1;
      if (this.m > 5) {
        h.toc = 5;
        zprava('Motá se ti hlava');
      }
    },
  });
}
// kde může dítě stát: prolézačky mají přesné obrysy v plotM, kruhy PARKP drží odstup od houpaček a kolotoče
const diteVolno = (x, z) => volnoZdi(x, z) && !kmen(x, z, 0.25) && parkVolno(x, z) && !plotU(x, z, 0.24);
const DITE_U = [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.7, -1.7];
// kam utéct: volné místo dál od hráče, kam vede volná cesta; drží se ho, ať v koutě nepřešlapuje. null = zůstane stát
function diteUtek(p, X, Z, dt) {
  p.utT = (p.utT || 0) - dt;
  if (p.utT > 0) return p.ut && k2(p.x, p.z, ...p.ut) > 0.4 ? p.ut : null;
  const d0 = k2(p.x, p.z, X, Z);
  let m = d0 + 1.2;
  p.ut = null;
  for (let i = 0; i < 16; i++)
    for (const r of [7, 4.5, 2.5]) {
      const a = (i + Math.random() * 0.5) * 0.3927,
        c = Math.cos(a),
        n = Math.sin(a),
        x = p.x + c * r,
        z = p.z + n * r,
        s = Math.min(9, k2(x, z, X, Z)) - Math.max(0, k2(x, z, 90, -56) - 9);
      if (s <= m) continue;
      let ok = true;
      for (let q = 0.4; ok && q <= r; q += 0.4) {
        const e = p.x + c * q,
          f = p.z + n * q;
        ok = diteVolno(e, f) && k2(e, f, X, Z) > Math.min(d0, 1.4) - 0.05;
      }
      if (ok) [m, p.ut] = [s, [x, z]];
    }
  p.utT = p.ut ? 1.4 : 0.35;
  return p.ut;
}
// jeden krok k cíli; překážku obejde, vrací skutečnou rychlost (kdo stojí, tomu nohy neběží)
function diteKrok(p, tx, tz, s, dt, nutne) {
  const dx = tx - p.x,
    dz = tz - p.z,
    l = Math.hypot(dx, dz);
  if (!s || l < 0.3) return 0;
  const u = Math.atan2(dz, dx),
    d = s * dt,
    // komu se cesta zavřela kolem něj (houpačka, auto), ten smí ven
    venku = diteVolno(p.x, p.z);
  let w = null;
  if (venku) {
    // drží stranu, kterou už překážku obchází, jinak by přešlapovalo sem a tam
    const o = p.obch || 1;
    for (const q of DITE_U) {
      const a = u + q * o,
        c = Math.cos(a),
        n = Math.sin(a);
      if (!diteVolno(p.x + c * d, p.z + n * d) || !diteVolno(p.x + c * (d + 0.3), p.z + n * (d + 0.3))) continue;
      w = a;
      if (q < 0) p.obch = -o;
      break;
    }
  } else
    for (let r = 0.3; r < 3 && w === null; r += 0.3)
      for (let i = 0; i < 12; i++) {
        const a = u + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.524;
        if (diteVolno(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r)) {
          w = a;
          break;
        }
      }
  // za dvě vteřiny musí být blíž k cíli, jinak si najde jiný
  if (p.nej === undefined || p.nejT !== tx || l < p.nej - 0.25) {
    p.nej = l;
    p.nejT = tx;
    p.nejC = 0;
  } else p.nejC += dt;
  if (!nutne && (w === null || p.nejC > 2)) {
    p.t = Math.min(p.t, 0);
    p.nej = undefined;
    if (w === null) return 0;
  }
  if (w === null) return 0;
  p.x += Math.cos(w) * d;
  p.z += Math.sin(w) * d;
  p.r += uhel(-w - p.r) * Math.min(1, dt * 8);
  return s;
}
// auto hráče: kdo je mu v cestě nebo blízko, uteče stranou
function diteAuto(p) {
  const h = hra;
  if (!h.au || Math.abs(h.x - p.x) > 12 || Math.abs(h.z - p.z) > 12) return null;
  const [c, n] = vpred(h.r),
    L = h.au.userData.l,
    a = (p.x - h.x) * c + (p.z - h.z) * n,
    b = (p.x - h.x) * n - (p.z - h.z) * c,
    v = h.v || 0,
    k = Math.abs(a) - L / 2;
  if (Math.abs(b) > 2.6 || k > (Math.abs(v) < 0.5 ? 0.8 : a * v > 0 ? 9 : 1)) return null;
  const o = b < 0 ? -1 : 1;
  return [p.x + n * o * 4, p.z - c * o * 4, 5];
}
const bokem = (h, p, c, n) => ((p.x - h.x) * n - (p.z - h.z) * c > 0 ? [n, -c] : [-n, c]);
// auto dítě nikdy nesrazí: těsně před ním zastaví, i když řidič drží plyn
function detiAuto(h, L, dt) {
  if (Math.abs(h.x - 90) > 60 || Math.abs(h.z + 56) > 60) return;
  const [c, n] = vpred(h.r),
    v = h.vx * c + h.vz * n;
  for (const p of deti) {
    if (!p.visible) continue;
    const a = (p.x - h.x) * c + (p.z - h.z) * n,
      b = Math.abs((p.x - h.x) * n - (p.z - h.z) * c),
      k = Math.abs(a) - L / 2;
    if (b < 1.35 && k < 0.45) {
      // dítě hned vedle karoserie: uhne ven a auto k němu dál nejede
      const [e, f] = k > b - 0.9 ? [c * Math.sign(a), n * Math.sign(a)] : bokem(h, p, c, n),
        w = h.vx * e + h.vz * f;
      if (w > 0) {
        h.vx -= e * w;
        h.vz -= f * w;
      }
      const X = p.x + e * 6 * dt,
        Z = p.z + f * 6 * dt;
      if (diteVolno(X, Z)) {
        p.x = X;
        p.z = Z;
      } else h.w = 0;
    }
    if (b > 1.5 || a * v < 0 || k > 0.7 + (v * v) / 40 + Math.abs(v) * 0.12) continue;
    const m = k < 0.7 ? 0 : Math.max(0, 1 - (30 * dt) / Math.max(0.1, Math.hypot(h.vx, h.vz)));
    h.vx *= m;
    h.vz *= m;
    if (!(h.detZ > 0)) zprava('Pozor, děti!');
    h.detZ = 4;
  }
  h.detZ = Math.max(0, (h.detZ || 0) - dt);
}
// čím se děti posmívají tomu, kdo je honí
const BABA_POSM = ['Nechytíš, nechytíš!', 'He, he, he, he!'],
  diteNahodou = () => (Math.random() * deti.length) | 0;
function baba() {
  if (hodina() > 20.4 || hodina() < 7.5) return zprava('Děti už spí, přijď ve dne', 3);
  let t = 50,
    posm = 3;
  deti.forEach((p, i) => {
    p.chyt = 0;
    // kdo byl ještě ve škole, na babu přiběhne
    if (k2(p.x, p.z, 90, -56) > 14) [p.x, p.z] = DET_HRA(i);
  });
  zacni({
    nazev: 'Na babu',
    znovu: () => dt_(baba),
    rada: () => 'Dohoň děti a dej jim babu.' + (mysl() ? ' Shift běží.' : ''),
    baba: 1,
    krok(dt) {
      t -= dt;
      const h = hra;
      let n = 0,
        bl = 12,
        kdo = -1;
      deti.forEach((p, i) => {
        const d = k2(p.x, p.z, h.px, h.pz);
        if (!p.chyt && d < 1.15) {
          p.chyt = 1;
          // chycený se přestane posmívat a chvíli je slyšet jen on
          if (mluvi === p) mluvT = 0;
          posm = Math.max(posm, 3);
          zv('cil');
          const k = (Math.random() * 3) | 0;
          zprava(['„Mám tě!“', '„To se nepočítá!“', '„Ty jo, ty seš rychlej!“'][k]);
          if (k) rekni(k == 1 ? 'To se nepočítá!' : 'Ty jo, ty seš rychlej!', deti[i], p.x, p.z);
          else rekni('Mám tě!', pan);
        }
        n += p.chyt ? 1 : 0;
        if (!p.chyt && d > 2.5 && d < bl) {
          bl = d;
          kdo = i;
        }
        // bublina běží s dítětem
        if (mluvi === p) bubL.position.set(p.x, vyska(p.x, p.z) + 1.6, p.z);
      });
      // posmívá se nejbližší, na koho hráč nedosáhne
      if ((posm -= dt) < 0 && kdo >= 0) {
        posm = nah(5, 9);
        povidej(deti[kdo], deti[kdo].x, deti[kdo].z, BABA_POSM);
      }
      this.stav = n + '/5, ' + Math.ceil(t) + ' s';
      if (n == 5 || t <= 0 || k2(h.px, h.pz, 91, -56) > 30)
        konecAkt(
          n == 5
            ? 'Všechny jsi ' +
                rod('pochytal', 'pochytala') +
                ', zbývalo ' +
                Math.floor(t) +
                ' s! Děti chtějí odvetu.' +
                zapisRekord('baba', Math.floor(t)) +
                odmena(hra.babT > 0 ? 10 : 50, 'na babu s dětmi') +
                ((hra.babT = 180), '')
            : 'Děti vyhrály, ' + rod('chytil', 'chytila') + ' jsi ' + n + ' z 5.',
        );
    },
    konec() {
      deti.forEach(p => (p.chyt = 0));
    },
  });
}
function silaKrok(a, dt, cil) {
  const s = $('sila');
  if (kl.Space) {
    a.s = (a.s || 0) + dt * 0.75;
    const v = 1 - Math.abs(1 - (a.s % 2));
    a.v = v;
    s.hidden = false;
    s.style.setProperty('--v', v * 100 + '%');
    s.style.setProperty('--c', cil * 100 + '%');
    return null;
  }
  if (a.s) {
    const v = a.v;
    a.s = 0;
    s.hidden = true;
    return v;
  }
  s.hidden = true;
  return null;
}
function basket() {
  const m = koule_[1],
    b = {};
  let t = 60,
    body = 0,
    poc = 0,
    ser = 0,
    nejs = 0;
  zacni({
    nazev: 'Basket',
    mic: 1,
    znovu: basket,
    nedohral() {
      zprava('Basket skončil, ' + pocet(body, 'bod', 'body', 'bodů') + odmena(body * 5, 'basket'), 4);
    },
    rada: () =>
      (mysl() ? 'Podrž mezerník' : 'Podrž Střelu') + ' a pusť v zeleném poli. ' + (mysl() ? 'E' : 'Tlačítko Konec') + ' končí.',
    krok(dt) {
      t -= dt;
      for (const q of KU.kose) {
        q.vlni = Math.max(0, (q.vlni || 0) - dt);
        q.sit.scale.set(
          1 + 0.25 * q.vlni * Math.sin(q.vlni * 22),
          1 + 0.55 * q.vlni * Math.cos(q.vlni * 19),
          1 + 0.25 * q.vlni * Math.sin(q.vlni * 22),
        );
      }
      const h = hra,
        sm_ = p => Math.cos(Math.atan2(-(p.p.z - h.pz), p.p.x - h.px) - h.cr),
        k = (this.kos = kl.Space && this.kos ? this.kos : KU.kose.slice().sort((p, q) => sm_(q) - sm_(p))[0]),
        o_ = KU.kose[k === KU.kose[0] ? 1 : 0],
        vpr = (h.px - k.p.x) * (o_.p.x - k.p.x) + (h.pz - k.p.z) * (o_.p.z - k.p.z) > 0,
        D = k2(h.px, h.pz, k.p.x, k.p.z),
        cil = clamp(0.28 + D * 0.045, 0.3, 0.92);
      const nejde = !vpr || D > 14;
      if (!b.let) {
        if (nejde && kl.Space) {
          zprava(vpr ? 'Moc daleko, pojď blíž' : 'Zpoza desky to nejde', 1);
          delete kl.Space;
          this.s = 0;
        }
        const v = silaKrok(this, dt, cil),
          [c, n] = vpred(h.pr);
        if (kl.Space) {
          h.pr = Math.atan2(-(k.p.z - h.pz), k.p.x - h.px);
          h.cr += uhel(h.pr - h.cr) * Math.min(1, dt * 6);
          pan.hyb(h.faze, 2, 0, 0);
          pan.rotation.set(0, h.pr, 0);
        }
        const o = h.v > 0.5 ? Math.abs(Math.sin(h.faze * 1.2)) * 0.75 : 0.9;
        m.position.set(h.px + c * 0.42 + n * -0.18, vyska(h.px, h.pz) + (kl.Space ? 1.95 : 0.15 + o), h.pz + n * 0.42 + c * 0.18);
        if (v !== null) {
          poc++;
          const e = (v - cil) * 7,
            dx = (k.p.x - h.px) / D,
            dz = (k.p.z - h.pz) / D,
            ok = Math.abs(v - cil) < Math.max(0.032, 0.075 - D * 0.003),
            q = ok ? 0 : e + Math.sign(e) * 0.12,
            // vyšší oblouk, z dálky delší let
            T = 0.8 + D * 0.048,
            tx = k.p.x + dx * q,
            tz = k.p.z + dz * q,
            y0 = vyska(h.px, h.pz) + 2.05;
          m.position.y = y0;
          Object.assign(b, {
            let: 1,
            t: 0,
            vx: (tx - m.position.x) / T,
            vz: (tz - m.position.z) / T,
            vy: (k.p.y + 0.05 - y0 + 4.9 * T * T) / T,
            k,
            D,
            ok,
            hot: 0,
          });
          b.cis = Math.abs(v - cil) < 0.022;
          // výskok při střele
          h.vy = 2.5;
          h.vys = 0.01;
          zv('bum', 4);
        }
      } else {
        b.t += dt;
        b.vy -= 9.8 * dt;
        const p = m.position,
          y1 = p.y;
        p.x += b.vx * dt;
        p.y += b.vy * dt;
        p.z += b.vz * dt;
        m.rotation.x -= dt * 9;
        const g = vyska(p.x, p.z) + 0.12,
          d = k2(p.x, p.z, b.k.p.x, b.k.p.z);
        if (!b.hot && b.vy < 0 && y1 >= b.k.p.y && p.y < b.k.p.y + 0.06) {
          b.hot = 1;
          if (b.ok) {
            p.x = b.k.p.x;
            p.z = b.k.p.z;
            b.vx = b.vz = 0;
            b.vy = -2;
            ser++;
            nejs = Math.max(nejs, ser);
            const z = (b.D > 6.25 ? 3 : 2) + (ser > 2 ? 1 : 0) + (b.cis ? 1 : 0);
            body += z;
            b.k.vlni = 1;
            zv('cil');
            zprava(
              (b.D > 6.25 ? 'Trojka!' : 'Koš!') +
                (b.cis ? ' Čistě do síťky.' : '') +
                (ser > 2 ? ' Série ' + ser + '!' : '') +
                ' +' +
                z,
              1.6,
            );
          } else if (d < 0.75) {
            b.vx *= -0.5;
            b.vz *= -0.5;
            b.vy = 2.4;
            zv('bum', 4);
            zprava('Obroučka' + (ser > 2 ? ', konec série' : ''), 1);
            ser = 0;
          } else {
            if (ser > 2) zprava('Vedle, konec série', 1);
            ser = 0;
          }
        }
        if (p.y < g) {
          p.y = g;
          b.vy = Math.abs(b.vy) * 0.62;
          b.vx *= 0.7;
          b.vz *= 0.7;
        }
        if (b.t > 2.1) b.let = 0;
      }
      this.stav = body + ' b.' + (ser > 1 ? ' ×' + ser : '') + ', ' + Math.ceil(t) + ' s';
      if (t <= 0 || k2(h.px, h.pz, ...KU.c) > 32)
        konecAkt(
          'Basket: ' +
            pocet(body, 'bod', 'body', 'bodů') +
            ' z ' +
            pocet(poc, 'hodu', 'hodů', 'hodů') +
            ', nejdelší série ' +
            nejs +
            '.' +
            zapisRekord('basket', body) +
            odmena(body * 5, 'basket'),
        );
    },
  });
}
function fotbal(kde = HRL) {
  hristePrepni(kde);
  const b = { u: 0, v: 0, y: 0.11, U: 0, V: 0, Y: 0, c: 0 },
    m = koule_[0],
    sk = [0, 0];
  let t = 90,
    pau = 1,
    rad_ = 0;
  const h = hra,
    roz = () => {
      Object.assign(b, { u: 0, v: 0, y: 0.11, U: 0, V: 0, Y: 0 });
      [
        [-6, -5],
        [-6, 5],
        [-20, 0],
        [5, -4],
        [5, 4],
        [10, 0],
        [20, 0],
      ].forEach(([u, v], i) => {
        const p = hraci[i];
        p.u = u;
        p.v = v;
        p.U = p.V = 0;
        p.cd = 0;
      });
      const [x, z] = doHr(-4, 1.4);
      h.px = x;
      h.pz = z;
      h.pr = h.cr = Math.atan2(-HR.a[1], HR.a[0]);
      pau = 1.5;
    };
  hraci.forEach(p => (p.visible = true));
  roz();
  const kop = (U, V, Y = 0) => {
    b.U = U;
    b.V = V;
    b.Y = Y;
    zv('bum', 3);
  };
  zacni({
    nazev: 'Fotbálek',
    strel(u, v, U, V, Y) {
      b.u = u;
      b.v = v;
      this.cd = 0.6;
      kop(U, V, Y);
    },
    mic: 1,
    znovu: () => fotbal(kde),
    konec: () => hristePrepni(HRL),
    nedohral() {
      zprava('Zápas nedohrán, bez odměny', 3);
    },
    rada: () =>
      'Míč vedeš tělem, ' +
      (mysl() ? 'podrž mezerník a pusť' : 'podrž Střelu a pusť') +
      ', čím déle, tím větší rána. ' +
      (mysl() ? 'E' : 'Tlačítko Konec') +
      ' končí.',
    krok(dt) {
      pau -= dt;
      rad_ = Math.max(0, rad_ - dt);
      if (pau <= 0) t -= dt;
      // nabíjení střely: poslední síla platí ještě chvilku, než míč doběhne k noze
      if (kl.Space) this.s = Math.min(1, (this.s || 0) + dt * 1.5);
      else if (this.s) {
        this.pal = Math.max(0.15, this.s);
        this.pt = 0.35;
        this.s = 0;
      }
      if ((this.pt = (this.pt || 0) - dt) < 0) this.pal = 0;
      $('sila').hidden = !this.s;
      if (this.s) {
        $('sila').style.setProperty('--v', this.s * 100 + '%');
        $('sila').style.setProperty('--c', '72%');
      }
      let [u, v] = zHr(h.px, h.pz);
      const u1 = clamp(u, -HR.l + 0.4, HR.l - 0.4),
        v1 = clamp(v, -HR.w, HR.w);
      if (u1 != u || v1 != v) {
        u = u1;
        v = v1;
        [h.px, h.pz] = doHr(u, v);
      }
      const [c, n] = vpred(h.pr),
        fu = c * HR.a[0] + n * HR.a[1],
        fv = -c * HR.a[1] + n * HR.a[0],
        D = Math.hypot(b.u - u, b.v - v);
      this.cd = (this.cd || 0) - dt;
      if (pau <= 0) {
        if (D < 1.7 && this.pal && this.cd <= 0) {
          // míří se tělem, hra jen trochu pomůže; přepálená střela jde nad
          const sp = this.pal,
            gu = HR.l - u,
            gv = clamp(v + (fu > 0.2 ? (fv / fu) * (HR.l - u) : 0), -1.35, 1.35) - v,
            l = Math.hypot(gu, gv),
            x = fu * 0.62 + (gu / l) * 0.38,
            y = fv * 0.62 + (gv / l) * 0.38;
          const F = 10 + sp * 11;
          kop(x * F, y * F, 0.8 + sp * 2.6 + (sp > 0.93 ? 2.2 : 0));
          this.pal = 0;
          this.cd = 0.6;
        } else if (D < 0.85 && b.y < 0.8 && this.cd <= 0) {
          const s = Math.max(1.2, h.v * 1.22);
          b.U = fu * s + (u + fu * 0.6 - b.u) * 4;
          b.V = fv * s + (v + fv * 0.6 - b.v) * 4;
        }
        const pol = hraci.filter(p => !p.gol),
          nej = T =>
            pol.filter(p => p.tym == T).sort((p, q) => Math.hypot(p.u - b.u, p.v - b.v) - Math.hypot(q.u - b.u, q.v - b.v))[0],
          N = [nej(1), nej(-1)];
        hraci.forEach((p, i) => {
          let tu,
            tv,
            s = 3.7;
          if (p.gol) {
            tu = p.tym * -19.6;
            tv = clamp(b.v * 0.35, -1.3, 1.3);
            s = 3.4;
            // letí střela: po krátké reakci skočí tam, kudy míč projde
            const vb = -p.tym * b.U,
              T = vb > 3 ? (HR.l + p.tym * b.u) / vb : 9;
            if (T < 1) {
              p.re = (p.re || 0) + dt;
              if (p.re > 0.2) {
                tv = clamp(b.v + b.V * T, -1.6, 1.6);
                s = 5.4;
                if (Math.abs(tv - p.v) > 0.35 && T < 0.6) p.sk = 0.5;
              }
            } else p.re = 0;
            p.sk = Math.max(0, (p.sk || 0) - dt);
          } else if (N.includes(p) && !(p.tym == 1 && D < 2)) {
            tu = b.u - p.tym * 0.35;
            tv = b.v;
            s = p.tym == 1 ? 3.6 : 4.4 + Math.max(0, Math.min(3, sk[0] - sk[1])) * 0.35;
          } else {
            tu = clamp(b.u + p.tym * (p.tym == 1 ? 6 : -6), -15, 15);
            tv = (i % 2 ? 1 : -1) * 5 + b.v * 0.2;
          }
          const du = tu - p.u,
            dv = tv - p.v,
            l = Math.hypot(du, dv),
            k = Math.min(s, l * 3) / (l || 1);
          p.U += (du * k - p.U) * Math.min(1, dt * 5);
          p.V += (dv * k - p.V) * Math.min(1, dt * 5);
          for (const q of hraci)
            if (q !== p) {
              const a = p.u - q.u,
                e = p.v - q.v,
                r = Math.hypot(a, e);
              if (r < 0.8 && r > 0.01) {
                p.u += (a / r) * (0.8 - r) * 0.5;
                p.v += (e / r) * (0.8 - r) * 0.5;
              }
            }
          p.u += p.U * dt;
          p.v += p.V * dt;
          const pu = p.u - u,
            pv = p.v - v,
            pr = Math.hypot(pu, pv) || 0.01;
          if (pr < 0.75) {
            p.u = u + (pu / pr) * 0.75;
            p.v = v + (pv / pr) * 0.75;
          }
          p.cd -= dt;
          if (p.cd <= 0 && b.y < 1.6 && Math.hypot(p.u - b.u, p.v - b.v) < (p.gol ? 0.95 : 0.75)) {
            p.cd = 0.55;
            const g = p.tym * HR.l - p.u,
              gl = Math.abs(g);
            if (p.gol) {
              // prudkou střelu neudrží vždycky
              if (Math.random() < clamp(1.35 - Math.hypot(b.U, b.V) * 0.043, 0.35, 0.9)) {
                kop(p.tym * nah(8, 12), nah(-7, 7), 2.5);
                if (p.tym < 0) zprava('Brankář to má', 1);
              } else p.cd = 0.9;
            } else if (gl < (p.tym == 1 ? 9 : 12)) kop(p.tym * nah(10, 14), ((nah(-2.2, 2.2) - p.v) / gl) * 12, nah(0.3, 2.5));
            else if (Math.random() < 0.25) {
              const w = p.tym == 1 ? { u, v } : pol.find(q => q.tym == p.tym && q !== p);
              kop((w.u - p.u) * 1.4, (w.v - p.v) * 1.4);
            } else {
              b.U = p.tym * 5;
              b.V = -p.v * 0.25 + nah(-1.5, 1.5);
            }
          }
        });
        b.Y -= 9.8 * dt;
        b.u += b.U * dt;
        b.v += b.V * dt;
        b.y += b.Y * dt;
        if (b.y < 0.11) {
          b.y = 0.11;
          b.Y = b.Y < -1.2 ? -b.Y * 0.5 : 0;
        }
        const f = Math.exp(-dt * (b.y < 0.2 ? 0.75 : 0.1));
        b.U *= f;
        b.V *= f;
        if (Math.abs(b.v) > HR.w + 0.3) {
          b.v = Math.sign(b.v) * (HR.w + 0.3);
          b.V *= -0.7;
        }
        if (Math.abs(b.u) > HR.l) {
          if (Math.abs(b.v) < 1.5 && b.y < 2) {
            const g = b.u > 0 ? 0 : 1;
            sk[g]++;
            zv(g ? 'bum' : 'cil', 9);
            zprava(g ? 'Gól soupeře' : ['GÓÓÓL!', 'Pod víko! GÓÓL!', 'Je tam! GÓL!'][(Math.random() * 3) | 0], 2);
            if (!g) h.tres = 0.25;
            rad_ = 1.5;
            this.kdo = g ? -1 : 1;
            roz();
          } else {
            b.u = Math.sign(b.u) * HR.l;
            b.U *= -0.7;
          }
        }
      }
      for (const p of hraci) {
        const [x, z] = doHr(p.u, p.v),
          s = Math.hypot(p.U, p.V);
        p.f += dt * krokFaze(s, p.am || 0.5, s > 3 ? 1 : 0, p.m * p.scale.x);
        p.am = (p.am || 0) + ((s > 0.4 ? 1 : 0) - (p.am || 0)) * Math.min(1, dt * 8);
        p.position.set(x, vyska(x, z) + 0.05, z);
        if (s > 0.4) p.rotation.y = Math.atan2(-(p.U * HR.a[1] + p.V * HR.a[0]), p.U * HR.a[0] - p.V * HR.a[1]);
        const slavi = rad_ > 0 && p.tym === this.kdo && !p.gol,
          sk = p.gol ? (p.sm = (p.sm || 0) + ((p.sk > 0 ? 1 : 0) - (p.sm || 0)) * Math.min(1, dt * 12)) : 0;
        if (p.gol && s < 0.4) p.rotation.y = Math.atan2(-(m.position.z - z), m.position.x - x);
        // robinzonáda: naklopí se za míčem
        const bo = Math.sign(p.V || 1) * Math.sign(HR.a[0] * Math.cos(p.rotation.y) - HR.a[1] * Math.sin(p.rotation.y));
        p.rotation.order = 'YXZ';
        p.rotation.x = sk * 0.95 * bo;
        if (sk > 0.05) p.position.y += sk * 0.25;
        if (slavi) p.position.y += Math.abs(Math.sin(rad_ * 9)) * 0.2;
        p.hyb(p.f, slavi || sk > 0.3 ? 2 : p.am, s > 3 ? 1 : 0);
      }
      const [x, z] = doHr(b.u, b.v);
      m.position.set(x, vyska(x, z) + b.y + 0.05, z);
      m.rotation.z -= b.U * dt * 6;
      m.rotation.x += b.V * dt * 6;
      this.stav = sk.join(':') + ', ' + Math.ceil(t) + ' s';
      if (t <= 0) {
        const w = sk[0] > sk[1];
        konecAkt(
          'Fotbálek ' +
            sk.join(':') +
            (w ? ', výhra!' : sk[0] == sk[1] ? ', remíza.' : ', prohra.') +
            zapisRekord('fotbal', sk[0]) +
            odmena(sk[0] * 30 + (w ? 150 : 0), 'fotbálek'),
        );
      }
    },
  });
  this_ = hra.akt;
}
let this_;
// ---- co jde udělat na místě
function bodBlizko() {
  const h = hra,
    x = h.px,
    z = h.pz;
  if (dum) return rdBod();
  if (h.mise?.z) return null;
  const B = [
    [...KRAMB, 2.6, 'nakoupit v Potravinách', kram, 1],
    [...ZMRB, 1.6, 'koupit zmrzlinu', zmrzlinar, 1],
    h.mise
      ? [...HOSP, 3, jsemDite() ? 'na kofolu na Radnici' : 'na pivko na Radnici', hospoda, 1]
      : [...RADV, 1.4, 'vejít do Radnice', rdVstup, 1],
  ];
  if (!h.mise) for (const id in HALY) B.push([HALY[id].dv[0], HALY[id].dv[1], 1.4, HALY[id].vstup, () => haVstup(id), 1]);
  if (!h.mise)
    B.push(
      ...HOUPZ.map((q, i) => [
        HOUPX + 1.3,
        q,
        0.7,
        ['na houpačku', 'na druhou houpačku', 'na třetí houpačku'][i],
        () => dt_(() => houpani(i)),
        1,
      ]),
      [81.3, -57.4, 0.8, 'na skluzavku', () => dt_(sklouznout), 1],
      ...PRUZ.map((q, i) => [q[0], q[1], 0.8, i ? 'na pejska' : 'na koníka', () => dt_(() => pruzina(i)), 1]),
      [87.1, -53.2, 2, 'na kolotoč', () => dt_(kolotoc), 1],
      [91, -56, 2.2, 'hrát s dětmi na babu', () => dt_(baba), 1],
    );
  let o = null,
    m = 1;
  for (const b of B) {
    const d = k2(x, z, b[0], b[1]) / b[2];
    if (d < m) {
      m = d;
      o = b;
    }
  }
  if (o || h.mise) return o;
  if (
    uvPoly(
      [
        [69.5, -194],
        [88.5, -191.5],
        [83.5, -157.5],
        [64.8, -159.8],
      ],
      x,
      z,
    )
  )
    return [0, 0, 0, 'zahrát si basket na Leťáku', basket, 1];
  if (naTenisu(x, z)) return [0, 0, 0, 'zahrát si tenis', tenisNabidka, 1];
  if (naChlumu(x, z)) return [0, 0, 0, 'zahrát si fotbálek na Chlumu', () => fotbal(HRCH), 1];
  const [u, v] = zHr(x, z);
  // jen uvnitř sítě, jinak by hra přenesla dovnitř i toho, kdo jde kolem
  return Math.abs(u) < HR.l + 1.5 && Math.abs(v) < HR.w + 1.3
    ? [0, 0, 0, 'zahrát si fotbálek na Leťáku', () => fotbal(), 1]
    : null;
}
const dt_ = f => {
  const h = hra;
  if (h.prom > 0.05) return zprava(rod('Pil', 'Pila') + ' jsi. K dětem až ' + rod('střízlivý.', 'střízlivá.'));
  if (h.kouri > 0) return zprava('Nejdřív típni cigáro');
  f();
};
function kamDal(i) {
  const h = hra,
    [, , x, z] = MISTA2[i],
    zr = h.mise ? 'Úkol zrušen. ' : '';
  konecAkt();
  if (dum?.hala) haVen();
  else if (dum) rdVen();
  h.mise = null;
  h.kam = [x, z];
  h.cil = [x, z];
  h.nav = delky(uzel(x, z));
  panel(false);
  zprava(
    zr +
      'Mapka tě vede: ' +
      MISTA2[i][0] +
      (i == 5 ? '. Vjeď tam autem.' : h.au ? '. Vystup z auta a vejdi do kruhu.' : '. Vejdi do kruhu.'),
    4,
  );
}
function kapsa() {
  const h = hra;
  if (jsemDite()) return '';
  return `<div class="ka"><button data-k="v"><b>Panák vodky</b><span>${h.inv.v} v láhvi${mysl() ? ', klávesa V' : ''}</span></button><button data-k="c"><b>${h.kouri > 0 ? 'Típnout' : 'Zapálit si'}</b><span>${pocet(h.inv.c, 'cigareta', 'cigarety', 'cigaret')}${mysl() ? ', klávesa C' : ''}</span></button></div>`;
}
let kourT = 0;
function zabavaKrok(dt, X, Z) {
  const h = hra;
  if (!zab || dt <= 0) return;
  popelniceKrok(dt, X, Z);
  const a = h.akt;
  if (h.kam && k2(X, Z, ...h.kam) < (h.au ? 6 : 2)) {
    h.kam = h.cil = h.nav = null;
  }
  if (k2(X, Z, 90, -56) < 160) {
    for (const g of houp)
      if (!(a?.nazev == 'Houpačka')) {
        g.v += (-4.4 * Math.sin(g.a) - g.v * 0.35) * dt;
        g.a += g.v * dt;
      }
    for (const g of houp) g.rotation.z = g.a;
    kolo_.v *= Math.exp(-dt * 0.12);
    kolo_.rotation.y += kolo_.v * dt;
    const spi = hodina() > 20.4 || hodina() < 7.5;
    parkKrok(dt, h, spi);
    deti.forEach((p, i) => {
      const rez = a?.baba ? null : diteRezim(p, i, dt);
      p.visible = rez !== false;
      if (!p.visible) return;
      const x0 = p.x,
        z0 = p.z;
      for (const q of deti)
        if (q !== p) {
          const e = k2(p.x, p.z, q.x, q.z) || 0.01;
          if (e < 0.55) {
            const k = Math.min(0.55 - e, dt * 2) / e,
              x = p.x + (p.x - q.x) * k,
              z = p.z + (p.z - q.z) * k;
            if (diteVolno(x, z)) {
              p.x = x;
              p.z = z;
            }
          }
        }
      p.t = (p.t || 0) - dt;
      let tx = p.tx ?? p.x,
        tz = p.tz ?? p.z,
        s = 1.9;
      const d = k2(p.x, p.z, X, Z);
      if (a?.baba && !p.chyt) {
        s = 4.7 + i * 0.3;
        if (d < 8) {
          const u = diteUtek(p, X, Z, dt);
          if (u) [tx, tz] = u;
          else s = 0;
        }
      } else if (h.prom > 0.05 && !h.au && d < 10 && !a) {
        s = 4;
        p.t = 0.5;
        const u = diteUtek(p, X, Z, dt);
        if (u) [tx, tz] = u;
        else s = 0;
      } else if (p.t <= 0) {
        p.t = nah(2, 6);
        const w = nah(0, 6.28),
          r = nah(1, 7);
        // chvíli běhají po trávě, chvíli stojí u prolézaček
        [p.tx, p.tz] =
          Math.random() < 0.45 ? HRAJ[(Math.random() * HRAJ.length) | 0] : [90 + Math.cos(w) * r, -56 + Math.sin(w) * r];
        [tx, tz] = [p.tx, p.tz];
        s = i % 2 ? 3.2 : 1.7;
      }
      if (rez) [tx, tz, s] = rez;
      if (p.chyt) s = 0;
      const uh = diteAuto(p);
      if (uh) [tx, tz, s] = uh;
      // kdo se o někoho zastaví, tomu se nohy nepohnou
      let v = diteKrok(p, tx, tz, s, dt, !!rez || !!uh);
      v = Math.min(v, (k2(p.x, p.z, x0, z0) / dt) * 1.15);
      if (v < 0.6) v = 0;
      if (!v && rez && rez[3] !== null) p.r += uhel(rez[3] - p.r) * Math.min(1, dt * 3);
      p.am += ((v ? 1 : 0) - p.am) * Math.min(1, dt * 8);
      p.be = (p.be || 0) + (clamp((v - 1.9) / 3.2, 0, 1) - (p.be || 0)) * Math.min(1, dt * 7);
      p.f += dt * krokFaze(v, p.am, p.be, p.m * p.scale.x);
      p.position.set(p.x, vyska(p.x, p.z) + (p.chyt ? Math.abs(Math.sin(h.dech * 5 + i)) * 0.18 : 0), p.z);
      p.rotation.y = p.r;
      geKrok(p, dt);
      p.hyb(p.f, p.am, p.be, 0, p.ge?.t > 0 ? p.ge : null);
    });
  }
  if (!h.au && uDeti()) {
    if (h.kouri > 0) {
      h.kouri = 0;
      zprava('U dětí se nekouří, típnuto');
    }
    if (h.prom > 0.05 && !h.odm) {
      h.odm = 1;
      zprava('Děti od tebe radši odešly. Přijď ' + rod('střízlivý.', 'střízlivá.'), 4);
    }
  } else h.odm = 0;
  if ((h.ukl = (h.ukl || 0) + dt) > 2) {
    h.ukl = 0;
    ulozInv();
  }
  // alkohol vyprchává, cigáro kouří
  h.dech = (h.dech || 0) + (h.au ? dt : 0);
  h.prom = Math.max(0, h.prom - dt * 0.0035);
  h.sil = Math.max(0, h.sil - dt);
  h.babT = Math.max(0, (h.babT || 0) - dt);
  h.toc = Math.max(0, (h.toc || 0) - dt);
  if (h.kouri > 0) {
    h.kouri -= dt;
    if ((kourT -= dt) < 0) {
      kourT = nah(0.8, 1.6);
      const s = kour.find(s => s.t > 1);
      if (s && !h.au) {
        const [c, n] = vpred(h.pr);
        s.t = 0.25;
        s.position.set(h.px + c * 0.25, vyska(h.px, h.pz) + 1.6, h.pz + n * 0.25);
        s.material.color.set(0xd9dadb);
      }
    }
  }
  if (a?.krok) {
    a.krok(dt);
  } else zonaKrok(X, Z);
}
