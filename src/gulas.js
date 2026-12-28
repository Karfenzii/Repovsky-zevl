// ---------- soutěž ve vaření guláše: ohniště v parku, dva soupeři a porota před Radnicí ----------
// Číslo 22 je mimo řadu jako skok (20). Vaří se třemi tlačítky z hal (haTlac), ukazatele kreslí gulKresli do plátna #tovo.
const GUL_I = 22,
  // kotlík hráče visí nad ohništěm z parku, soupeři vaří na louce vedle: x, z, natočení kuchaře ke kotlíku
  GUL_K = [
    [92.8, -91.7, 0.95],
    [93.9, -87.7, -0.2],
    [92.8, -83.4, 0.9],
  ],
  // přísada, kdy ji přidat (v procentech vaření) a co se u toho píše
  GUL_P = [
    ['cibuli', 12, 'Cibule zezlátla'],
    ['maso', 34, 'Maso se zatáhlo'],
    ['papriku', 56, 'Paprika voní'],
    ['brambory', 76, 'Brambory jsou v tom'],
  ],
  // jak daleko od správné chvíle je to ještě přesně, dobře a jak dlouho se dá přidat pozdě
  GUL_OK = [2.5, 6, 11],
  // zelené pole ohně
  GUL_O = [0.38, 0.74],
  // hvězdy za body z 30
  GUL_HV = [15, 21, 26],
  // porota stojí za stolkem před schody Radnice: místa v osách terasy
  GUL_S = [-1.5, 7.6],
  GUL_J = [
    ['Suroviny', 'suroviny ve správnou chvíli'],
    ['Oheň', 'oheň držet v zeleném poli'],
    ['Míchání', 'míchat, než se guláš chytne dna'],
  ],
  gulBody = n => pocet(n, 'bod', 'body', 'bodů'),
  gulKam = (x, z, a, b) => Math.atan2(-(b - z), a - x);
let gulV = null;
UKOLY[GUL_I] = ['Guláš u ohniště', 'Soutěž ve vaření v parku. Tři kotlíky, porota čeká před Radnicí.'];
ODEMK[GUL_I] = 0;
PRIBEH.push(GUL_I);
SEZNAM.push(GUL_I);
// kotlíky, ohně, stolek a lidé; postaví se s první soutěží a pak se jen schovávají
function gulVeci() {
  if (gulV) return gulV;
  const g = new THREE.Group(),
    o = { p: [], c: [] },
    I = new THREE.Matrix4(),
    Y = new THREE.Vector3(0, 1, 0),
    // tyč z bodu do bodu
    tyc = (a, b, r, c) => {
      const A = new THREE.Vector3(...a),
        d = new THREE.Vector3(...b).sub(A),
        l = d.length(),
        M = new THREE.Matrix4().compose(
          A.addScaledVector(d, 0.5),
          new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()),
          new THREE.Vector3(1, 1, 1),
        );
      dil(o, 'u', c, 0, 0, 0, r, l, r, M);
    },
    kot = vecTocena(
      [
        [0, 0],
        [0.16, 0.015],
        [0.27, 0.09],
        [0.31, 0.2],
        [0.29, 0.31],
        [0.32, 0.33],
        [0.3, 0.345],
        [0.27, 0.32],
        [0.28, 0.2],
      ],
      22,
    ).toNonIndexed();
  const mesh = m => {
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  g.hl = [];
  g.ohne = [];
  g.lzice = [];
  GUL_K.forEach(([x, z], i) => {
    const y = vyska(x, z),
      B = new THREE.Matrix4().setPosition(x, y, z);
    for (let k = 0; k < 3; k++) {
      const a = 0.35 + k * 2.094;
      tyc(
        [x + Math.cos(a) * 0.95, y, z + Math.sin(a) * 0.95],
        [x - Math.cos(a) * 0.04, y + 1.75, z - Math.sin(a) * 0.04],
        0.028,
        '#4a4038',
      );
    }
    tyc([x, y + 1.7, z], [x, y + 1.02, z], 0.01, '#2a2d30');
    for (const s of [-1, 1]) tyc([x, y + 1.05, z], [x + s * 0.3, y + 0.82, z], 0.01, '#2a2d30');
    dil(o, kot, '#26292c', 0, 0.5, 0, 1, 1, 1, B);
    // u ohniště kameny už leží, soupeři mají vlastní
    if (i)
      for (let k = 0; k < 9; k++)
        dil(
          o,
          's',
          k % 2 ? '#8f8a82' : '#a19c93',
          Math.cos(k * 0.698) * 0.52,
          0.08,
          Math.sin(k * 0.698) * 0.52,
          0.16,
          0.12,
          0.15,
          B,
        );
    for (let k = 0; k < 4; k++) {
      const a = k * 0.785 + 0.3;
      tyc(
        [x - Math.cos(a) * 0.34, y + 0.1, z - Math.sin(a) * 0.34],
        [x + Math.cos(a) * 0.34, y + 0.18, z + Math.sin(a) * 0.34],
        0.05,
        k % 2 ? '#5b4230' : '#3d2c20',
      );
    }
    // zásoba dřeva
    for (let k = 0; k < 5; k++)
      dil(
        o,
        'k',
        k % 2 ? '#a3876a' : '#7b6148',
        1.25,
        0.07 + (k > 2 ? 0.12 : 0),
        -0.5 + (k % 3) * 0.14 + (k > 2 ? 0.07 : 0),
        0.5,
        0.11,
        0.11,
        B,
      );
  });
  {
    // stolek poroty
    const [x, z] = TERB(...GUL_S),
      y = vyska(x, z),
      B = new THREE.Matrix4().makeRotationY(gulKam(...TERB(0, 0), ...TERB(1, 0))).setPosition(x, y, z);
    dil(o, 'k', '#e9e4d6', 0, 0.76, 0, 2.3, 0.05, 0.7, B);
    dil(o, 'k', '#a8483a', 0, 0.79, 0, 2.32, 0.012, 0.26, B);
    for (const a of [-1, 1]) for (const b of [-0.26, 0.26]) dil(o, 'k', '#6b5440', a * 1.02, 0.37, b, 0.06, 0.74, 0.06, B);
  }
  mesh(
    new THREE.Mesh(
      geo(o.p, { col: o.c, no: o.no }),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: 2 }),
    ),
  );
  const plamen = new THREE.ConeGeometry(0.13, 0.5, 7).translate(0, 0.25, 0),
    zar = [0xff7a1a, 0xffc23c].map(
      c =>
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
    ),
    lz = { p: [], c: [] };
  dil(lz, 'u', '#b98a55', 0, 0.36, 0, 0.016, 0.8, 0.016, I);
  dil(lz, 's', '#a87742', 0, -0.04, 0, 0.05, 0.07, 0.03, I);
  const lzG = geo(lz.p, { col: lz.c, no: lz.no }),
    lzM = new THREE.MeshLambertMaterial({ vertexColors: true });
  GUL_K.forEach(([x, z]) => {
    const y = vyska(x, z),
      p = zar.map((m, k) => {
        const q = new THREE.InstancedMesh(plamen, m, 5);
        q.position.set(x, y + 0.08, z);
        q.k = k;
        q.frustumCulled = false;
        g.add(q);
        return q;
      }),
      h = new THREE.Mesh(
        new THREE.CircleGeometry(0.275, 22).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: barva('#d9b45a'), roughness: 0.35 }),
      ),
      l = new THREE.Mesh(lzG, lzM);
    h.position.set(x, y + 0.76, z);
    l.position.set(x, y + 0.78, z);
    g.add(h, l);
    g.ohne.push(p);
    g.hl.push(h);
    g.lzice.push(l);
  });
  // pára a kouř: obláčky společné všem kotlíkům
  {
    const t = platno(64, 64, (c, w) => {
      const q = c.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2);
      q.addColorStop(0, 'rgba(255,255,255,.6)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = q;
      c.fillRect(0, 0, w, w);
    });
    g.para = GUL_K.flatMap((_, i) =>
      [0, 1, 2].map(k => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }));
        s.i = i;
        s.f = k / 3 + i * 0.13;
        g.add(s);
        return s;
      }),
    );
  }
  const clovek = (...a) => {
    const p = postava(...a);
    g.add(p);
    return p;
  };
  // soupeři a porota jsou vymyšlení, hostinská vypadá jako uvnitř
  g.soup = [clovek(5, '#55703f', '#33424a', '#8d8d88', '#dba98a'), clovek(7, '#6b4a78', '#2b3a55', '#a9a49a', '#e6bc9f')];
  g.porota = [
    clovek(3, '#33455c', '#22262c', '#c49a5c', '#e6bc9f'),
    clovek(2, '#c79a3a', '#5b5148', '#1d1815', '#c98f6e'),
    clovek(1, '#a8483a', '#2b3a55', '#8a5a33', '#e6bc9f'),
  ];
  g.talire = [0, 1, 2].map(i => {
    const q = vec('gulas'),
      [x, z] = TERB(GUL_S[0] + (i - 1) * 0.72, GUL_S[1]);
    q.position.set(x, vyska(...TERB(...GUL_S)) + 0.8, z);
    g.add(q);
    return q;
  });
  scene.add(g);
  kvMat();
  return (gulV = g);
}
// postaví postavu na místo čelem k bodu
function gulStuj(p, x, z, a, b, ge) {
  p.position.set(x, vyska(x, z) + 0.02, z);
  p.rotation.y = gulKam(x, z, a, b);
  p.ge = ge || null;
}
const gulKuch = i => {
  const [x, z, r] = GUL_K[i];
  // kuchař stojí za kotlíkem, čelem ke kameře
  return [x + Math.cos(r) * 0.98, z + Math.sin(r) * 0.98];
};
// pohyb ohňů, páry, vařeček a lidí; m.va je hráčova hra, soupeři vaří podle času
function gulSvet(dt, m) {
  const g = gulV,
    t = (g.t = (g.t || 0) + dt),
    M = new THREE.Matrix4(),
    vari = m.f < 2;
  g.ohne.forEach((L, i) => {
    const sila = i || !m.va?.oh ? (vari ? 0.62 : 0.25) : 0.25 + m.va.oh * 0.9;
    for (const q of L) {
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257 + q.k * 0.6,
          r = k ? 0.17 - q.k * 0.05 : 0,
          v = klid ? 1 : 1 + 0.28 * Math.sin(t * (9 + k) + k * 2 + i) + 0.14 * Math.sin(t * 17 + k),
          w = (1 - q.k * 0.35) * (0.7 + sila * 0.5);
        M.makeScale(w, sila * v * (1.1 - q.k * 0.4), w).setPosition(Math.cos(a) * r, 0, Math.sin(a) * r);
        q.setMatrixAt(k, M);
      }
      q.instanceMatrix.needsUpdate = true;
    }
  });
  for (const s of g.para) {
    const f = (s.f + t * 0.22) % 1,
      [x, z] = GUL_K[s.i],
      spal = !s.i && m.va?.dno > 0.7;
    s.position.set(x + Math.sin(t + s.f * 9) * 0.08 + f * 0.25, vyska(x, z) + 0.85 + f * 1.3, z);
    s.scale.setScalar(0.35 + f * 0.7);
    s.material.color.setScalar(spal ? 0.25 : 1);
    s.material.opacity = (vari ? 0.4 : 0.12) * Math.sin(f * Math.PI) * (spal ? 1.6 : 1);
  }
  g.lzice.forEach((l, i) => {
    const mi = i ? vari : (m.va?.mi || 0) > 0,
      a = mi && !klid ? t * 5.5 + i : (l.a ?? i);
    l.a = a;
    const [x, z] = GUL_K[i];
    l.position.x = x + Math.cos(a) * 0.1;
    l.position.z = z + Math.sin(a) * 0.1;
    l.rotation.set(Math.sin(a) * 0.25 + 0.2, 0, -Math.cos(a) * 0.25 - 0.2);
  });
  for (const p of [...g.soup, ...g.porota]) {
    geKrok(p, dt);
    p.hyb(0, 0, 0, Math.sin(t * 1.6 + p.s), p.ge);
  }
}
const GUL_MICHA = () => ({ k: 'micha', T: 1e9, t: 0 });
// ---- ukazatele: průběh vaření se zelenými poli pro přísady, oheň a dno
function gulKresli(o) {
  const c = $('tovo').getContext('2d'),
    pole = (x, y, w, h, b) => ((c.fillStyle = b), c.fillRect(x, y, w, h)),
    X = p => 14 + p * 7.32;
  c.clearRect(0, 0, 760, 150);
  pole(0, 0, 760, 150, 'rgba(19,36,46,.88)');
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.font = '800 27px Overpass, sans-serif';
  pole(14, 44, 732, 26, '#42525b');
  GUL_P.forEach(([jm, kdy], i) => {
    const hot = i < o.n;
    pole(X(kdy - GUL_OK[1]), 44, 7.32 * GUL_OK[1] * 2, 26, hot ? '#5d6b73' : '#1f7d43');
    pole(X(kdy - GUL_OK[0]), 44, 7.32 * GUL_OK[0] * 2, 26, hot ? '#77858c' : '#57d17f');
    c.fillStyle = hot ? '#9fb0b8' : i == o.n ? '#ffe08a' : '#fff';
    c.fillText(['cibule', 'maso', 'paprika', 'brambory'][i], X(kdy), 24);
  });
  pole(X(o.p) - 4, 36, 8, 42, '#ff2f9a');
  c.textAlign = 'left';
  // oheň a dno
  c.fillStyle = '#fff';
  c.fillText('Oheň', 14, 118);
  pole(92, 104, 264, 28, '#42525b');
  pole(92 + 264 * GUL_O[0], 104, 264 * (GUL_O[1] - GUL_O[0]), 28, '#57d17f');
  pole(92 + 264 * o.oh - 4, 97, 8, 42, '#ff2f9a');
  c.fillStyle = '#fff';
  c.fillText('Dno', 392, 118);
  pole(454, 104, 292, 28, '#42525b');
  pole(454, 104, 292 * Math.min(1, o.dno), 28, o.dno > 0.7 ? '#e2452f' : o.dno > 0.45 ? '#f0c14a' : '#57d17f');
}
// ---- vaření
function gulHra(m) {
  const h = hra,
    o = {
      start: 4,
      p: 0, // průběh vaření v procentech
      n: 0, // kolikátá přísada je na řadě
      oh: 0.6,
      dno: 0,
      mi: 0, // jak dlouho ještě míchá
      sur: [], // body za přísady, nejvýš 10
      brz: 0, // kolikrát chtěl přidat moc brzy
      cas: 0,
      dobre: 0,
      pripal: 0,
      kr: 0,
    };
  const tlac = () => {
    const q = GUL_P[o.n],
      ted = q && Math.abs(o.p - q[1]) <= GUL_OK[1];
    haTlac(
      [
        ['ArrowLeft', 'Přiložit', o.oh < GUL_O[0] ? 'ted' : '', '', '← nebo A'],
        ['ArrowUp', 'Míchat', o.dno > 0.6 ? 'ted' : '', '', '↑ nebo W'],
      ],
      [['ArrowRight', q ? 'Přidat ' + q[0] : 'Dovařit', ted ? 'ted' : 'pak', '', '→ nebo D']],
    );
  };
  const pridej = b => {
    const q = GUL_P[o.n++];
    o.sur.push(b);
    o.dno = Math.min(0.9, o.dno + 0.2);
    gulV.hl[0].material.color.copy(barva(['#d08a3a', '#9a5a34', '#a8321a', '#94300f'][o.n - 1]));
    zv('syci', 6);
    haHlas(b == 10 ? 'Přesně! ' + q[2] : b > 4 ? 'Dobře. ' + q[2] : 'Pozdě! Rychle ' + q[0], b > 4 ? 'ok' : 'zle', 1.3);
  };
  o.klavesa = k => {
    if (k == 'Escape' || k == 'KeyM') return false;
    if (o.start > 0 || m.f != 1) return true;
    if (k == 'ArrowLeft' || k == 'KeyA') {
      o.oh = Math.min(1, o.oh + 0.2);
      zv('dopad', 2);
      if (o.oh > GUL_O[1] + 0.05) haHlas('Moc velký oheň!', 'zle', 0.9);
    } else if (k == 'ArrowUp' || k == 'KeyW') {
      if (o.mi <= 0) o.mi = 1.1;
    } else if (k == 'ArrowRight' || k == 'KeyD') {
      const q = GUL_P[o.n];
      if (!q) return true;
      const d = o.p - q[1];
      if (d < -GUL_OK[1]) {
        o.brz++;
        haHlas('Na ' + q[0] + ' je brzy', 'zle', 0.9);
      } else pridej(Math.abs(d) <= GUL_OK[0] ? 10 : Math.abs(d) <= GUL_OK[1] ? 7 : 4);
    }
    return true;
  };
  o.krok = dt => {
    if (o.start > 0) {
      const b = Math.ceil(o.start);
      o.start -= dt;
      if (Math.ceil(o.start) != b || b == 4) haHlas(b > 1 ? '' + (b - 1) : 'Vař!', 'info', 0.9);
      return;
    }
    const ok = o.oh >= GUL_O[0] && o.oh <= GUL_O[1],
      moc = o.oh > GUL_O[1];
    o.cas += dt;
    if (ok) o.dobre += dt;
    o.p += dt * (ok ? 1.25 : moc ? 1.5 : 0.8);
    o.oh = Math.max(0.05, o.oh - dt * 0.034);
    if (o.mi > 0) {
      o.mi -= dt;
      o.dno = Math.max(0, o.dno - dt * 0.75);
    } else o.dno += dt * (moc ? 0.17 : ok ? 0.085 : 0.045);
    if (o.dno >= 1) {
      o.pripal++;
      o.dno = 0.55;
      zv('bzuk');
      haHlas('Připálilo se! Míchej', 'zle', 1.3);
    }
    const q = GUL_P[o.n];
    if (q && o.p > q[1] + GUL_OK[2]) pridej(1);
    if (o.p >= 100) {
      const om = (a, b) => clamp(Math.round(a), b, 10);
      // každý z poroty hodnotí jednu věc, dohromady 30
      m.body = [om(secti(o.sur) / 4 - o.brz * 0.5, 1), om((o.dobre / o.cas) * 11, 1), om(10 - o.pripal * 3, 1)];
      gulDovareno(m);
    }
  };
  o.kresli = dt => {
    if ((o.kr -= dt) > 0) return;
    o.kr = 0.05;
    tlac();
    gulKresli(o);
  };
  o.kamera = () => {
    // mezi kotlíky je vidět na soupeře, na výšku se couvne
    const [x, z] = GUL_K[0],
      y = vyska(x, z),
      k = innerWidth < innerHeight ? 1.45 : 1;
    gulKamera(x - 2.5 * k, y + 1.55 + 0.5 * k, z - 2.2 * k, x + 0.95, y + 0.85, z + 1.15, innerWidth < innerHeight ? 62 : 52);
  };
  document.body.classList.add('tovarna');
  $('tovo').hidden = false;
  gulV.hl[0].material.color.copy(barva('#d9b45a'));
  h.cil = h.nav = null;
  m.f = 1;
  m.va = o;
  gulZamek(m, 'Guláš', () => (o.start > 0 ? 'Přidávej suroviny v zeleném poli, drž oheň a míchej, ať se nic nepřipálí' : ''));
  return o;
}
function gulKamera(x, y, z, a, b, c, f) {
  cam.up.set(0, 1, 0);
  cam.position.set(x, Math.max(y, vyska(x, z) + 0.7), z);
  cam.lookAt(a, b, c);
  if (Math.abs(cam.fov - f) > 0.2) {
    cam.fov = f;
    cam.updateProjectionMatrix();
  }
}
// po dobu vaření a hodnocení hráč nechodí
function gulZamek(m, nazev, rada) {
  const h = hra;
  h.v = h.pv = h.vys = h.vy = 0;
  h.ge = h.zam = null;
  h.zt = 0;
  for (const k in kl) delete kl[k];
  kou.pust?.();
  gestaOtevri(false);
  h.akt = {
    nazev,
    vl: 1,
    gulas: 1,
    rada,
    get stav() {
      return m.f == 1 ? Math.min(100, Math.floor(m.va.p)) + ' %' : '';
    },
    krok() {},
    // ovladač a dotyk mohou činnost ukončit
    nedohral() {
      if (hra.mise === m) m.f == 3 ? gulKonec(m) : konecUkolu(false, 'Guláš zůstal nedovařený.');
    },
  };
}
function gulOdemkni(m) {
  if (hra?.akt?.gulas) hra.akt = null;
  if (m.va) {
    m.va = null;
    haTlac();
    $('tovh').hidden = $('tovo').hidden = true;
    document.body.classList.remove('tovarna', 'zadani');
    if (hra) hra.ky = undefined;
  }
}
function gulDovareno(m) {
  const g = gulV,
    h = hra;
  gulOdemkni(m);
  m.f = 2;
  m.nese = 1;
  zv('cil');
  const [x, z] = TERB(GUL_S[0], GUL_S[1] + 0.95);
  h.cil = [x, z];
  h.nav = null;
  m.kr = 1.3;
  // kamera nesmí skončit za stěnou přístřešku, proto se dívá trochu stranou
  h.cr = gulKam(0, 0, 3, 3.3);
  h.co = 0;
  for (const p of g.soup) p.ge = null;
  zprava('Dovařeno! Odnes talíř porotě před Radnici', 5);
}
// porota ochutná a řekne body
function gulPorota(m) {
  const h = hra,
    g = gulV;
  m.f = 3;
  m.nese = 0;
  m.ut = 0;
  m.uk = 0;
  h.cil = h.nav = null;
  drzVec('gulas').visible = false;
  g.talire[1].visible = true;
  [h.px, h.pz] = TERB(GUL_S[0], GUL_S[1] + 0.95);
  h.pr = gulKam(h.px, h.pz, ...TERB(...GUL_S));
  for (const p of g.porota) p.ge = { k: 'ji', T: 5.5, t: 0 };
  rekne(g.porota[0], 'Dobrou chuť!');
  m.va = {
    klavesa: k => k != 'Escape' && k != 'KeyM',
    kamera() {
      const k = innerWidth < innerHeight ? 1.5 : 1,
        [a, c] = TERB(GUL_S[0], GUL_S[1] - 0.5),
        [x, z] = TERB(GUL_S[0] - 3 * k, GUL_S[1] + 3 * k),
        y = vyska(a, c);
      gulKamera(x, y + 2.2, z, a, y + 1.05, c, innerWidth < innerHeight ? 62 : 50);
    },
  };
  document.body.classList.add('tovarna');
  gulZamek(m, 'Porota', () => (m.uk ? '' : 'Porota ochutnává'));
}
function gulKonec(m) {
  const b = secti(m.body),
    S = m.soup,
    misto = 1 + S.filter(q => q > b).length,
    hv = GUL_HV.filter(q => b >= q).length,
    r = postup.rek.gulas || 0,
    // za co strhli nejvíc
    s = m.body.indexOf(Math.min(...m.body));
  gulOdemkni(m);
  if (b > r) postup.rek.gulas = b;
  m.vyd = b * 5 + [250, 120, 60][misto - 1];
  hotovo(
    m,
    hv,
    misto +
      '. místo, ' +
      gulBody(b) +
      ' z 30. Soupeři mají ' +
      S.join(' a ') +
      '.' +
      (hv ? (b > r ? ' Nový rekord.' : ' Rekord ' + r + '.') : ' Na hvězdu je potřeba ' + GUL_HV[0] + '.') +
      (m.body[s] < 9 ? ' Příště hlavně ' + GUL_J[s][1] + '.' : ''),
  );
}
ZAK[GUL_I] = {
  uvod: 'Dojdi k ohništi v parku, kotlík už visí.',
  od: [95, -60],
  start(m) {
    const g = gulVeci(),
      h = hra;
    g.visible = true;
    m.C = [0, 0, 0];
    m.soup = [17 + ((Math.random() * 6) | 0), 19 + ((Math.random() * 7) | 0)];
    g.soup.forEach((p, i) => gulStuj(p, ...gulKuch(i + 1), GUL_K[i + 1][0], GUL_K[i + 1][1], GUL_MICHA()));
    g.porota.forEach((p, i) => gulStuj(p, ...TERB(GUL_S[0] + (i - 1) * 0.75, GUL_S[1] - 0.85), ...TERB(GUL_S[0], GUL_S[1] + 6)));
    g.talire.forEach(q => (q.visible = false));
    // kdo přišel až k ohništi, začne hned
    if (h.au || k2(h.px, h.pz, ...GUL_K[0]) > 3) {
      const [x, z] = gulKuch(0);
      cilNa(x, z, 1.2);
      if (!h.au && k2(h.px, h.pz, x, z) < 45) h.nav = null;
    }
  },
  get smer() {
    return hra.mise.f ? ['Dones guláš', 'Porota před Radnicí'] : ['K ohništi', 'Kotlík v parku'];
  },
  get stav() {
    return hra.mise.f ? 'Guláš pro porotu' : 'Guláš u ohniště';
  },
  rada() {
    const h = hra,
      m = h.mise;
    if (h.au)
      return h.cil && k2(h.x, h.z, ...h.cil) < 45 ? 'Zaparkuj, vystup' + (mysl() ? ' (E)' : '') + ' a dojdi do kruhu' : '';
    return m.f == 2 ? 'Dones talíř ke stolku před Radnicí' : m.t < RADA_T ? 'Dojdi do růžového kruhu u ohniště v parku' : '';
  },
  krok(dt, X, Z, m) {
    const h = hra,
      g = gulV;
    gulSvet(dt, m);
    if (m.f == 0) {
      if (h.au || h.vys > 0.02 || (h.cil && k2(X, Z, ...h.cil) > 1.2)) return;
      gulHra(m);
      return;
    }
    if (m.f == 1) {
      const o = m.va,
        [x, z] = gulKuch(0);
      h.px += (x - h.px) * Math.min(1, dt * 8);
      h.pz += (z - h.pz) * Math.min(1, dt * 8);
      h.pr = gulKam(x, z, ...GUL_K[0]);
      h.dech = (h.dech || 0) + dt;
      m.ge ??= GUL_MICHA();
      if (o.mi > 0) m.ge.t += dt;
      pan.hyb(0, 0, 0, Math.sin(h.dech * 1.7), m.ge);
      pan.position.set(h.px, vyska(h.px, h.pz), h.pz);
      pan.rotation.set(0, h.pr, 0);
      o.krok(dt);
      if (o.p > 20 && !m.fan) {
        m.fan = 1;
        rekne(g.soup[0], 'Do toho! Fandím ti!');
      }
      if (m.va === o) o.kresli(dt);
      return;
    }
    if (m.f == 2) {
      const q = drzVec('gulas');
      q.visible = !h.au;
      if (!h.au) doRuky(pan, q, 'gulas');
      // soupeři a jejich talíře se přesunou, až na ně hráč nevidí
      if (!m.pres && k2(X, Z, ...GUL_K[1]) > 16) {
        m.pres = 1;
        g.soup.forEach((p, i) => gulStuj(p, ...TERB(GUL_S[0] + (i ? 2 : -1.9), GUL_S[1] - 0.7), ...TERB(...GUL_S)));
        g.talire[0].visible = g.talire[2].visible = true;
      }
      if (!h.au && h.cil && k2(X, Z, ...h.cil) < 1.3) gulPorota(m);
      return;
    }
    m.ut += dt;
    h.v = 0;
    h.dech = (h.dech || 0) + dt;
    pan.hyb(0, 0, 0, Math.sin(h.dech * 1.7), null);
    pan.position.set(h.px, vyska(h.px, h.pz), h.pz);
    pan.rotation.set(0, h.pr, 0);
    if (m.uk < 3 && m.ut > 2 + m.uk * 1.7) {
      const b = m.body[m.uk];
      haHlas(GUL_J[m.uk][0] + ': ' + b + ' z 10', b > 6 ? 'ok' : b > 3 ? 'info' : 'zle', 1.5);
      if (b > 6) g.porota[m.uk].ge = { k: 'tlesk', T: 2.4, t: 0 };
      zv('klik');
      m.uk++;
    }
    if (m.ut > 7.6) gulKonec(m);
  },
  konec(m) {
    gulOdemkni(m);
    if (pan.drz?.gulas) pan.drz.gulas.visible = false;
    if (mluvi && gulV && [...gulV.soup, ...gulV.porota].includes(mluvi)) mluvT = 0;
    if (gulV) gulV.visible = false;
  },
  rek: () => (postup.rek.gulas ? ' Rekord ' + postup.rek.gulas + ' z 30.' : ''),
};
// pozvánka u ohniště; sama se nespustí, kdo jde jen tak kolem, má pokoj
const gulBod = () => [...gulKuch(0), 1.5, 'uvařit guláš do soutěže', () => ukol(GUL_I)];
