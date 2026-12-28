// ---------- výrobní haly zevnitř: společný základ pro cihelnu, montáž kol a sklad ----------
// Hala má vlastní scénu, postaví se až při prvním vstupu. Místní souřadnice: x 0..W, z 0..D, dveře jsou ve stěně z = D.
// Fotky zevnitř řepovských hal se nenašly, vybavení je typické pro takový provoz.
// HALY[id]: dv dveře venku (střed kruhu, směr ven ze stěny), zak číslo zakázky, postav() vrátí místnost pro dum.
const HALY = {},
  haP = {}; // postavené haly
const HA_ORANZ = '#e8641e',
  HA_ZLUT = '#e9b51c',
  HA_OCEL = '#8d979c',
  HA_TMA = '#2b3136',
  HA_CIHLA = '#c4633a';
const haOsa = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const HA_G = {
  k: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
  v: new THREE.CylinderGeometry(1, 1, 1, 14).toNonIndexed(),
  u: new THREE.CylinderGeometry(1, 1, 1, 7).toNonIndexed(),
  s: new THREE.SphereGeometry(1, 14, 8).toNonIndexed(),
  pul: new THREE.SphereGeometry(1, 14, 6, 0, 6.2832, 0, Math.PI / 2).toNonIndexed(),
};
// stavebnice: tvary se sbírají do košů podle materiálu, každý koš je jedna síť
function haStavba() {
  const K = {},
    stiny = [],
    M = new THREE.Matrix4(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    N = new THREE.Vector3(),
    S = {
      K,
      stiny,
      // koš, tvar, barva, střed, rozměr, natočení [x, y, z]
      d(kam, g, b, x, y, z, sx, sy, sz, r) {
        const o = (K[kam] ??= { p: [], n: [], c: [], u: [] }),
          G_ = typeof g == 'string' ? HA_G[g] : g,
          P = G_.attributes.position,
          n = G_.attributes.normal,
          c = barva(b);
        M.compose(
          new THREE.Vector3(x, y, z),
          new THREE.Quaternion().setFromEuler(r ? E.set(...r) : E.set(0, 0, 0)),
          new THREE.Vector3(sx, sy, sz),
        );
        const nm = new THREE.Matrix3().getNormalMatrix(M);
        for (let i = 0; i < P.count; i++) {
          V.fromBufferAttribute(P, i).applyMatrix4(M);
          N.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
          o.p.push(V.x, V.y, V.z);
          o.n.push(N.x, N.y, N.z);
          // u země a zespodu je tma, místo počítaných stínů
          const t = kam == 's' ? 1 : (1 - 0.36 * Math.exp(-Math.max(0, V.y) / 0.45)) * (N.y < -0.5 ? 0.62 : 1);
          o.c.push(c.r * t, c.g * t, c.b * t);
          Math.abs(N.y) > 0.7 ? o.u.push(V.x, V.z) : o.u.push(Math.abs(N.x) > 0.7 ? V.z : V.x, V.y);
        }
        // věc na zemi dostane měkký stín do podlahy
        if (!r && y - sy / 2 < 0.3 && sx > 0.12 && sz > 0.12 && sy > 0.1) {
          const e = g == 'k' ? 0.5 : 1;
          stiny.push([x - sx * e, z - sz * e, x + sx * e, z + sz * e, Math.min(1, 0.35 + sy * 0.4)]);
        }
        return S;
      },
      k: (b, x, y, z, sx, sy, sz, r) => S.d('h', 'k', b, x, y, z, sx, sy, sz, r),
      // válec svislý, podél x a podél z
      v: (b, x, y, z, r, v) => S.d('h', r > 0.12 ? 'v' : 'u', b, x, y, z, r, v, r),
      vx: (b, x, y, z, r, v) => S.d('h', r > 0.12 ? 'v' : 'u', b, x, y, z, r, v, r, [0, 0, Math.PI / 2]),
      vz: (b, x, y, z, r, v) => S.d('h', r > 0.12 ? 'v' : 'u', b, x, y, z, r, v, r, [Math.PI / 2, 0, 0]),
      sv: (b, x, y, z, sx, sy, sz, r) => S.d('s', 'k', b, x, y, z, sx, sy, sz, r),
      // nosník mezi dvěma body
      tyc(b, p, q, a, c = a) {
        const u = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
          l = u.length(),
          e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(haOsa.y, u.normalize()));
        return S.d('h', 'k', b, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, a, l, c, [e.x, e.y, e.z]);
      },
      paleta(x, z, sx = 1.2, sz = 0.9, y = 0) {
        for (const a of [-1, 0, 1]) {
          S.k('#8a6a45', x, y + 0.05, z + a * (sz / 2 - 0.06), sx, 0.1, 0.1);
          S.k('#a98656', x + a * (sx / 2 - 0.07), y + 0.12, z, 0.13, 0.03, sz);
        }
        for (let i = 0; i < 5; i++)
          S.k(i % 2 ? '#b08d5c' : '#a07d4f', x - sx / 2 + (sx * (i + 0.5)) / 5, y + 0.145, z, sx / 5 - 0.03, 0.022, sz);
      },
      // stoh cihel: boky s rýhami, vršek s dutinami
      stoh(x, y, z, sx, sy, sz, b = HA_CIHLA) {
        S.d('c', 'k', b, x, y + sy / 2, z, sx, sy, sz);
        S.d('d', HA_DESKA, b, x, y + sy + 0.004, z, sx, 1, sz);
      },
      hotovo(kam, mapy = {}) {
        for (const k in K) {
          const o = K[k],
            g = geo(o.p, { uv: o.u, col: o.c, no: o.n }),
            m =
              k == 's'
                ? new THREE.MeshBasicMaterial({ vertexColors: true })
                : new THREE.MeshLambertMaterial({ vertexColors: true, map: mapy[k] || null });
          if (k == 's') m.color.setScalar(1.6);
          kam.add(new THREE.Mesh(g, m));
        }
        return kam;
      },
    };
  return S;
}
const HA_DESKA = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).toNonIndexed();
// ---- textury kreslené v kódu
const haTex = {};
const haT = (n, f) => (haTex[n] ??= f());
function haOpak(t, a, b) {
  t.repeat.set(1 / a, 1 / b);
  return t;
}
// dva krát dva bloky na metr krát půl metru
const haCihlyBok = () =>
    haT('bok', () =>
      haOpak(
        platno(256, 128, (c, W, H) => {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++) {
              const x = i * 128,
                y = j * 64,
                s = [250, 226, 236, 214][i * 2 + j];
              c.fillStyle = `rgb(${s},${s},${s})`;
              c.fillRect(x, y, 128, 64);
              for (let k = 0; k < 15; k++) {
                c.fillStyle = 'rgba(60,20,5,.26)';
                c.fillRect(x + 5 + k * 8.2, y, 2.4, 64);
              }
              c.fillStyle = 'rgba(255,240,220,.25)';
              c.fillRect(x, y + 1, 128, 3);
              c.fillStyle = 'rgba(25,8,2,.72)';
              c.fillRect(x, y + 61, 128, 3);
              c.fillRect(x + 125, y, 3, 64);
            }
        }),
        1,
        0.5,
      ),
    ),
  haDutiny = (c, x, y, w, h) => {
    for (let r = 0; r < 5; r++)
      for (let k = 0; k < 6; k++) {
        c.fillStyle = 'rgba(40,12,3,.82)';
        c.fillRect(x + w * (0.05 + k * 0.155) + (r % 2) * w * 0.02, y + h * (0.08 + r * 0.175), w * 0.115, h * 0.11);
      }
  },
  haCihlyVrch = () =>
    haT('vrch', () =>
      haOpak(
        platno(256, 128, (c, W, H) => {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++) {
              const s = [246, 228, 236, 218][i + j * 2];
              c.fillStyle = `rgb(${s},${s},${s})`;
              c.fillRect(i * 128, j * 64, 128, 64);
              haDutiny(c, i * 128, j * 64, 128, 64);
              c.strokeStyle = 'rgba(25,8,2,.7)';
              c.lineWidth = 3;
              c.strokeRect(i * 128, j * 64, 128, 64);
            }
        }),
        1,
        0.5,
      ),
    ),
  haZdivo = () =>
    haT('zdivo', () =>
      platno(256, 256, (c, W) => {
        c.fillStyle = '#8d857b';
        c.fillRect(0, 0, W, W);
        for (let r = 0; r < 8; r++)
          for (let k = -1; k < 4; k++) {
            const s = 205 + ((r * 31 + k * 57 + 99) % 50);
            c.fillStyle = `rgb(${s},${s - 4},${s - 9})`;
            c.fillRect(k * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
          }
      }),
    );
// pás dopravníku: žebra, posouvá se offsetem
const haPasTex = () =>
  platno(64, 64, (c, W) => {
    c.fillStyle = '#3d4246';
    c.fillRect(0, 0, W, W);
    c.fillStyle = '#54595d';
    c.fillRect(0, 0, 5, W);
    c.fillStyle = '#2c3033';
    c.fillRect(5, 0, 4, W);
    for (let i = 0; i < 30; i++) {
      c.fillStyle = i % 2 ? 'rgba(190,110,70,.12)' : 'rgba(0,0,0,.12)';
      c.fillRect((i * 23) % 60, (i * 41) % 60, 5, 3);
    }
  });
// plochý obraz do haly; W, H je rozlišení plátna, zare svítí
function haObraz(G_, w, h, x, y, z, ry, W, H, f, zare) {
  const t = platno(W, H, f),
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      zare
        ? new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(zare, zare, zare) })
        : new THREE.MeshLambertMaterial({ map: t }),
    );
  m.position.set(x, y, z);
  m.rotation.y = ry;
  G_.add(m);
  return m;
}
const haCedule = (G_, t, x, y, z, ry, w = 2, b = '#1d4f86', p = '#ffffff') =>
  haObraz(G_, w, w * 0.25, x, y, z, ry, 512, 128, (c, W, H) => {
    c.fillStyle = b;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = p;
    c.lineWidth = 6;
    c.strokeRect(8, 8, W - 16, H - 16);
    c.fillStyle = p;
    c.font = '800 62px Overpass, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(t, W / 2, H / 2 + 4, W - 44);
  });
// víc cedulí v jedné síti a jednom plátně; řádek: text, x, y, z, natočení, šířka, podklad, písmo
function haCedule_(G_, L) {
  const n = Math.ceil(L.length / 2),
    p = [],
    u = [],
    t = platno(1024, n * 128, c =>
      L.forEach(([s, , , , , , b = '#1d4f86', f = '#ffffff'], i) => {
        const x = (i % 2) * 512,
          y = (i >> 1) * 128;
        c.fillStyle = b;
        c.fillRect(x, y, 512, 128);
        c.strokeStyle = f;
        c.lineWidth = 6;
        c.strokeRect(x + 8, y + 8, 496, 112);
        c.fillStyle = f;
        c.font = '800 56px Overpass, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(s, x + 256, y + 68, 468);
      }),
    );
  L.forEach(([, x, y, z, r, w], i) => {
    const a = (Math.cos(r) * w) / 2,
      b = (-Math.sin(r) * w) / 2,
      h = w / 8,
      U = (i % 2) / 2,
      V = 1 - (i >> 1) / n;
    for (const [s, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      p.push(x + a * s, y + h * q, z + b * s);
      u.push(U + (s + 1) / 4, V + (q - 1) / 2 / n);
    }
  }); // prettier-ignore
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.computeVertexNormals();
  G_.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t })));
}
// ---- plášť haly: podlaha se stíny strojů, panelové stěny, sloupy, vazníky a světlíky
// o: W, D, H, svetliky [z středů pásů], beton, stena, car(c, m) nakreslí značení podlahy (m = bodů na metr)
function haPlast(G_, S, o) {
  const { W, D, H } = o,
    m = Math.min(44, 2048 / W);
  const pod = platno(Math.round(W * m), Math.round(D * m), (c, w, h) => {
    c.fillStyle = o.beton || '#a39d94';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,250,240,.05)' : 'rgba(35,28,20,.05)';
      const r = 6 + ((i * 7) % 46);
      c.beginPath();
      c.ellipse((i * 397) % w, (i * 211) % h, r, r * 0.6, i, 0, 7);
      c.fill();
    }
    // dilatační spáry po šesti metrech, mastné fleky a stopy pneumatik
    c.strokeStyle = 'rgba(45,38,30,.45)';
    c.lineWidth = 1.6;
    for (let x = 6; x < W; x += 6) (c.beginPath(), c.moveTo(x * m, 0), c.lineTo(x * m, h), c.stroke());
    for (let z = 6; z < D; z += 6) (c.beginPath(), c.moveTo(0, z * m), c.lineTo(w, z * m), c.stroke());
    for (let i = 0; i < 22; i++) {
      const x = (i * 613) % w,
        y = (i * 367) % h,
        r = 10 + ((i * 17) % 34),
        g = c.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(38,30,24,.32)');
      g.addColorStop(1, 'rgba(38,30,24,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.strokeStyle = 'rgba(30,26,24,.10)';
    c.lineWidth = 0.16 * m;
    for (let i = 0; i < 9; i++) {
      const y = ((i * 0.137 + 0.08) % 1) * h;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(w * 0.3, y + 40 - i * 9, w * 0.6, y - 60 + i * 13, w, y + 25);
      c.stroke();
    }
    o.car?.(c, m);
    // světlo ze světlíků na podlaze
    for (const z of o.svetliky || []) {
      const g = c.createLinearGradient(0, (z - 3.4) * m, 0, (z + 3.4) * m);
      g.addColorStop(0, 'rgba(255,248,225,0)');
      g.addColorStop(0.5, 'rgba(255,248,225,.2)');
      g.addColorStop(1, 'rgba(255,248,225,0)');
      c.fillStyle = g;
      c.fillRect(0, (z - 3.4) * m, w, 6.8 * m);
    }
    // měkké stíny všeho, co stojí na zemi
    c.save();
    c.shadowColor = 'rgba(16,10,6,1)';
    c.shadowBlur = 0.42 * m;
    c.shadowOffsetX = 5000;
    for (const [a, b, e, f, v] of S.stiny) {
      c.globalAlpha = 0.62 * v;
      c.fillRect(a * m - 5000, b * m, (e - a) * m, (f - b) * m);
    }
    c.restore();
    c.globalAlpha = 1;
    const st = (x0, y0, x1, y1, a, b, e, f) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(20,14,10,.5)');
      g.addColorStop(1, 'rgba(20,14,10,0)');
      c.fillStyle = g;
      c.fillRect(a, b, e, f);
    };
    st(0, 0, 0, m * 1.6, 0, 0, w, m * 1.6);
    st(0, h, 0, h - m * 1.6, 0, h - m * 1.6, w, m * 1.6);
    st(0, 0, m * 1.6, 0, 0, 0, m * 1.6, h);
    st(w, 0, w - m * 1.6, 0, w - m * 1.6, 0, m * 1.6, h);
  });
  pod.anisotropy = 4;
  G_.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2).translate(W / 2, 0, D / 2),
      new THREE.MeshLambertMaterial({ map: pod }),
    ),
  );
  // stěna: betonový sokl, plechové panely s prolisy, pás oken pod střechou, špína zdola
  const stena = (l, x, z, ry, okna, diry = []) => {
    const t = platno(Math.min(2048, Math.round(l * 40)), 320, (c, w, h) => {
        const q = h / H,
          p = w / l;
        c.fillStyle = o.stena || '#b9bfc0';
        c.fillRect(0, 0, w, h);
        for (let x = 0; x < l; x += 0.25) {
          c.fillStyle = 'rgba(255,255,255,.10)';
          c.fillRect(x * p, 0, 2, h);
          c.fillStyle = 'rgba(20,28,32,.12)';
          c.fillRect(x * p + 3, 0, 2, h);
        }
        if (okna)
          for (let x = 1; x < l - 1.5; x += 3) {
            const g = c.createLinearGradient(0, (H - 2.3) * 0, 0, h);
            c.fillStyle = '#566066';
            c.fillRect(x * p - 3, h - (H - 0.9) * q - 3, 2.4 * p + 6, 1.3 * q + 6);
            g.addColorStop(0, '#f6fbff');
            g.addColorStop(1, '#c4d6df');
            c.fillStyle = g;
            c.fillRect(x * p, h - (H - 0.9) * q, 2.4 * p, 1.3 * q);
            c.fillStyle = '#6c767b';
            for (const k of [0.8, 1.6]) c.fillRect((x + k) * p - 1.5, h - (H - 0.9) * q, 3, 1.3 * q);
          }
        c.fillStyle = '#8f8a83';
        c.fillRect(0, h - 1.1 * q, w, 1.1 * q);
        c.fillStyle = 'rgba(0,0,0,.35)';
        c.fillRect(0, h - 1.1 * q, w, 2);
        const g = c.createLinearGradient(0, h - 4 * q, 0, h);
        g.addColorStop(0, 'rgba(48,34,22,0)');
        g.addColorStop(1, 'rgba(48,34,22,.42)');
        c.fillStyle = g;
        c.fillRect(0, h - 4 * q, w, 4 * q);
        for (let i = 0; i < l; i++) {
          c.fillStyle = 'rgba(70,48,30,.07)';
          c.fillRect((i * 97) % w, h * 0.25 + ((i * 31) % 60), 3 + (i % 4) * 3, h);
        }
        const r = c.createLinearGradient(0, 0, w, 0),
          e = Math.min(0.3, 2.5 / l);
        r.addColorStop(0, 'rgba(18,14,12,.42)');
        r.addColorStop(e, 'rgba(18,14,12,0)');
        r.addColorStop(1 - e, 'rgba(18,14,12,0)');
        r.addColorStop(1, 'rgba(18,14,12,.42)');
        c.fillStyle = r;
        c.fillRect(0, 0, w, h);
        // otvory vrat: [střed, šířka, výška]
        for (const [a, b, e] of diry) c.clearRect((a - b / 2) * p, h - e * q, b * p, e * q);
      }),
      q = new THREE.Mesh(
        new THREE.PlaneGeometry(l, H),
        new THREE.MeshLambertMaterial({ map: t, alphaTest: diry.length ? 0.5 : 0 }),
      );
    q.position.set(x, H / 2, z);
    q.rotation.y = ry;
    G_.add(q);
  };
  stena(W, W / 2, 0, 0, 1);
  stena(W, W / 2, D, Math.PI, 1);
  stena(D, 0, D / 2, Math.PI / 2, o.boky);
  stena(D, W, D / 2, -Math.PI / 2, o.boky, o.vrata);
  // střecha: trapézový plech
  const pl = haOpak(
    platno(64, 64, c => {
      c.fillStyle = '#cfd3d3';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#9aa0a1';
      c.fillRect(0, 0, 20, 64);
      c.fillStyle = '#e4e7e6';
      c.fillRect(20, 0, 6, 64);
    }),
    0.4,
    0.4,
  );
  const str = new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2).translate(W / 2, H, D / 2),
    P = str.attributes.position;
  for (let i = 0; i < P.count; i++) str.attributes.uv.setXY(i, P.getX(i), P.getZ(i));
  G_.add(new THREE.Mesh(str, new THREE.MeshLambertMaterial({ map: pl, color: barva('#e6ebee'), emissive: barva('#3b4145') })));
  // sloupy a příhradové vazníky po šesti metrech
  const OC = o.ocel || '#5f7f93',
    v = 1.15,
    y1 = H - 0.12,
    y0 = y1 - v;
  for (let x = 3; x < W; x += 6) {
    for (const z of [0.2, D - 0.2]) {
      S.k(OC, x, H / 2, z, 0.1, H, 0.32);
      for (const a of [-0.13, 0.13]) S.k(OC, x, H / 2, z + a, 0.28, H, 0.045);
      if (z > 1) continue;
    }
    S.k(OC, x, y1, D / 2, 0.16, 0.13, D);
    S.k(OC, x, y0, D / 2, 0.14, 0.12, D);
    const n = Math.round(D / 1.5);
    for (let i = 0; i < n; i++) {
      const a = (i * D) / n,
        b = ((i + 1) * D) / n;
      S.tyc(OC, [x, i % 2 ? y1 : y0, a], [x, i % 2 ? y0 : y1, b], 0.07);
    }
  }
  for (let z = 1.5; z < D; z += 3) S.k('#6d7a80', W / 2, H - 0.05, z, W, 0.1, 0.09);
  // světlíky: svítící pásy s příčkami
  for (const z of o.svetliky || []) {
    S.sv('#e9f4ff', W / 2, H - 0.035, z, W - 2, 0.02, 1.7);
    for (let x = 1; x < W; x += 1.5) S.k('#7b858a', x, H - 0.06, z, 0.05, 0.05, 1.75);
    for (const a of [-0.88, 0.88]) S.k('#8b959a', W / 2, H - 0.09, z + a, W - 2, 0.16, 0.06);
  }
  // průmyslová svítidla na vaznících
  for (let x = 6; x < W - 2; x += 6)
    for (const z of o.lampy || []) {
      S.tyc('#3a3f43', [x, y0, z], [x, y0 - 0.5, z], 0.02);
      S.v('#474d52', x, y0 - 0.6, z, 0.14, 0.2);
      S.d('h', 'pul', '#d5d9da', x, y0 - 0.82, z, 0.34, 0.2, 0.34);
      S.d('s', 'v', '#fff3d6', x, y0 - 0.83, z, 0.27, 0.015, 0.27);
    }
  // dveře ven a svítící cedulka
  const [dx] = o.dvere;
  haObraz(G_, 1.5, 2.3, dx, 1.15, D - 0.03, Math.PI, 128, 196, (c, w, h) => {
    c.fillStyle = '#3f5a6b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#4e6c7f';
    c.fillRect(9, 9, 52, h - 9);
    c.fillRect(67, 9, 52, h - 9);
    c.fillStyle = '#dfeaf0';
    c.fillRect(20, 26, 30, 50);
    c.fillRect(78, 26, 30, 50);
    c.fillStyle = '#c7ccce';
    c.fillRect(12, 104, 46, 6);
    c.fillRect(70, 104, 46, 6);
  });
  haObraz(
    G_,
    0.9,
    0.34,
    dx,
    2.62,
    D - 0.05,
    Math.PI,
    128,
    48,
    (c, w, h) => {
      c.fillStyle = '#138a4a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.font = '800 26px sans-serif';
      c.textAlign = 'center';
      c.fillText('VÝCHOD', w / 2, 34);
    },
    1.3,
  );
}
// světlo haly, sloupy světla ze světlíků a zrnka prachu
function haSvetlo(sc, G_, o) {
  sc.background = barva(o.pozadi || '#4a4c4c');
  sc.add(new THREE.HemisphereLight(barva(o.nebe || '#eaf1f6'), barva(o.zem || '#7d6c5c'), o.h ?? 0.62));
  const l = new THREE.DirectionalLight(barva('#fff4e0'), o.s ?? 0.55);
  l.position.set(0.45, 1, 0.62);
  sc.add(l);
  const t = platno(64, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,246,222,.75)');
      g.addColorStop(1, 'rgba(255,246,222,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in';
      const k = c.createLinearGradient(0, 0, w, 0);
      k.addColorStop(0, 'rgba(0,0,0,0)');
      k.addColorStop(0.5, 'rgba(0,0,0,1)');
      k.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = k;
      c.fillRect(0, 0, w, h);
    }),
    p = [],
    u = [];
  for (const z of o.svetliky || [])
    for (let x = 4; x < o.W - 2; x += 6) {
      const a = 1.4,
        b = 2.4,
        s = 1.6,
        Y = o.H - 0.2,
        n = 0.4;
      p.push(x - a, Y, z, x - b + s, n, z + 1.2, x + b + s, n, z + 1.2, x - a, Y, z, x + b + s, n, z + 1.2, x + a, Y, z);
      u.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
    }
  const q = new THREE.Mesh(
    geo(p, { uv: u }),
    new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      opacity: o.paprsky ?? 0.1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: 2,
    }),
  );
  q.renderOrder = 4;
  G_.add(q);
  if (!o.prach) return null;
  const n = o.prach,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = Math.random() * o.W;
    a[i * 3 + 1] = Math.random() * (o.H - 1.5) + 0.3;
    a[i * 3 + 2] = Math.random() * o.D;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const bod_ = platno(32, 32, c => {
      const k = c.createRadialGradient(16, 16, 1, 16, 16, 15);
      k.addColorStop(0, 'rgba(255,238,210,.9)');
      k.addColorStop(1, 'rgba(255,238,210,0)');
      c.fillStyle = k;
      c.fillRect(0, 0, 32, 32);
    }),
    b = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        map: bod_,
        size: 0.055,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  b.frustumCulled = false;
  b.renderOrder = 5;
  G_.add(b);
  return b;
}
function haPrach(b, dt, W) {
  const a = b.geometry.attributes.position,
    A = a.array;
  for (let i = 0; i < A.length; i += 3) {
    A[i] += dt * (0.12 + (i % 7) * 0.02);
    A[i + 1] += dt * 0.05 * Math.sin(svetT * 0.4 + i);
    if (A[i] > W) A[i] = 0;
  }
  a.needsUpdate = true;
}
// ---- lidé v hale: přilba a reflexní vesta
function haClovek(G_, typ, x, z, r, o = {}) {
  const p = postava(typ, o.mikina || 'vesta' + (o.vesta || '#f07a12'), o.kalhoty || '#2b3a55', VLAS[typ % 5], PLET[typ % 4]);
  if (!o.bez) avSloz(p.children[0], { t: typ, h: 5, d: o.prilba || HA_ZLUT, l: VLAS[typ % 5] }, 1);
  p.position.set(x, 0, z);
  p.rotation.y = r;
  p.r0 = r;
  p.cesta = o.cesta;
  p.ci = 0;
  p.cek = 2 + Math.random() * 4;
  G_.add(p);
  return p;
}
// chodí po své trase, nebo pracují na místě; k hráči otočí hlavu
function haLide(d, dt) {
  const h = hra,
    x = h.px - d.ox,
    z = h.pz - d.oz;
  for (const p of d.lidi) {
    geKrok(p, dt);
    // kdo stojí v kameře nebo před ní, toho je líp nevidět, stejně jako venku
    p.visible = !!d.hra || !cloni(p.position.x + d.ox, p.position.z + d.oz, h.px, h.pz);
    const D_ = k2(x, z, p.position.x, p.position.z);
    let v = 0;
    if (p.cesta && (p.cek -= dt) < 0) {
      const [a, b] = p.cesta[p.ci],
        e = k2(a, b, p.position.x, p.position.z);
      if (e < 0.15) {
        p.ci = (p.ci + 1) % p.cesta.length;
        p.cek = 2 + Math.random() * 6;
      } else if (D_ > 1.1 || (x - p.position.x) * (a - p.position.x) + (z - p.position.z) * (b - p.position.z) < 0) {
        v = 1.25;
        p.r0 = Math.atan2(-(b - p.position.z), a - p.position.x);
        p.position.x += ((a - p.position.x) / e) * Math.min(e, v * dt);
        p.position.z += ((b - p.position.z) / e) * Math.min(e, v * dt);
      }
    } else if (!p.cesta && (p.cek -= dt) < 0) {
      p.cek = 4 + Math.random() * 9;
      p.ge = { k: 'tlesk', T: 1.3, t: 0 };
    }
    p.rotation.y += uhel(p.r0 - p.rotation.y) * Math.min(1, dt * 7);
    const u = uhel(Math.atan2(-(z - p.position.z), x - p.position.x) - p.rotation.y),
      c = D_ < 3.5 && Math.abs(u) < 1.9 ? clamp(u, -1.1, 1.1) : 0;
    p.hl = (p.hl || 0) + (c - (p.hl || 0)) * Math.min(1, dt * 4);
    p.am = (p.am || 0) + ((v ? 0.8 : 0) - (p.am || 0)) * Math.min(1, dt * 8);
    p.f = (p.f || 0) + dt * krokFaze(v, v ? 0.8 : 0, 0, p.m);
    p.hyb(p.f, p.sedi ? -1 : p.am, hlava(0, p.hl), Math.sin((h.dech || 0) * 1.5 + p.s), p.ge);
  }
}
// ---- vysokozdvižný vozík: tělo, zvedací rám a vidle zvlášť; vpřed je +x
function haVozik(b = HA_ORANZ) {
  const G_ = new THREE.Group(),
    S = haStavba(),
    T = HA_TMA;
  // podvozek, protizávaží, kapota
  S.k(T, 0, 0.32, 0, 1.75, 0.22, 0.86);
  S.k(b, -0.62, 0.62, 0, 0.66, 0.56, 1.06);
  S.d('h', 'v', b, -0.94, 0.62, 0, 0.18, 0.56, 0.52);
  S.k(b, 0.06, 0.55, 0, 0.8, 0.26, 1.02);
  S.k(b, 0.62, 0.46, 0, 0.42, 0.34, 1.0);
  S.k('#1a1d20', -0.62, 0.915, 0, 0.5, 0.04, 0.8);
  S.k('#f2efe6', -0.62, 0.66, 0.535, 0.5, 0.1, 0.01);
  S.k('#f2efe6', -0.62, 0.66, -0.535, 0.5, 0.1, 0.01);
  // sedačka, volant, přístrojová deska
  S.k('#1c1f22', -0.3, 0.98, 0, 0.46, 0.12, 0.48);
  S.k('#1c1f22', -0.55, 1.22, 0, 0.12, 0.5, 0.46);
  S.k(T, 0.5, 0.82, 0, 0.14, 0.44, 0.7);
  S.tyc('#22262a', [0.44, 1.0, 0], [0.26, 1.2, 0], 0.045);
  S.d('h', 'v', '#15181a', 0.25, 1.21, 0, 0.17, 0.025, 0.17, [0, 0, 0.6]);
  // ochranná střecha
  for (const z of [-0.47, 0.47]) {
    S.tyc(T, [-0.82, 0.88, z], [-0.62, 2.12, z], 0.06);
    S.tyc(T, [0.6, 0.6, z], [0.36, 2.12, z], 0.06);
    S.k(T, -0.13, 2.14, z, 1.06, 0.06, 0.06);
  }
  for (let i = 0; i < 6; i++) S.k(T, -0.6 + i * 0.19, 2.15, 0, 0.05, 0.035, 0.94);
  S.v('#ff9a1f', -0.6, 2.24, 0.42, 0.05, 0.12);
  // kola
  const kolo = (x, z, r, w) => {
    S.vz('#17191b', x, r, z, r, w);
    S.vz('#c9ccc8', x, r, z + Math.sign(z) * (w / 2 + 0.004), r * 0.56, 0.02);
    S.vz('#6d7478', x, r, z + Math.sign(z) * (w / 2 + 0.012), r * 0.2, 0.03);
  };
  for (const z of [-0.47, 0.47]) (kolo(0.52, z, 0.32, 0.22), kolo(-0.64, z, 0.26, 0.18));
  // rám
  for (const z of [-0.33, 0.33]) S.k('#33393d', 0.93, 1.12, z, 0.12, 2.1, 0.09);
  for (const y of [0.35, 1.2, 2.12]) S.k('#3d4448', 0.93, y, 0, 0.09, 0.09, 0.62);
  S.vz('#9aa3a7', 0.93, 0.9, 0, 0.03, 0.4);
  S.k('#fff6d8', 0.7, 1.85, 0.42, 0.06, 0.1, 0.12);
  S.k('#fff6d8', 0.7, 1.85, -0.42, 0.06, 0.1, 0.12);
  S.hotovo(G_);
  const R = haStavba(),
    V_ = haStavba(),
    ram = new THREE.Group(),
    vid = new THREE.Group();
  for (const z of [-0.25, 0.25]) R.k('#596166', 0.95, 1.12, z, 0.08, 2.05, 0.06);
  R.k('#596166', 0.95, 2.1, 0, 0.07, 0.07, 0.5);
  R.hotovo(ram);
  V_.k('#23272a', 1.03, 0.3, 0, 0.06, 0.42, 0.86);
  for (let i = 0; i < 5; i++) V_.k('#23272a', 1.03, 0.75, -0.4 + i * 0.2, 0.04, 0.55, 0.03);
  V_.k('#23272a', 1.03, 1.02, 0, 0.04, 0.04, 0.86);
  for (const z of [-0.24, 0.24]) {
    V_.k('#3a4044', 1.08, 0.3, z, 0.05, 0.42, 0.12);
    V_.k('#4b5358', 1.6, 0.085, z, 1.08, 0.045, 0.12);
  }
  V_.hotovo(vid);
  G_.add(ram, vid);
  Object.assign(G_, { ram, vid });
  // y: výška vidlí nad zemí
  G_.zdvih = y => {
    vid.position.y = y;
    ram.position.y = Math.max(0, y - 0.9);
  };
  return G_;
}
// ---- více hráčů: v jaké místnosti kdo je (0 venku, 1 Radnice, dál haly)
const HA_KODY = [0, 0, 'cihelna', 'kola', 'regaly', 'sedacky', 'svitky'],
  haKod = () => (!dum ? 0 : dum.hala ? HA_KODY.indexOf(dum.id) : 1);
// kdo ve skladu sedí, řídí vozík; ten jeho se přidá k postavě
function haHost(h) {
  const jede = dum.id == 'regaly' && h.a < -0.5;
  if (jede && !h.g.vozik) {
    const v = (h.g.vozik = haVozik('#c9a21c'));
    v.scale.setScalar(1 / h.g.scale.x);
    v.position.set(0.28 / h.g.scale.x, -0.5 / h.g.scale.x, 0);
    v.zdvih(0.06);
    h.g.add(v);
  }
  if (h.g.vozik) h.g.vozik.visible = jede;
}
// ---- vstup, odchod, pohyb
const haTady = id => dum?.hala && dum.id == id;
function haVstup(id) {
  const h = hra,
    H = HALY[id];
  if (!h || !H || dum) return;
  if (!H.postav) return zprava('Tady je zatím zavřeno');
  mistoUloz();
  if (!haP[id]) {
    haP[id] = H.postav();
    const d = haP[id],
      [x, z] = H.dv;
    Object.assign(d, { id, hala: 1, zak: H.zak, y: vyska(x, z) + 0.05, lidi: d.lidi || [], stoji: [], zidle: [], kdo: [] });
    d.G_.position.set(x - d.start[0], d.y, z - d.start[1]);
    d.ox = d.G_.position.x;
    d.oz = d.G_.position.z;
    haKruh(d);
  }
  dum = haP[id];
  h.px = dum.ox + dum.start[0];
  h.pz = dum.oz + dum.start[1];
  h.pr = h.cr = dum.start[2];
  h.co = h.cp = h.pv = h.vys = h.vy = 0;
  h.sed = h.zam = h.ge = null;
  h.cd = 3.4;
  h.tma = 0.7;
  h.ky = undefined;
  dum.sc.add(pan);
  avatarPan();
  bubL ||= bublina();
  bubL.visible = false;
  mluvi = null;
  dum.sc.add(bubL);
  zv('dvere', 5, h.px, h.pz);
  if (h.mise?.z?.hala == id) h.mise.z.uvnitrStart(h.mise);
  else zprava(H.vitej + (jsemDite() ? H.vitejDite : ''), 6);
}
// kruh na podlaze: kde začíná směna nebo další zastávka exkurze
function haKruh(d) {
  const g = new THREE.Group(),
    m = new THREE.MeshBasicMaterial({ color: 0xff2f9a, transparent: true, opacity: 0.85, depthWrite: false, side: 2 }),
    t = platno(4, 64, (x, w, h) => {
      const q = x.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, 'rgba(255,255,255,0)');
      q.addColorStop(1, 'rgba(255,255,255,.6)');
      x.fillStyle = q;
      x.fillRect(0, 0, w, h);
    });
  g.add(new THREE.Mesh(new THREE.RingGeometry(0.72, 0.86, 40).rotateX(-Math.PI / 2), m));
  g.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 1.6, 32, 1, true).translate(0, 0.8, 0),
      new THREE.MeshBasicMaterial({ map: t, color: barva('#ff2f9a'), transparent: true, side: 2, depthWrite: false }),
    ),
  );
  g.position.y = 0.03;
  g.renderOrder = 3;
  d.G_.add(g);
  d.kruh = g;
}
function haVen() {
  const h = hra,
    d = dum,
    H = HALY[d.id];
  if (h) haZrus();
  dum = null;
  scene.add(pan, bubL);
  if (h) avatarPan();
  bubL.visible = false;
  mluvi = null;
  if (!h) return;
  h.sed = h.ge = null;
  h.zona = H.vstup;
  h.tma = 0.7;
  h.zt = 0; // uvítání z haly venku nepokračuje
  // pár kroků přede dveře, ať se kamera za zády nemačká na zeď
  const [c, n] = vpred(H.dv[2]),
    k = [3, 2, 1, 0].find(k => volno(H.dv[0] + c * k, H.dv[1] + n * k)) || 0;
  h.px = H.dv[0] + c * k;
  h.pz = H.dv[1] + n * k;
  h.pr = h.cr = H.dv[2];
  h.co = h.cp = h.pv = 0;
  h.ky = undefined;
  h.cd = 4;
  pesPostav();
}
// rozdělaná směna skončí bez výplaty
function haZrus() {
  const h = hra,
    d = dum;
  if (d?.hra) haHraKonec();
  if (h.mise?.z?.hala) h.mise = h.cil = h.nav = null;
  if (zakA && zakA !== h.mise) zakUklid();
}
// hra v hale: o má m, krok(dt), kresli(dt), kamera(dt), klavesa(kód), tuk(x), rada(), konec()
function haHraStart(o) {
  const h = hra;
  if (dum.hra) haHraKonec();
  dum.hra = o;
  o.m = h.mise;
  h.v = h.pv = h.vys = h.vy = 0;
  h.ge = h.zam = null;
  h.zt = 0;
  for (const k in kl) delete kl[k];
  kou.pust?.();
  gestaOtevri(false);
  document.body.classList.toggle('tovarna', !o.jizda);
  document.body.classList.toggle('vhale', !!o.jizda);
}
function haHraKonec() {
  const o = dum?.hra,
    h = hra;
  if (!o) return;
  dum.hra = null;
  o.konec?.();
  haTlac();
  document.body.classList.remove('tovarna', 'vhale');
  const [x, z, r] = dum.po;
  h.px = dum.ox + x;
  h.pz = dum.oz + z;
  h.pr = h.cr = r;
  h.cp = h.co = h.pv = 0;
  h.cd = 3;
  h.ge = null;
  h.ky = undefined;
  for (const k in kl) delete kl[k];
}
function haVolno(x, z, r = 0.27) {
  const d = dum;
  x -= d.ox;
  z -= d.oz;
  if (x < 0.55 || z < 0.55 || x > d.W - 0.55 || z > d.D - 0.45) return false;
  for (const [a, b, c, e] of d.pr) if (Math.hypot(x - clamp(x, a, c), z - clamp(z, b, e)) < r) return false;
  for (const p of d.lidi) if (!p.sedi && k2(x, z, p.position.x, p.position.z) < 0.42) return false;
  return true;
}
function haBod() {
  const h = hra,
    d = dum,
    H = HALY[d.id],
    x = h.px - d.ox,
    z = h.pz - d.oz;
  if (d.hra) return null;
  if (k2(x, z, d.dvere[0], d.D - 0.6) < 1.5) return [0, 0, 0, 'ven z haly', rdVen];
  if (h.mise?.z) return null;
  if (d.stan && k2(x, z, ...d.stan) < 1.3)
    return [
      0,
      0,
      0,
      jsemDite() ? 'začít exkurzi' : H.zacit,
      () =>
        zamceno(H.zak) ? zprava('Tahle práce se ' + `odemkne při pověsti ${ODEMK[H.zak]}, máš ${povest()}`, 4) : ukol(H.zak),
    ];
  for (const q of H.zast) if (k2(x, z, q[0], q[1]) < 1.6) return [0, 0, 0, 'co je to: ' + q[2], () => zprava(q[3], 8)];
  return null;
}
function haKrok(dt) {
  const h = hra,
    d = dum;
  h.dech = (h.dech || 0) + dt;
  d.t = (d.t || 0) + dt;
  if (d.hra && d.hra.m !== h.mise) haHraKonec();
  if (zakA && zakA !== h.mise) zakUklid();
  if (d.hra) d.hra.krok(dt);
  else pesKrok(dt);
  if (dum !== d || !hra) return;
  const m = h.mise;
  if (m?.exk) haExkurze(dt, m);
  haLide(d, dt);
  // kruh: směna, zastávka exkurze; hala bez zakázky je jen k prohlídce
  const H_ = HALY[d.id];
  const c = d.hra || (m?.z && !m.exk) ? null : m?.exk && H_.zak ? H_.zast[m.f] : d.stan;
  d.kruh.visible = !!c;
  if (c) {
    d.kruh.position.x = c[0];
    d.kruh.position.z = c[1];
    d.kruh.children[0].material.opacity = 0.6 + 0.3 * Math.sin(d.t * 4);
  }
}
// exkurze: projít všechna stanoviště a u každého se chvíli zastavit
function haExkurze(dt, m) {
  const h = hra,
    Z = HALY[dum.id].zast,
    q = Z[m.f];
  m.t += dt;
  if (m.kon && (m.kon -= dt) <= 0) return hotovo(m, 3, HALY[dum.id].konecDite);
  if (!q || k2(h.px - dum.ox, h.pz - dum.oz, q[0], q[1]) > 1.5) return;
  zv('cil');
  zprava(q[3], 9);
  m.f++;
  if (m.f == Z.length) m.kon = 6;
}
// ---- kamera: za postavou, zeď ani vysoký stroj ji nepustí
function haKamera(dt, X, Z) {
  const h = hra,
    d = dum;
  d.kresli?.(dt);
  if (d.hra?.kamera) return d.hra.kamera(dt, X, Z);
  if (d.kon && !h.mise) d.kon = 0;
  haKamZa(dt, X, Z, h.cr + h.co, 3.5, 1.45);
}
// kamera ve vzdálenosti L za bodem X, Z ve výšce v; překážky v pr mají jako páté číslo výšku
function haKamZa(dt, X, Z, r, L, v, dal = 1.2) {
  const h = hra,
    d = dum,
    [c, n] = vpred(r),
    x = X - d.ox,
    z = Z - d.oz,
    sk = clamp(h.cp, -0.12, 0.95),
    vys = l => v + Math.sin(sk) * l + l * 0.12;
  let w = 0.1;
  for (; w < L; w += 0.12) {
    const a = x - c * w,
      b = z - n * w,
      y = vys(w);
    if (a < 0.35 || b < 0.35 || a > d.W - 0.35 || b > d.D - 0.35) break;
    if (d.pr.some(q => y < (q[4] ?? 2.5) + 0.15 && a > q[0] - 0.22 && a < q[2] + 0.22 && b > q[1] - 0.22 && b < q[3] + 0.22))
      break;
  }
  w = Math.max(0.1, w - 0.12);
  h.cd += (w - h.cd) * (w < h.cd ? 1 : 1 - Math.exp(-dt * 4));
  const t = 1 - clamp(h.cd / 2.2, 0, 1),
    y = Math.min(d.H - 1.6, vys(h.cd) + t * 0.75);
  cam.position.set(
    clamp(X - c * h.cd, d.ox + 0.3, d.ox + d.W - 0.3),
    d.y + Math.max(0.35, y),
    clamp(Z - n * h.cd, d.oz + 0.3, d.oz + d.D - 0.3),
  );
  cam.up.set(0, 1, 0);
  cam.lookAt(X + c * dal, d.y + v - 0.05 - t * 0.5, Z + n * dal);
  haFov(innerWidth < innerHeight ? 72 : 60);
}
function haFov(f) {
  if (Math.abs(cam.fov - f) < 0.2) return;
  cam.fov = f;
  cam.updateProjectionMatrix();
}
// pevný záběr hry; na výšku couvne, aby se vešla šířka s (v metrech)
function haZaber(oko, na, sirka, fov = 46) {
  const d = dum,
    a = new THREE.Vector3(...oko),
    b = new THREE.Vector3(...na),
    l = a.distanceTo(b),
    p = innerWidth / innerHeight,
    potreba = (f, k = 1) => sirka / (2 * l * k * p * Math.tan((f * Math.PI) / 360));
  // nejdřív se rozšíří zorné pole, pak kamera couvne, nejdál ke stěně
  const f = potreba(fov) > 1 ? Math.min(70, (Math.atan(sirka / (2 * l * p)) * 360) / Math.PI) : fov,
    k = Math.max(1, potreba(f));
  a.sub(b).multiplyScalar(k).add(b);
  a.z = Math.min(a.z, d.D - 0.5);
  haFov(f);
  cam.up.set(0, 1, 0);
  cam.position.set(d.ox + a.x, d.y + a.y, d.oz + a.z);
  cam.lookAt(d.ox + b.x, d.y + b.y, d.oz + b.z);
}
// ---- velká tlačítka hry v hale: L vlevo, P vpravo; každé [kód klávesy, popisek, barva, obrázek?]
let haTl = '';
function haTlac(L, P) {
  const e = $('tov'),
    s = L ? JSON.stringify([L, P]) : '';
  if (s === haTl) return;
  haTl = s;
  e.hidden = !L;
  const f = q =>
    q
      .map(
        ([k, t, b, i, kz]) =>
          `<button data-k="${k}" class="${b || ''}" ${i ? `aria-label="${t}"` : ''}>${i ? `<img src="${i}" alt="">` : t}${kz ? `<kbd>${kz}</kbd>` : ''}</button>`,
      )
      .join('');
  e.innerHTML = L ? `<div>${f(L)}</div><div>${f(P)}</div>` : '';
}
// krátká odezva uprostřed obrazu; druh: ok, zle, info
let haHlT = 0;
// hra s velkými tlačítky: práce v hale, nebo vaření v parku
const tovHra = () => dum?.hra || hra?.mise?.va;
function haHlas(t, druh = 'ok', s = 0.9) {
  const e = $('tovh');
  e.textContent = t;
  e.className = druh;
  e.hidden = false;
  haHlT = s;
  if (!klid) {
    e.style.animation = 'none';
    void e.offsetWidth;
    e.style.animation = '';
  }
}
function haHud(dt) {
  // než se hra rozjede, je zadání velké nad tlačítky
  document.body.classList.toggle('zadani', tovHra()?.start > 0);
  if (haHlT > 0 && (haHlT -= dt) <= 0) $('tovh').hidden = true;
  if (!tovHra() && haTl) haTlac();
  if (!tovHra() && !$('tovh').hidden) $('tovh').hidden = true;
}
function haInit() {
  const kl_ = k => tovHra() && $('pan').hidden && !hra.pauza && tovHra().klavesa?.(k);
  $('tov').onpointerdown = e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    e.preventDefault();
    vibTuk();
    kl_(b.dataset.k);
    b.classList.add('on');
    setTimeout(() => b.classList.remove('on'), 120);
  };
  // klávesnicí ovládané tlačítko (Enter, mezerník) hlásí jen click
  $('tov').onclick = e => {
    const b = e.target.closest('[data-k]');
    if (b && !e.detail) kl_(b.dataset.k);
  };
  addEventListener(
    'keydown',
    e => {
      if (!tovHra() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (kl_(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  $('c').addEventListener(
    'pointerdown',
    e => dum?.hra && !hra.pauza && $('pan').hidden && dum.hra.tuk?.(e.clientX / innerWidth, e.clientY / innerHeight),
  );
}
// ---- zakázka v hale: venku dovede ke dveřím, uvnitř spustí hru nebo dětem exkurzi
function haZakazka(id, o) {
  const H = HALY[id],
    z = {
      hala: id,
      get uvod() {
        return dum ? '' : jsemDite() ? H.uvodDite : H.uvod;
      },
      start(m) {
        m.exk = jsemDite();
        m.f = 0;
        if (haTady(id)) z.uvnitrStart(m);
        else cilNa(H.dv[0], H.dv[1], 1.4);
      },
      uvnitrStart(m) {
        bezCile();
        m.t = m.f = 0;
        m.uv = 1;
        m.exk = jsemDite(); // cestou k hale se postava mohla změnit
        if (m.exk) {
          m.cas = 0;
          return zprava('Vítej na exkurzi. Dojdi do růžového kruhu, u každého stroje se dozvíš, co dělá.', 6);
        }
        haHraKonec(); // předchozí směna uklidí dřív, než si nová vezme vybavení
        o.hra(m);
      },
      get smer() {
        return [jsemDite() ? 'Na exkurzi' : 'Do práce', H.jmeno];
      },
      get stav() {
        const m = hra.mise;
        return !m.uv ? H.jmeno : m.exk ? `Exkurze ${Math.min(m.f, H.zast.length)}/${H.zast.length}` : o.stav(m);
      },
      rada() {
        const h = hra,
          m = h.mise;
        if (m.uv) return m.exk ? (H.zast[m.f] ? 'Další zastávka: ' + H.zast[m.f][2] : '') : dum?.hra?.rada?.() || '';
        if (h.au && h.cil && k2(h.x, h.z, ...h.cil) < 45)
          return 'Zaparkuj, vystup (' + (mysl() ? 'E' : 'Vystup') + ') a vejdi dveřmi v kruhu';
        return '';
      },
      krok(dt, X, Z, m) {
        const h = hra;
        m.t = 0;
        if (!h.au && k2(X, Z, H.dv[0], H.dv[1]) < 1.4) haVstup(id);
      },
    };
  ZAK[H.zak] = z;
}
// dveře venku: rám, křídla, stříška a cedule; vše v jedné síti
function haDvereVen() {
  const S = haStavba();
  for (const id in HALY) {
    const [x, z, r] = HALY[id].dv,
      [c, n] = vpred(r),
      // dv leží metr dvacet před stěnou, r míří ven
      X = x - c * HALY[id].od,
      Z = z - n * HALY[id].od,
      y = vyska(x, z),
      d = (g, b, a, v, h, sx, sy, sz) => {
        // a podél stěny, h od stěny ven
        S.d('h', g, b, X - n * a + c * h, y + v, Z + c * a + n * h, sx, sy, sz, [0, r + Math.PI / 2, 0]);
      };
    d('k', '#3c4a53', 0, 1.2, 0.04, 1.9, 2.55, 0.1);
    for (const a of [-0.43, 0.43]) {
      d('k', '#54788e', a, 1.17, 0.1, 0.82, 2.3, 0.05);
      d('k', '#cfe0e8', a, 1.65, 0.13, 0.42, 0.7, 0.02);
      d('k', '#d5d9da', a * 0.24, 1.1, 0.15, 0.04, 0.4, 0.05);
    }
    d('k', '#8b959a', 0, 2.62, 0.5, 2.3, 0.08, 1.0);
    d('k', '#9a958d', 0, 0.03, 0.55, 2.2, 0.08, 1.1);
    d('k', '#ffe9b0', 0, 2.52, 0.55, 0.5, 0.06, 0.14);
  }
  const g = new THREE.Group();
  S.hotovo(g);
  zab.add(g);
}
