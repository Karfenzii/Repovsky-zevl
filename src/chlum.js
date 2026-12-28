// ---------- fotbalové hřiště na Chlumu: lajny, branky, kabiny, střídačky, tabule; fotbálek přípravky na malé branky ----------
// Rozměry z ortofota (ČÚZK, CC BY 4.0), vzhled podle fotek od obyvatele (jen předloha pro oči); nápisy na bannerech jsou vymyšlené.
// Místní osy: u podél hřiště ke kabinám (jihovýchod), v napříč k lesu se střídačkami.

// právě hrané malé hřiště: Leťák, při zápase nahoře se přepne
const HR = { c: [47.2, -186], a: [0.986, 0.166], l: 20.6, w: 9.6 };
const CHL = { c: [-174.75, 572], a: [0.699, 0.715], l: 46.5, w: 25.6 },
  chB = (u, v) => [CHL.c[0] + CHL.a[0] * u - CHL.a[1] * v, CHL.c[1] + CHL.a[1] * u + CHL.a[0] * v],
  // malé hřiště napříč před velkou brankou, jako při zápasech přípravky
  HRL = { ...HR },
  HRCH = { c: chB(20, 0), a: [-0.715, 0.699], l: 20.6, w: 9.6 };
function chlumData() {
  // zděná část kabin, zbytek je krytá terasa
  D.domy[294][4] = [[56.8, -20.5], [62, -20.5], [62, -4.5], [56.8, -4.5]].flatMap(q => chB(...q)); // prettier-ignore
  const uv = (x, z) => {
    const a = x - CHL.c[0],
      b = z - CHL.c[1];
    return [a * CHL.a[0] + b * CHL.a[1], -a * CHL.a[1] + b * CHL.a[0]];
  };
  const pryc = q => {
    const [u, v] = uv(q[0], q[1]);
    return (Math.abs(u) < 52 && Math.abs(v) < 30.5) || (u > 50 && u < 65 && v > -23 && v < 18);
  };
  D.kere = D.kere.filter(q => !pryc(q));
  for (const q of D.stromy)
    if (pryc(q)) {
      const [u, v] = uv(q[0], q[1]);
      [q[0], q[1]] = Math.abs(v) > 22 ? chB(u, Math.sign(v) * 34) : chB(Math.sign(u) * 56, v);
    }
  // pletivo podél lesa, mezera u střídaček
  const plot = (u0, v0, u1, v1) => {
    const n = Math.round(Math.hypot(u1 - u0, v1 - v0) / 2.5);
    for (let i = 0; i < n; i++) {
      const [x0, z0] = chB(u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n),
        [x1, z1] = chB(u0 + ((u1 - u0) * (i + 1)) / n, v0 + ((v1 - v0) * (i + 1)) / n);
      D.ploty.push(['N', 0, x0, vyskaT(x0, z0), z0, x1, vyskaT(x1, z1), z1, { b: '#3f6b57' }]);
    }
  };
  plot(-48, 31, 34, 31);
  // les začíná hned za pletivem
  for (let i = 0; i < 46; i++) {
    const [x, z] = chB(-47 + (i % 23) * 4.2 + ((i * 5) % 7) * 0.4, 34.5 + (i > 22 ? 5.5 : 0) + ((i * 3) % 5) * 0.8);
    D.stromy.push([x, z, 12 + ((i * 7) % 6) * 1.3, 2.7, [0x4f6b3a, 0x5c7842, 0x466335][i % 3]]);
  }
}
function chlum(o) {
  const na = (u, v, r = 0) => {
      const [x, z] = chB(u, v);
      return new THREE.Matrix4().makeRotationY(Math.atan2(-CHL.a[1], CHL.a[0]) + r).setPosition(x, vyska(x, z), z);
    },
    d = (M, g, b, ...a) => dil(o, g, b, ...a, M),
    MO = '#2456a6',
    ZL = '#e3bd2a',
    BL = '#efeee9',
    V = new THREE.Vector3();
  // ---- lajny
  {
    const p = [],
      car = (a, b, w = 0.06) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.max(1, Math.round(L / 2)),
          nu = (-(b[1] - a[1]) / L) * w,
          nv = ((b[0] - a[0]) / L) * w,
          q = (t, s) => {
            const [x, z] = chB(a[0] + (b[0] - a[0]) * t + nu * s, a[1] + (b[1] - a[1]) * t + nv * s);
            return [x, vyska(x, z) + 0.05, z];
          };
        for (let i = 0; i < n; i++) {
          const [A, B, C, E] = [q(i / n, -1), q((i + 1) / n, -1), q((i + 1) / n, 1), q(i / n, 1)];
          p.push(...A, ...C, ...B, ...A, ...E, ...C);
        }
      },
      ob = (a, b, c, e) => (car([a, b], [c, b]), car([c, b], [c, e]), car([c, e], [a, e]), car([a, e], [a, b])),
      kr = (u, v, r, f0, f1) => {
        const n = Math.round(((f1 - f0) * r) / 1.1);
        for (let i = 0; i < n; i++) {
          const [f, g] = [f0 + ((f1 - f0) * i) / n, f0 + ((f1 - f0) * (i + 1)) / n];
          car([u + Math.cos(f) * r, v + Math.sin(f) * r], [u + Math.cos(g) * r, v + Math.sin(g) * r]);
        }
      },
      { l, w } = CHL;
    ob(-l, -w, l, w);
    car([0, -w], [0, w]);
    kr(0, 0, 9.15, 0, 6.2832);
    kr(0, 0, 0.16, 0, 6.2832);
    for (const s of [-1, 1]) {
      ob(s * l, -20.15, s * (l - 16.5), 20.15);
      ob(s * l, -9.15, s * (l - 5.5), 9.15);
      kr(s * (l - 11), 0, 0.14, 0, 6.2832);
      const f = Math.acos(5.5 / 9.15);
      kr(s * (l - 11), 0, 9.15, (s > 0 ? Math.PI : 0) - f, (s > 0 ? Math.PI : 0) + f);
      for (const e of [-1, 1]) {
        const m = Math.atan2(-e, -s);
        kr(s * l, e * w, 1, m - 0.785, m + 0.785);
        const K = na(s * l, e * w);
        d(K, 'v', '#e8d23a', 0, 0.75, 0, 0.02, 1.5, 0.02);
        d(K, 'k', '#d8432e', 0.18, 1.35, 0, 0.36, 0.26, 0.02);
      }
    }
    // malé hřiště vyznačené kloboučky
    const m = new THREE.Mesh(
      geo(p),
      new THREE.MeshLambertMaterial({
        color: barva('#eef0ea'),
        side: 2,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -6,
      }),
    );
    m.receiveShadow = true;
    scene.add(m);
  }
  // ---- sítě: jedna průhledná textura, barvu dává vrchol
  const N = { p: [], u: [], c: [] },
    sit = (A, k, b) => {
      const B = barva(b),
        a = V.set(A[1][0] - A[0][0], A[1][1] - A[0][1], A[1][2] - A[0][2]).length() / k,
        e = V.set(A[3][0] - A[0][0], A[3][1] - A[0][1], A[3][2] - A[0][2]).length() / k;
      for (const i of [0, 1, 2, 0, 2, 3]) {
        N.p.push(...A[i]);
        N.u.push(...[[0, 0], [a, 0], [a, e], [0, e]][i]); // prettier-ignore
        N.c.push(B.r, B.g, B.b);
      }
    },
    branka = (M, W, H, h1, h2, b1, b2, t) => {
      // ústí v rovině x = 0, síť dozadu (+x)
      const q = (x, y, z) => V.set(x, y, z).applyMatrix4(M).toArray(),
        w = W / 2;
      for (const s of [-1, 1]) {
        d(M, 'v', BL, 0, H / 2, s * w, t, H, t);
        const a = q(0, 0, s * w),
          b = q(0, H, s * w),
          c = q(h1, H, s * w),
          e = q(h2, 0, s * w);
        sit([a, e, c, b], 1.92, s < 0 ? b1 : b2);
        d(M, 'k', '#c9ccd0', h1 / 2, H, s * w, h1, t * 0.8, t * 0.8);
        d(M, 'k', '#c9ccd0', h2 / 2, 0.03, s * w, h2, t * 0.8, t * 0.8);
      }
      d(M, 'k', BL, 0, H, 0, t * 2, t * 2, W + t * 2);
      d(M, 'k', '#c9ccd0', h2, 0.03, 0, t, t, W);
      for (const [a, b, k] of [[-w, 0, b1], [0, w, b2]]) {
        sit([q(h2, 0, a), q(h2, 0, b), q(h1, H, b), q(h1, H, a)], 1.92, k);
        sit([q(h1, H, a), q(h1, H, b), q(0, H, b), q(0, H, a)], 1.92, k);
      } // prettier-ignore
    };
  for (const s of [-1, 1]) {
    const M = na(s * CHL.l, 0, s > 0 ? 0 : Math.PI);
    branka(M, 7.32, 2.44, 0.8, 1.9, '#e8d79a', '#3f74c4', 0.06);
    for (const z of [-3.66, 3.66]) {
      V.set(0, 0, z).applyMatrix4(M);
      navesK.push([V.x, V.z, 0.12]);
    }
    const [A, B] = [V.set(1.9, 0, -3.66).applyMatrix4(M).toArray(), V.set(1.9, 0, 3.66).applyMatrix4(M).toArray()];
    plotPridej(A[0], A[2], B[0], B[2], 9);
    // malé branky
    const [x, z] = [HRCH.c[0] + HRCH.a[0] * s * (HRCH.l + 0.1), HRCH.c[1] + HRCH.a[1] * s * (HRCH.l + 0.1)];
    branka(
      new THREE.Matrix4().makeRotationY(Math.atan2(-HRCH.a[1] * s, HRCH.a[0] * s)).setPosition(x, vyska(x, z), z),
      3,
      2,
      0.6,
      1.2,
      '#e9ebe8',
      '#e9ebe8',
      0.045,
    );
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const b = ['#e2622a', '#2f8fd0', '#eef0ea'][i % 3],
        K = na(20 + s * 9.9, -18 + i * 6);
      d(K, new THREE.ConeGeometry(0.13, 0.06, 10).toNonIndexed(), b, 0, 0.05, 0, 1, 1, 1);
    }
  for (const [u, v] of [[8.5, -20], [31.5, -20], [31.5, 20], [8.5, 20]]) {
    d(na(u, v), new THREE.ConeGeometry(0.14, 0.5, 12).toNonIndexed(), '#e2532a', 0, 0.28, 0, 1, 1, 1);
    d(na(u, v), 'k', '#d14722', 0, 0.03, 0, 0.36, 0.05, 0.36);
  } // prettier-ignore
  // ---- vysoká síť za brankou: střídavě modré a žluté sloupy
  {
    const T = i => [53.2, -10.5 + i * 3.8];
    for (let i = 0; i < 8; i++) {
      const M = na(...T(i));
      d(M, 'v', i % 2 ? ZL : MO, 0, 4, 0, 0.055, 8, 0.055);
      V.set(0, 0, 0).applyMatrix4(M);
      navesK.push([V.x, V.z, 0.15]);
      if (!i) continue;
      const A = V.set(0, 0, 0)
          .applyMatrix4(na(...T(i - 1)))
          .toArray(),
        B = V.set(0, 0, 0).applyMatrix4(M).toArray(),
        n = (Q, y) => [Q[0], Q[1] + y, Q[2]];
      sit([n(A, 2.6), n(B, 2.6), n(B, 7.9), n(A, 7.9)], 3.2, '#aeb9b4');
    }
  }
  // ---- kabiny: bílá zeď s modrým lemem, hnědá střecha, krytá terasa
  {
    const M = na(59.4, -12.5),
      Z = '#eceae4';
    d(M, 'k', Z, 0, 1.2, 0, 5.2, 3.4, 16);
    d(M, 'k', MO, -2.62, 2.78, 0, 0.06, 0.24, 16.1);
    d(M, 'k', '#b9b5aa', -2.62, 0.05, 0, 0.06, 0.5, 16);
    // plochá střecha přesahuje k hřišti a pokračuje nad terasou
    const S = M.clone().multiply(new THREE.Matrix4().makeRotationZ(-0.045).setPosition(-1.05, 3.12, 3.1));
    d(S, 'k', '#6d3a30', 0, 0, 0, 7.1, 0.12, 22.6);
    d(S, 'k', MO, -3.55, -0.02, 0, 0.06, 0.22, 22.6);
    for (let i = 0; i < 9; i++) d(S, 'k', '#7a4438', 0, 0.07, -10.8 + i * 2.7, 7.1, 0.03, 0.06);
    for (const z of [-6.4, -2.6, 1.4]) {
      d(M, 'k', MO, -2.63, 1.65, z, 0.05, 1.12, 1.5);
      d(M, 'k', '#3c4c58', -2.65, 1.65, z, 0.05, 0.98, 1.36);
      for (let i = 1; i < 6; i++) d(M, 'k', MO, -2.69, 1.65, z - 0.68 + i * 0.227, 0.03, 0.98, 0.025);
      for (const y of [1.35, 1.95]) d(M, 'k', MO, -2.69, y, z, 0.03, 0.025, 1.36);
    }
    for (const z of [4.4, 6.6]) {
      d(M, 'k', MO, -2.63, 1.05, z, 0.05, 2.05, 1);
      d(M, 'k', '#1d4687', -2.66, 1.05, z, 0.05, 1.9, 0.86);
      d(M, 'v', '#d8dadb', -2.72, 1.05, z + 0.32, 0.03, 0.05, 0.03);
    }
    // terasa: zadní stěna, sloupky, stoly a lavice
    d(M, 'k', Z, 2.5, 1.2, 11, 0.16, 3.4, 6);
    d(M, 'k', Z, 0, 1.2, 14, 5.2, 3.4, 0.16);
    d(M, 'k', '#9b978d', -0.6, 0.03, 11, 6.4, 0.1, 6.2);
    for (const z of [8.6, 11.2, 14]) d(M, 'k', MO, -3.9, 1.4, z, 0.12, 2.9, 0.12);
    for (const z of [9.6, 12.2]) {
      d(M, 'k', '#a06a3a', 0, 0.78, z, 2.2, 0.06, 0.7);
      for (const e of [-0.6, 0.6]) d(M, 'k', '#8d5c32', 0, 0.46, z + e, 2.2, 0.05, 0.28);
      for (const x of [-0.8, 0.8]) d(M, 'k', '#3a4348', x, 0.4, z, 0.07, 0.76, 1.3);
      V.set(0, 0, z).applyMatrix4(M);
      navesK.push([V.x, V.z, 1]);
    }
    // lavička u zdi
    for (const z of [-4.5, -0.5]) {
      d(M, 'k', '#a06a3a', -3.1, 0.45, z, 0.32, 0.05, 1.8);
      for (const e of [-0.7, 0.7]) d(M, 'k', '#5a6166', -3.1, 0.22, z + e, 0.28, 0.44, 0.05);
    }
    const b = (a, e) => {
      V.set(a, 0, e).applyMatrix4(M);
      return [V.x, V.z];
    };
    plotPridej(...b(2.5, 8), ...b(2.5, 14), 9);
    plotPridej(...b(2.5, 14), ...b(-2.6, 14), 9);
  }
  // ---- střídačky s obloukovou střechou v modrém rámu
  for (const [u, L] of [[8.5, 5.4], [-5, 4.6]]) {
    const M = na(u, 28.9),
      R = 1.95,
      F = f => [Math.cos(f) * 1.25, 0.15 + Math.sin(f) * R];
    for (let i = 0; i < 8; i++) {
      const [z0, y0] = F((i / 8) * 1.95), [z1, y1] = F(((i + 1) / 8) * 1.95); // prettier-ignore
      const Q = M.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(y1 - y0, z1 - z0)).setPosition(0, (y0 + y1) / 2, (z0 + z1) / 2));
      d(Q, 'k', '#c9cfcd', 0, 0, 0, L, 0.03, Math.hypot(y1 - y0, z1 - z0) + 0.02);
      for (let j = 0; j <= 4; j++) d(Q, 'k', '#e9ecea', -L / 2 + (j * L) / 4, 0.0, 0, 0.05, 0.07, Math.hypot(y1 - y0, z1 - z0) + 0.03);
    } // prettier-ignore
    for (const x of [-L / 2, L / 2]) {
      d(M, 'v', MO, x, 1.1, -0.75, 0.035, 2.2, 0.035);
      d(M, 'k', MO, x, 0.08, 0.2, 0.06, 0.06, 2);
      d(M, 'k', MO, x, 2.15, 0, 0.05, 0.05, 1.5);
    }
    d(M, 'k', MO, 0, 2.18, -0.75, L, 0.07, 0.07);
    d(M, 'k', '#8d5c32', 0, 0.45, 0.65, L - 0.5, 0.05, 0.36);
    d(M, 'k', '#8d5c32', 0, 0.8, 0.86, L - 0.5, 0.25, 0.04);
    const A = [-L / 2, L / 2].map(x => V.set(x, 0, 1.25).applyMatrix4(M).toArray());
    plotPridej(A[0][0], A[0][2], A[1][0], A[1][2], 9);
  } // prettier-ignore
  // ---- nízká betonová zídka v rohu a zábradlí s bannery
  for (let i = 0; i < 7; i++) d(na(35 + i * 2.4, 29.4), 'k', i % 2 ? '#a5a198' : '#aeaaa1', 0, 0.42, 0, 2.38, 0.95, 0.2);
  plotPridej(...chB(33.8, 29.4), ...chB(50.6, 29.4), 1.2);
  const BAN = [
    ['ŘEPOV', '#1f4f9c', '#ffd23a', 'hrajeme doma'],
    ['CIHELNA', '#f1efe9', '#a5352b', 'z hlíny z Chlumu'],
    ['TOČENÁ ZMRZLINA', '#c4281f', '#ffffff', 'po zápase'],
    ['RKO', '#f3efe2', '#1c1d1f', 'třetí poločas'],
    ['LEŤÁK', '#2f7d4a', '#ffffff', 'přijď si zahrát'],
    ['FÉR HRA', '#ffffff', '#1f4f9c', 'je víc než výhra'],
  ];
  const ts = platno(1024, 640, (c, w) => {
    BAN.forEach(([t, b, f, p], i) => {
      const x = (i % 2) * 512,
        y = ((i / 2) | 0) * 160;
      c.fillStyle = b;
      c.fillRect(x, y, 512, 160);
      c.fillStyle = f;
      c.fillRect(x, y + 146, 512, 14);
      c.textAlign = 'center';
      c.font = `800 ${t.length > 9 ? 50 : 74}px sans-serif`;
      c.fillText(t, x + 256, y + 82);
      c.font = '600 32px sans-serif';
      c.fillText(p, x + 256, y + 126);
    });
    // světelná tabule
    c.fillStyle = '#101214';
    c.fillRect(0, 480, w / 2, 160);
    c.fillStyle = '#d9dcdc';
    c.font = '700 22px sans-serif';
    c.textAlign = 'center';
    c.fillText('DOMÁCÍ', 90, 512);
    c.fillText('HOSTÉ', 420, 512);
    c.fillStyle = '#ff3b2a';
    c.font = '800 92px monospace';
    c.fillText('2', 90, 600);
    c.fillText('1', 420, 600);
    c.font = '800 60px monospace';
    c.fillText('86', 256, 590);
    c.fillStyle = '#f1efe9';
    c.fillRect(512, 480, 512, 160);
    c.fillStyle = '#1f4f9c';
    c.font = '800 46px sans-serif';
    c.fillText('HŘIŠTĚ NA CHLUMU', 768, 548, 480);
    c.font = '600 30px sans-serif';
    c.fillText('fandíme slušně', 768, 600);
  });
  const TP = [],
    TU = [],
    deska = (M, w, h, y, i, z = -0.05) => {
      const a = (i % 2) / 2,
        b = 1 - ((i / 2) | 0) / 4;
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
        TP.push(...V.set((s * w) / 2, y + t * h, z).applyMatrix4(M).toArray());
        TU.push(a + (s < 0 ? 0.499 : 0.001), b - 0.249 + t * 0.248);
      } // prettier-ignore
    };
  for (let i = 0; i < 6; i++) {
    const M = na(31.5 - i * 3, 29.3);
    for (const x of [-1.42, 1.42]) d(M, 'v', '#8f979b', x, 0.6, 0.04, 0.035, 1.25, 0.035);
    d(M, 'k', '#8f979b', 0, 1.2, 0.04, 2.9, 0.05, 0.05);
    deska(M, 2.75, 0.86, 0.28, i);
  }
  plotPridej(...chB(33, 29.3), ...chB(15, 29.3), 1.2);
  {
    const M = na(2, 29.4);
    for (const x of [-1.1, 1.1]) d(M, 'v', '#4a5054', x, 1.6, 0.08, 0.05, 3.2, 0.05);
    d(M, 'k', '#101214', 0, 2.6, 0.06, 2.6, 1.1, 0.16);
    deska(M, 2.5, 0.8, 2.2, 6);
    deska(M, 2.5, 0.8, 1.2, 7);
    d(M, 'k', '#c4281f', 0.7, 3.25, 0, 0.6, 0.16, 0.05);
    V.set(0, 0, 0).applyMatrix4(M);
    navesK.push([V.x, V.z, 1.2]);
  }
  const tm = new THREE.Mesh(geo(TP, { uv: TU }), new THREE.MeshLambertMaterial({ map: ts, side: 2 }));
  scene.add(tm);
  const ns = platno(256, 256, (c, w) => {
    c.clearRect(0, 0, w, w);
    c.strokeStyle = '#fff';
    c.lineWidth = 3.2;
    for (let i = 0; i <= 16; i++) {
      c.beginPath();
      c.moveTo(i * 16, 0);
      c.lineTo(i * 16, w);
      c.moveTo(0, i * 16);
      c.lineTo(w, i * 16);
      c.stroke();
    }
  });
  letakSite(sit);
  tenisSite(sit);
  const nm = new THREE.Mesh(
    geo(N.p, { uv: N.u, col: N.c }),
    new THREE.MeshLambertMaterial({ map: ns, vertexColors: true, transparent: true, side: 2, depthWrite: false }),
  );
  nm.renderOrder = 3;
  scene.add(nm);
}
// fotbálek běží vždy na jednom hřišti; po zápase se souřadnice vrátí na Leťák
function hristePrepni(H) {
  Object.assign(HR, H);
  for (const q of zblizka) if (q[0] === koule_[0]) [q[1], q[2]] = H.c;
}
const naChlumu = (x, z) => {
  const a = x - HRCH.c[0],
    b = z - HRCH.c[1];
  return Math.abs(a * HRCH.a[0] + b * HRCH.a[1]) < HRCH.l + 2 && Math.abs(-a * HRCH.a[1] + b * HRCH.a[0]) < HRCH.w + 2.5;
};
