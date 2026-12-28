// ---------- navigace: šipky na silnici, ukazatel směru, vyznačená místa, která sama přepnou režim ----------
let sipky,
  kruhy = [];
const ZN2 = ['K', 'R', 'P', 'B', 'F', 'D', 'C', 'M', 'S', 'Z', 'H', 'V', 'P', 'N', 'G'],
  ZN2_N = [
    'Potraviny',
    'Radnice',
    'Na babu',
    'Leťák: basket',
    'Leťák: fotbal',
    'Drift',
    'Cihelna',
    'Montáž kol',
    'Sklad',
    'Zmrzlina',
    'Chlum: fotbal',
    'Výroba sedaček',
    'Preymesser: svitky',
    'Vlaková zastávka',
    'Garáž',
  ],
  nzZ = () => [
    [...KRAMB, 2.6],
    [...RADV, 1.4],
    [91, -56, 2.2],
    [76.6, -175.6, 3],
    [...HR.c, 3],
    [206, -560, 5],
    ...['cihelna', 'kola', 'regaly'].map(i => [HALY[i].dv[0], HALY[i].dv[1], 1.4]),
    [...ZMRB, 1.6],
    [...HRCH.c, 3],
    [...HALY.sedacky.dv.slice(0, 2), 1.4],
    [...HALY.svitky.dv.slice(0, 2), 1.4],
    [...ZASM, 2],
    [garMisto().x, garMisto().z, GAR_R],
    ...HOUPZ.map(z => [HOUPX + 1.3, z, 0.7]),
    [81.3, -57.4, 0.8],
    [87.1, -53.2, 2],
    ...PRUZ.map(q => [q[0], q[1], 0.8]),
  ];
function smerInit() {
  const s = new THREE.Shape();
  [
    [-1.1, -1.2],
    [0.5, 0],
    [-1.1, 1.2],
    [-0.1, 1.2],
    [1.5, 0],
    [-0.1, -1.2],
  ].forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  sipky = new THREE.InstancedMesh(
    new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xff2f9a,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: 2,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -9,
    }),
    9,
  );
  sipky.frustumCulled = false;
  sipky.renderOrder = 3;
  scene.add(sipky);
  nzZ().forEach(([x, z, r], i) => {
    const g = new THREE.Group(),
      m = new THREE.MeshBasicMaterial({
        color: 0xff2f9a,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        side: 2,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -9,
      }),
      q = new THREE.Mesh(new THREE.RingGeometry(r - 0.14, r, 48).rotateX(-Math.PI / 2), m);
    const a = q.geometry.attributes.position;
    for (let k = 0; k < a.count; k++) a.setY(k, vyska(x + a.getX(k), z + a.getZ(k)) - vyska(x, z) + 0.13);
    g.add(q);
    if (i < ZN2_N.length) {
      const t = platno(256, 64, (c, w, h) => {
          c.fillStyle = '#c30f71';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#fff';
          c.font = '800 34px sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(ZN2_N[i], w / 2, h / 2 + 2, w - 14);
        }),
        s = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false }),
        );
      s.scale.set(0.13, 0.0325, 1);
      s.position.y = i == 5 ? 4 : 2.9;
      g.add(s);
      g.cd = s;
    }
    g.position.set(x, vyska(x, z), z);
    g.x = x;
    g.z = z;
    scene.add(g);
    kruhy.push(g);
  });
}
// bod na trase asi m metrů před hráčem
function trasaBody(X, Z) {
  const h = hra;
  if (!h.cil) return null;
  const P = [[X, Z]];
  if (h.nav) {
    let n = uzelR(X, Z);
    const L = [graf.N[n]];
    for (let i = 0; i < 400 && h.nav.p[n] >= 0; i++) {
      n = h.nav.p[n];
      L.push(graf.N[n]);
    }
    if (L.length > 1) {
      const [a, b] = L,
        dx = b[0] - a[0],
        dz = b[1] - a[1];
      if ((X - a[0]) * dx + (Z - a[1]) * dz > 0) L.shift();
    }
    if (k2(X, Z, ...h.cil) > 16 || h.au) P.push(...L);
  }
  const e = P[P.length - 1];
  if (k2(...e, ...h.cil) > 2) P.push([...h.cil]);
  return P;
}
function smerKrok(dt, X, Z) {
  if (!sipky) smerInit();
  const h = hra,
    B = trasaBody(X, Z),
    D3 = new THREE.Object3D(),
    v = !!B && !h.akt;
  sipky.visible = v;
  $('smer').hidden = !v || h.mise?.i == 4;
  kruhy.forEach((g, i) => {
    const d = k2(X, Z, g.x, g.z);
    g.visible = !h.akt && h.mise?.i != 4 && d < (i < ZN2_N.length ? 70 : 25) && !(h.mise && d > 12);
    if (g.visible) {
      g.children[0].material.opacity = 0.55 + 0.3 * Math.sin((h.mapT || 0) * 4);
      if (g.cd) g.cd.visible = d > 5;
    }
  });
  h.mapT = (h.mapT || 0) + dt;
  if (!v) return;
  let s = h.au ? 9 : 3.5,
    kr = h.au ? 6.5 : 3,
    i = 1,
    L = 0,
    cil2 = null;
  const pos = [];
  s += (h.mapT * (h.au ? 5 : 2.5)) % kr;
  let acc = 0;
  for (i = 1; i < B.length && (pos.length < 9 || !cil2); i++) {
    const [a, b] = B[i - 1],
      [c, d] = B[i],
      l = k2(a, b, c, d);
    if (l < 0.01) continue;
    const bod_ = t => [a + ((c - a) * t) / l, b + ((d - b) * t) / l, Math.atan2(-(d - b), c - a)];
    while (pos.length < 9 && s <= acc + l) {
      pos.push(bod_(s - acc));
      s += kr;
    }
    const m = h.au ? 26 : 9;
    if (!cil2 && acc + l >= m) cil2 = bod_(m - acc);
    acc += l;
  }
  for (; i < B.length; i++) acc += k2(...B[i - 1], ...B[i]);
  cil2 ??= h.cil;
  for (let k = 0; k < 9; k++) {
    const p = pos[k];
    if (p) {
      D3.position.set(p[0], vyska(p[0], p[1]) + 0.16, p[1]);
      D3.rotation.set(0, p[2], 0);
      D3.scale.setScalar((h.au ? 1 : 0.45) * (1 - k * 0.05));
    } else D3.scale.setScalar(0);
    D3.updateMatrix();
    sipky.setMatrixAt(k, D3.matrix);
  }
  sipky.instanceMatrix.needsUpdate = true;
  const u = uhel(Math.atan2(-(cil2[1] - Z), cil2[0] - X) - (h.cr + h.co));
  $('smers').style.transform = `rotate(${-u}rad)`;
  const a = Math.abs(u);
  txt('smert', acc > 950 ? (acc / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(5, Math.round(acc / 5) * 5) + ' m');
  const m_ = h.mise,
    zs = m_?.z?.smer,
    j = m_?.i,
    f = m_ ? m_.f + 1 : 0,
    ka = h.kam && MISTA2.find(q => q[2] === h.kam[0]);
  txt(
    'smerp',
    a > 2.3
      ? 'Otoč se'
      : zs
        ? zs[0]
        : j == 0 || j == 1
          ? 'Zastav v kruhu'
          : j == 3
            ? 'Projeď branou'
            : j == 2
              ? 'Než začne výstraha'
              : ka?.[0] == 'Drift'
                ? 'Vjeď na parkoviště'
                : 'Vejdi do kruhu',
  );
  txt(
    'smern',
    zs
      ? zs[1]
      : m_
        ? [
            'Doruč balík ' + f + ' z ' + m_.C.length,
            m_.f ? 'Odvez je na hřiště' : 'Vyzvedni tři lidi',
            'Přejeď koleje',
            'Brána ' + f + ' z ' + m_.C.length,
            '',
          ][j]
        : ka
          ? ka[0]
          : 'Cíl',
  );
}
// vjezd nebo vstup do vyznačeného místa přepne režim sám; znovu až po odchodu
function zonaKrok(X, Z) {
  const h = hra;
  if (h.akt || h.mise || h.let) return;
  if (h.au) {
    if (h.au === moje && garZde(X, Z)) {
      if (h.zona != GAR_T && Math.abs(h.v) < 1) {
        h.zona = GAR_T;
        garaz();
      }
      return;
    }
    const d = uvPoly(DRIFT, X, Z);
    if (!d) {
      if (!naDrift(X, Z)) h.zona = null;
      return;
    }
    if (h.zona != 'drift') {
      h.zona = 'drift';
      // kdo jede podle mapky jinam (třeba k hale), jen projíždí
      if (h.prom <= 0.05 && !(h.kam && !uvPoly(DRIFT, ...h.kam))) driftZde();
    }
    return;
  }
  const b = bodBlizko();
  if (!b) {
    h.zona = null;
    return;
  }
  if (b[3] === h.zona || !b[5]) return;
  h.zona = b[3];
  h.kam = h.cil = h.nav = null;
  b[4]();
}
function driftZde() {
  const h = hra;
  h.kam = null;
  h.mise = { i: 4, C: [0], f: 0, t: 0, cas: 60, L: 0, sp: 0, vyd: 0, bo: 0, ko: 0, zde: 1 };
  h.nav = h.cil = null;
  zprava('Drift! Minuta běží: plyn, zatočit, ruční brzda', 4);
  zv('cil');
}
function driftDo() {
  const h = hra;
  h.akt && konecAkt();
}
// procházka začíná rovnou za postavou, žádný pohled z očí
function prochazka() {
  chodit(true);
  const x = cam.position.x,
    z = cam.position.z,
    r = smerP.y + Math.PI / 2;
  chodit(false);
  hraStart();
  Object.assign(hra, { px: x, pz: z, pr: r, cr: r, cd: 4 });
  panel(false);
  zprava(mysl() ? 'WASD nebo koule vpravo dole, tažením se rozhlížíš' : 'Táhni kouli: nahoru jdeš, do strany zatáčíš', 5);
}
