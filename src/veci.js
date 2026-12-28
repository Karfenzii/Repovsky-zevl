// ---------- drobné věci zblízka: vlastní tvary, každá věc je jedna síť a jedno volání ----------
// vec('micFotbal') vrátí THREE.Mesh, vecG('micFotbal') jen sdílenou geometrii (hodí se i pro InstancedMesh s materiálem vecM()).
// Počátek je dole uprostřed na zemi (míče ve středu), délka lavičky a kola je podél x. Míry v metrech.
// micFotbal r .11, micBasket r .12, popelnice .58 x .74 x 1.07 (barva), lavicka 1.8, kvetinac r .42 (barva květů), balik .75 x .6 x .6,
// pullitr .15 vysoký, kolo 1.75 dlouhé (barva rámu)
const VECI_G = {};
let vecMat;
function vecM() {
  return (vecMat ??= (() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.8 });
    m.onBeforeCompile = q => {
      q.vertexShader = q.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float hl;varying float vHl;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHl=hl;');
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHl;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=1.-vHl*.92;');
    };
    m.customProgramCacheKey = () => 'vec1';
    return m;
  })());
}
// točená zmrzlina: spirálový hřeben zužující se do špičky, půlka jedné a půlka druhé barvy se stáčí nahoru
function vecTocena2(S, a, b) {
  S.d(
    vecTocena(
      [
        [0.002, -0.075],
        [0.017, -0.07],
        [0.021, -0.02],
        [0.03, -0.012],
        [0.034, 0.022],
        [0.029, 0.024],
      ],
      16,
    ),
    '#dcae68',
    0.15,
  );
  const NU = 10,
    NV = 34;
  for (const s of [0, 1]) {
    const P = [],
      I = [];
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const v = j / NV,
          u = Math.PI * (i / NU + s) + v * 2.6,
          h = v * 4 - u / (2 * Math.PI),
          r =
            (0.04 * (1 - v) ** 0.75 * Math.min(1, 0.75 + v * 3) + 0.001) *
            (0.8 + 0.24 * Math.abs(Math.sin(h * Math.PI)) * (1 - v * 0.6)),
          k = 0.012 * v * v * v;
        P.push(Math.sin(u) * r + k, 0.02 + v * 0.125, Math.cos(u) * r);
      }
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const q = j * (NU + 1) + i;
        I.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    S.d(g, s ? b : a, 0.55);
  }
}
// stavebnice: sbírá tvary s barvou a leskem do jedné sítě
function vecStavba() {
  const p = [],
    n = [],
    c = [],
    h = [],
    M = new THREE.Matrix4(),
    E = new THREE.Euler();
  const S = {
    // tvar, barva, lesk 0 až 1, posun, měřítko, natočení
    d(g, b, l, x = 0, y = 0, z = 0, s = 1, r = [0, 0, 0]) {
      const k = g.index ? g.toNonIndexed() : g.clone(),
        q = Array.isArray(s) ? s : [s, s, s];
      M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(...r)), new THREE.Vector3(...q));
      k.applyMatrix4(M);
      const C = barva(b),
        a = k.attributes;
      for (let i = 0; i < a.position.count; i++) {
        p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
        n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
        c.push(C.r, C.g, C.b);
        h.push(l);
      }
      return S;
    },
    // trubka mezi dvěma body
    tyc(a, b, r, bar, l, st = 7) {
      const A = new THREE.Vector3(...a),
        B = new THREE.Vector3(...b),
        L = A.distanceTo(B),
        g = new THREE.CylinderGeometry(r, r, L, st, 1, true),
        q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
      g.applyQuaternion(q);
      A.lerp(B, 0.5);
      return S.d(g, bar, l, A.x, A.y, A.z);
    },
    troj(a, b, d, na, nb, nd, C, l) {
      p.push(...a, ...b, ...d);
      n.push(...na, ...nb, ...nd);
      for (let i = 0; i < 3; i++) (c.push(C.r, C.g, C.b), h.push(l));
    },
    hotovo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.setAttribute('hl', new THREE.Float32BufferAttribute(h, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
  return S;
}
// kvádr se zkosenými hranami
function vecKvadr(a, b, c, z = 0.02) {
  const s = new THREE.Shape(),
    x = a / 2 - z,
    y = b / 2 - z;
  s.moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).lineTo(-x, -y);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: c - 2 * z,
    bevelEnabled: true,
    bevelThickness: z,
    bevelSize: z,
    bevelSegments: 2,
    curveSegments: 1,
  });
  return g.translate(0, 0, -c / 2 + z);
}
const vecTocena = (b, st = 24) =>
  new THREE.LatheGeometry(
    b.map(([x, y]) => new THREE.Vector2(x, y)),
    st,
  );
const VECI = {
  // 12 pětiúhelníků a 20 šestiúhelníků se zapuštěnými švy
  micFotbal(S) {
    const I = new THREE.IcosahedronGeometry(1, 0).attributes.position,
      V = [],
      R = 0.11,
      cislo = v => {
        let i = V.findIndex(w => w.distanceTo(v) < 0.01);
        return i < 0 ? V.push(v) - 1 : i;
      },
      T = [],
      stena = (body, bar) => {
        const C = barva(bar),
          K = barva('#2b2d30'),
          s = body.reduce((a, b) => a.add(b), new THREE.Vector3()).normalize(),
          N = body.length,
          bod_ = (b, t, r) => s.clone().lerp(b, t).normalize().multiplyScalar(r),
          kr = [
            [0.5, 1],
            [0.9, 1],
            [1, 0.985],
          ].map(([t, r]) => {
            const o = [];
            for (let i = 0; i < N; i++)
              for (const u of [0, 0.5]) o.push(bod_(body[i].clone().lerp(body[(i + 1) % N], u), t, r * R));
            return o;
          }),
          no = v => v.clone().normalize().toArray(),
          t = (a, b, c, k) => S.troj(a.toArray(), b.toArray(), c.toArray(), no(a), no(b), no(c), k, 0.45),
          m = s.clone().multiplyScalar(R);
        for (let i = 0; i < 2 * N; i++) {
          const j = (i + 1) % (2 * N);
          t(m, kr[0][i], kr[0][j], C);
          for (const [a, b, k] of [
            [kr[0], kr[1], C],
            [kr[1], kr[2], K],
          ]) {
            t(a[i], b[i], b[j], k);
            t(a[i], b[j], a[j], k);
          }
        }
      };
    for (let i = 0; i < I.count; i += 3) T.push([0, 1, 2].map(j => cislo(new THREE.Vector3().fromBufferAttribute(I, i + j))));
    for (const t of T) {
      const [a, b, c] = t.map(i => V[i]);
      stena(
        [
          a.clone().lerp(b, 1 / 3),
          a.clone().lerp(b, 2 / 3),
          b.clone().lerp(c, 1 / 3),
          b.clone().lerp(c, 2 / 3),
          c.clone().lerp(a, 1 / 3),
          c.clone().lerp(a, 2 / 3),
        ],
        '#f1f1ec',
      );
    }
    V.forEach((v, i) => {
      const ok = V.filter(w => w !== v && w.distanceTo(v) < 1.2),
        u = new THREE.Vector3()
          .crossVectors(v, Math.abs(v.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0))
          .normalize(),
        w = new THREE.Vector3().crossVectors(v, u);
      stena(
        ok.map(q => v.clone().lerp(q, 1 / 3)).sort((a, b) => Math.atan2(a.dot(w), a.dot(u)) - Math.atan2(b.dot(w), b.dot(u))),
        '#1c1e21',
      );
    });
  },
  micBasket(S) {
    const R = 0.12,
      sev = [];
    S.d(new THREE.SphereGeometry(R, 28, 18), '#c8642a', 0.3);
    for (const r of [
      [0, 0, 0],
      [Math.PI / 2, 0, 0],
    ])
      sev.push([new THREE.TorusGeometry(R, 0.0022, 4, 40), 0, r]);
    for (const s of [-1, 1]) sev.push([new THREE.TorusGeometry(R * 0.8, 0.0022, 4, 32), s * R * 0.605, [0, Math.PI / 2, 0]]);
    for (const [g, x, r] of sev) S.d(g, '#1d1a18', 0.2, x, 0, 0, 1, r);
  },
  // tenisová raketa: počátek je na konci rukojeti, hlava nahoru, výplet v rovině xy
  raketa(S, b = '#c30f71') {
    const s = '#23272a',
      y = 0.52;
    S.tyc([0, 0, 0], [0, 0.2, 0], 0.017, s, 0.2);
    for (const e of [-1, 1]) S.tyc([0, 0.19, 0], [e * 0.07, 0.38, 0], 0.009, b, 0.6);
    S.d(new THREE.TorusGeometry(0.13, 0.011, 6, 26), b, 0.6, 0, y, 0, [1, 1.28, 1]);
    for (let i = -4; i <= 4; i++) {
      const q = i * 0.026,
        k = Math.sqrt(1 - (q / 0.13) ** 2);
      S.tyc([q, y - 0.166 * k, 0], [q, y + 0.166 * k, 0], 0.0016, '#eef0e6', 0.2, 3);
      S.tyc([-0.13 * k, y + q * 1.28, 0], [0.13 * k, y + q * 1.28, 0], 0.0016, '#eef0e6', 0.2, 3);
    }
  },
  popelnice(S, b = '#2f5a35') {
    const t = '#24282a';
    // tělo se dolů zužuje
    const g = new THREE.CylinderGeometry(0.5, 0.4, 0.9, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
    g.computeVertexNormals();
    S.d(g, b, 0.35, 0, 0.51, 0, [0.8, 1, 0.98]);
    S.d(vecKvadr(0.6, 0.05, 0.75, 0.015), b, 0.4, 0, 0.965, 0);
    S.d(vecKvadr(0.59, 0.06, 0.74, 0.025), b, 0.45, 0, 1.02, 0.015);
    S.d(vecKvadr(0.42, 0.03, 0.5, 0.012), b, 0.45, 0, 1.055, 0.03);
    for (const x of [-0.2, 0, 0.2]) S.d(vecKvadr(0.035, 0.6, 0.02, 0.006), b, 0.35, x, 0.56, 0.328, 1, [0.09, 0, 0]);
    S.tyc([-0.24, 1.0, -0.42], [0.24, 1.0, -0.42], 0.016, t, 0.4);
    for (const x of [-0.24, 0.24]) S.d(vecKvadr(0.04, 0.05, 0.08, 0.01), b, 0.4, x, 0.985, -0.39);
    S.tyc([-0.27, 0.1, -0.28], [0.27, 0.1, -0.28], 0.012, '#8d9295', 0.7);
    for (const x of [-0.27, 0.27]) {
      S.d(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 18).rotateZ(Math.PI / 2), '#17191b', 0.2, x, 0.1, -0.28);
      S.d(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12).rotateZ(Math.PI / 2), '#6d7275', 0.5, x, 0.1, -0.28);
    }
    S.d(vecKvadr(0.14, 0.12, 0.004, 0.001), '#e6e4da', 0.3, 0.1, 0.74, 0.345, 1, [0.09, 0, 0]);
  },
  lavicka(S) {
    const k = '#2f3538',
      D = ['#9a693d', '#8f6038', '#a37144'];
    for (let i = 0; i < 5; i++)
      S.d(vecKvadr(1.8, 0.035, 0.075, 0.008), D[i % 3], 0.3, 0, 0.45 + 0.006 * Math.abs(i - 2), 0.19 - i * 0.088);
    for (let i = 0; i < 4; i++)
      S.d(vecKvadr(1.8, 0.075, 0.032, 0.008), D[(i + 1) % 3], 0.3, 0, 0.56 + i * 0.095, -0.232 - i * 0.026, 1, [-0.27, 0, 0]);
    for (const x of [-0.72, 0.72]) {
      // litinová bočnice: nohy, sedák, opěradlo, područka
      const T = [
        [
          [0.02, 0.26],
          [0.22, 0.2],
          [0.42, 0.22],
        ],
        [
          [0.02, -0.3],
          [0.2, -0.2],
          [0.42, -0.2],
        ],
        [
          [0.42, 0.22],
          [0.42, 0],
          [0.42, -0.2],
        ],
        [
          [0.42, -0.2],
          [0.62, -0.25],
          [0.9, -0.34],
        ],
        [
          [0.42, 0.22],
          [0.6, 0.24],
          [0.65, 0.16],
        ],
        [
          [0.65, 0.17],
          [0.66, 0],
          [0.64, -0.26],
        ],
      ];
      for (const t of T) for (let i = 0; i < 2; i++) S.tyc([x, ...t[i]], [x, ...t[i + 1]], 0.019, k, 0.45);
      for (const t of T) S.d(new THREE.SphereGeometry(0.02, 8, 6), k, 0.45, x, ...t[1]);
      for (const z of [0.26, -0.3]) S.d(new THREE.CylinderGeometry(0.035, 0.045, 0.02, 12), k, 0.3, x, 0.01, z);
    }
  },
  kvetinac(S, b = '#c8356e') {
    S.d(
      vecTocena([
        [0, 0],
        [0.28, 0],
        [0.3, 0.02],
        [0.34, 0.14],
        [0.4, 0.38],
        [0.44, 0.4],
        [0.44, 0.47],
        [0.4, 0.48],
        [0.38, 0.42],
        [0, 0.42],
      ]),
      '#a5603f',
      0.15,
    );
    S.d(new THREE.CircleGeometry(0.385, 20).rotateX(-Math.PI / 2), '#3a2a20', 0.05, 0, 0.435, 0);
    let s = 3;
    const nah = () => (s = (s * 16807) % 2147483647) / 2147483647,
      li = new THREE.OctahedronGeometry(1, 0),
      pl = new THREE.SphereGeometry(1, 6, 2, 0, 6.2832, 0, 1.5708),
      B = [b, '#f2ede2', b, '#e9b93c'];
    for (let i = 0; i < 46; i++) {
      const a = nah() * 6.283,
        r = Math.sqrt(nah()) * 0.36,
        y = 0.47 + (0.36 - r) * 0.55 + nah() * 0.05;
      S.d(
        li,
        ['#4f7f36', '#5f9341', '#3f6b2e'][i % 3],
        0.15,
        Math.cos(a) * r,
        y,
        Math.sin(a) * r,
        [0.085, 0.022, 0.045],
        [nah() - 0.5, a, nah() - 0.3],
      );
    }
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 30) * 0.36,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        y = 0.5 + (0.36 - r) * 0.55 + nah() * 0.03;
      S.d(pl, B[i % 4], 0.25, x, y - 0.006, z, [0.046, 0.016, 0.046], [z * 1.6, a, -x * 1.6]);
      S.d(li, '#e8c23a', 0.2, x, y + 0.004, z, 0.011);
    }
  },
  balik(S) {
    S.d(vecKvadr(0.75, 0.6, 0.6, 0.012), '#b48a57', 0.1, 0, 0.3, 0);
    // chlopně, páska, štítek a šipky nahoru
    for (const z of [-0.004, 0.004]) S.d(new THREE.BoxGeometry(0.735, 0.002, 0.004), '#7d5b34', 0.05, 0, 0.6005, z * 1.2);
    S.d(new THREE.BoxGeometry(0.752, 0.003, 0.07), '#d9c08c', 0.7, 0, 0.6, 0);
    for (const x of [-0.375, 0.375]) S.d(new THREE.BoxGeometry(0.003, 0.14, 0.07), '#d9c08c', 0.7, x, 0.53, 0);
    S.d(new THREE.BoxGeometry(0.2, 0.13, 0.003), '#f1efe8', 0.35, -0.2, 0.42, 0.3);
    for (let i = 0; i < 9; i++)
      S.d(new THREE.BoxGeometry([0.006, 0.003, 0.008][i % 3], 0.035, 0.001), '#1d1d1f', 0.3, -0.275 + i * 0.013, 0.385, 0.302);
    for (let i = 0; i < 3; i++)
      S.d(new THREE.BoxGeometry(0.12 - i * 0.025, 0.007, 0.001), '#55585c', 0.2, -0.215 - i * 0.012, 0.465 - i * 0.016, 0.302);
    for (const x of [0.2, 0.27]) {
      S.d(new THREE.BoxGeometry(0.012, 0.06, 0.002), '#4a3520', 0.1, x, 0.17, 0.3);
      S.d(new THREE.CylinderGeometry(0.0, 0.026, 0.032, 3, 1), '#4a3520', 0.1, x, 0.214, 0.3, [1, 1, 0.05]);
    }
  },
  // zmrzlina do ruky; počátek je v dlani
  kornout: S => vecTocena2(S, '#f5ecd2', '#c4182f'),
  kornout2: S => vecTocena2(S, '#5a3a2c', '#d81f45'),
  nanuk(S) {
    S.d(new THREE.BoxGeometry(0.012, 0.09, 0.004), '#e8c48e', 0.1, 0, -0.01, 0);
    S.d(new THREE.CapsuleGeometry(0.026, 0.06, 5, 12), '#3a211a', 0.5, 0, 0.088, 0, [1, 1, 0.55]);
    for (let i = 0; i < 6; i++)
      S.d(
        new THREE.TorusGeometry(0.0262, 0.0014, 4, 16),
        i % 2 ? '#f2ebdf' : '#a5673f',
        0.4,
        0,
        0.058 + i * 0.0115,
        0,
        [1, 0.55, 1],
        [Math.PI / 2, i % 2 ? 0.22 : 0.12, 0],
      );
  },
  srdce(S) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.04);
    s.bezierCurveTo(-0.055, 0, -0.05, 0.05, -0.024, 0.05);
    s.bezierCurveTo(-0.008, 0.05, 0, 0.04, 0, 0.032);
    s.bezierCurveTo(0, 0.04, 0.008, 0.05, 0.024, 0.05);
    s.bezierCurveTo(0.05, 0.05, 0.055, 0, 0, -0.04);
    S.d(new THREE.BoxGeometry(0.012, 0.1, 0.004), '#e8c48e', 0.1, 0, -0.005, 0);
    S.d(
      new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 8 }),
      '#f6f2e8',
      0.45,
      0,
      0.075,
      -0.006,
    );
    for (let i = 0; i < 12; i++)
      for (const z of [-1, 1])
        S.d(
          new THREE.SphereGeometry(0.0034, 6, 4),
          ['#e05a8a', '#58b06a', '#7a55a8', '#f0b43a', '#4a8fd0'][i % 5],
          0.5,
          Math.sin(i * 2.4) * 0.007 * Math.sqrt(i + 1),
          0.092 + Math.cos(i * 2.4) * 0.007 * Math.sqrt(i + 1),
          z * 0.0125,
        );
  },
  trist(S) {
    S.d(
      vecTocena(
        [
          [0, -0.04],
          [0.026, -0.04],
          [0.036, 0.055],
          [0.033, 0.055],
        ],
        14,
      ),
      '#e88f2a',
      0.7,
    );
    S.d(new THREE.TorusGeometry(0.036, 0.002, 4, 18), '#eef2f2', 0.8, 0, 0.055, 0, 1, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 5; i++)
      S.d(
        new THREE.IcosahedronGeometry(0.013, 0),
        i % 2 ? '#ffc46a' : '#f7a63c',
        0.7,
        Math.sin(i * 1.26) * 0.018,
        0.056,
        Math.cos(i * 1.26) * 0.018,
      );
    S.d(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 6), '#c9262b', 0.3, 0.012, 0.09, 0, 1, [0, 0, -0.2]);
  },
  // klín dortu na tácku: čokoláda, bílá a malinová vrstva, jahoda
  dortik(S) {
    const k = (y, h, b, r = 1) => {
      const s = new THREE.Shape(
        [
          [-0.05, 0],
          [0.045, -0.034],
          [0.053, 0],
          [0.045, 0.034],
        ].map(q => new THREE.Vector2(q[0] * r, q[1] * r)),
      );
      S.d(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), b, 0.35, 0, y - h / 2, 0, 1, [-Math.PI / 2, 0, 0]);
    };
    S.d(new THREE.BoxGeometry(0.12, 0.006, 0.1), '#f1ede2', 0.2, 0, 0.012, 0);
    k(0.022, 0.012, '#3a231b');
    k(0.038, 0.02, '#f7f2e6');
    k(0.053, 0.01, '#c4263a');
    k(0.068, 0.02, '#f7f2e6');
    k(0.082, 0.009, '#3a231b', 1.04);
    S.d(new THREE.ConeGeometry(0.014, 0.026, 8), '#d3262c', 0.6, 0.028, 0.099, 0);
  },
  // malá sklenka s rumem
  panak(S) {
    const t = (P, b, l) => S.d(vecTocena(P, 18), b, l);
    t([[0, 0], [0.019, 0], [0.02, 0.012], [0.0195, 0.014]], '#dfe5e4', 0.97);
    t([[0.0195, 0.014], [0.023, 0.046]], '#8a4a16', 0.97);
    t([[0.023, 0.046], [0.012, 0.0462], [0, 0.0462]], '#a35c1e', 0.9);
    t([[0.023, 0.046], [0.0245, 0.062], [0.0235, 0.062]], '#e6ecec', 0.97);
  }, // prettier-ignore
  // talíř s gulášem, čtyřmi knedlíky a cibulí
  gulas(S) {
    S.d(vecTocena([[0, 0], [0.06, 0], [0.085, 0.008], [0.118, 0.018], [0.12, 0.021], [0.085, 0.012], [0, 0.007]], 30), '#f4f3ee', 0.8);
    S.d(new THREE.CylinderGeometry(0.076, 0.07, 0.008, 26), '#7a2f12', 0.75, 0, 0.012, 0);
    for (let i = 0; i < 9; i++)
      S.d(new THREE.DodecahedronGeometry(0.0135, 0), ['#5a2413', '#6b2c17', '#4e1f10'][i % 3], 0.5, -0.028 + Math.cos(i * 2.4) * 0.009 * Math.sqrt(i), 0.02, Math.sin(i * 2.4) * 0.011 * Math.sqrt(i), [1.1, 0.8, 1], [i, i * 2, 0]);
    for (let i = 0; i < 4; i++)
      S.d(new THREE.CylinderGeometry(0.029, 0.029, 0.013, 18), '#efe3c4', 0.12, 0.05, 0.027, -0.042 + i * 0.027, [1, 1, 0.8], [1.15, 0, 0]);
    for (let i = 0; i < 4; i++) S.d(new THREE.TorusGeometry(0.009, 0.0017, 5, 14), '#e9e2ef', 0.5, -0.035 + (i % 2) * 0.016, 0.034, -0.012 + i * 0.008, 1, [1.4, i, 0]);
  }, // prettier-ignore
  // obrázky do nabídky v krámu, bez značek
  lahev(S) {
    S.d(vecTocena([[0, 0], [0.036, 0], [0.038, 0.004], [0.038, 0.165], [0.03, 0.19], [0.014, 0.21], [0.013, 0.25]], 22), '#cfe0e4', 0.97);
    S.d(new THREE.CylinderGeometry(0.0155, 0.0155, 0.03, 16), '#2f5f9e', 0.6, 0, 0.262, 0);
    S.d(new THREE.CylinderGeometry(0.0385, 0.0385, 0.075, 22, 1, true), '#f2f4f5', 0.3, 0, 0.085, 0);
    S.d(new THREE.CylinderGeometry(0.0388, 0.0388, 0.018, 22, 1, true), '#2f5f9e', 0.3, 0, 0.1, 0);
  }, // prettier-ignore
  krabicka(S) {
    S.d(vecKvadr(0.056, 0.086, 0.022, 0.002), '#f0ede6', 0.5, 0, 0.043, 0);
    S.d(new THREE.BoxGeometry(0.0565, 0.03, 0.0225), '#b3261e', 0.5, 0, 0.058, 0);
    for (let i = 0; i < 3; i++) {
      S.d(new THREE.CylinderGeometry(0.0038, 0.0038, 0.02 + i * 0.006, 8), '#fbfaf5', 0.1, -0.015 + i * 0.011, 0.094 + i * 0.003, 0);
      S.d(new THREE.CylinderGeometry(0.0039, 0.0039, 0.012, 8), '#d9a35a', 0.1, -0.015 + i * 0.011, 0.104 + i * 0.006, 0);
    }
  }, // prettier-ignore
  svacina(S) {
    for (let i = -4; i <= 4; i++)
      S.d(new THREE.SphereGeometry(0.02, 12, 8), i % 2 ? '#c98a3e' : '#d99a4c', 0.35, i * 0.016 - 0.03, 0.018, 0.045 + i * i * 0.0012, [0.75, 0.85 - Math.abs(i) * 0.1, 1 - Math.abs(i) * 0.12]);
    S.d(new THREE.CylinderGeometry(0.031, 0.027, 0.09, 20), '#3a1c10', 0.95, 0.035, 0.05, -0.03);
    S.d(new THREE.CylinderGeometry(0.0315, 0.031, 0.014, 20), '#e3cda6', 0.4, 0.035, 0.1, -0.03);
  }, // prettier-ignore
  pullitr(S, b = '#d98e1c') {
    const st = 28;
    // silné dno, pivo, pěna a okraj skla; vše neprůhledné, ať nestojí nic navíc
    S.d(
      vecTocena(
        [
          [0, 0],
          [0.036, 0],
          [0.04, 0.004],
          [0.04, 0.014],
          [0.037, 0.018],
        ],
        st,
      ),
      '#d9dcd2',
      0.97,
    );
    S.d(
      vecTocena(
        [
          [0.037, 0.018],
          [0.0385, 0.03],
          [0.0395, 0.07],
          [0.041, 0.112],
        ],
        st,
      ),
      b,
      0.97,
    );
    S.d(
      vecTocena(
        [
          [0.041, 0.112],
          [0.0415, 0.128],
          [0.0415, 0.14],
        ],
        st,
      ),
      '#f4ecd6',
      0.85,
    );
    S.d(
      vecTocena(
        [
          [0.0415, 0.14],
          [0.043, 0.143],
          [0.042, 0.146],
          [0.039, 0.143],
          [0.038, 0.138],
        ],
        st,
      ),
      '#e6ebe8',
      0.97,
    );
    S.d(
      vecTocena(
        [
          [0.039, 0.139],
          [0.03, 0.147],
          [0.016, 0.151],
          [0, 0.152],
        ],
        st,
      ),
      '#fbf6e8',
      0.15,
    );
    // svislé fasety skla
    for (let i = 0; i < 10; i++) {
      const a = i * 0.6283;
      if (Math.cos(a) > 0.9) continue;
      S.d(
        new THREE.SphereGeometry(1, 8, 6),
        b == '#d98e1c' ? '#eba736' : '#5a3020',
        0.98,
        Math.cos(a) * 0.0365,
        0.062,
        Math.sin(a) * 0.0365,
        [0.0055, 0.034, 0.0085],
        [0, -a, 0],
      );
    }
    const u = new THREE.CatmullRomCurve3(
      [
        [0.038, 0.118],
        [0.062, 0.12],
        [0.074, 0.104],
        [0.074, 0.062],
        [0.064, 0.038],
        [0.037, 0.034],
      ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
    );
    S.d(new THREE.TubeGeometry(u, 18, 0.0062, 8), '#cfd8d4', 0.97);
  },
  kolo(S, b = '#2f6db3') {
    const c = '#1b1d1f',
      a = '#b9bec1',
      R = 0.34,
      zk = [-0.5, R, 0],
      pk = [0.55, R, 0],
      st = [-0.06, 0.29, 0],
      sd = [-0.22, 0.82, 0],
      hl = [0.36, 0.84, 0],
      hd = [0.4, 0.7, 0];
    for (const k of [zk, pk]) {
      S.d(new THREE.TorusGeometry(R - 0.018, 0.019, 8, 36), c, 0.2, ...k);
      S.d(new THREE.TorusGeometry(R - 0.045, 0.009, 6, 36), a, 0.85, ...k);
      for (let i = 0; i < 18; i++) {
        const u = i * 0.349,
          z = i % 2 ? 0.025 : -0.025;
        S.tyc([k[0], k[1], z], [k[0] + Math.cos(u) * (R - 0.05), k[1] + Math.sin(u) * (R - 0.05), 0], 0.0013, a, 0.8, 3);
      }
      S.d(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10).rotateX(Math.PI / 2), a, 0.8, ...k);
      S.d(new THREE.TorusGeometry(R + 0.022, 0.016, 5, 20, 2.2), b, 0.75, ...k, [1, 1, 1.5], [0, 0, k === zk ? 0.95 : 0.55]);
    }
    const t = (p, q, r = 0.015, z = 0) => S.tyc([p[0], p[1], z], [q[0], q[1], z], r, b, 0.8, 9);
    t(st, sd, 0.016);
    t(st, hd, 0.019);
    t([-0.2, 0.76], hl, 0.016);
    t(hl, hd, 0.021);
    for (const z of [-0.045, 0.045]) {
      S.tyc([-0.2, 0.76, z * 0.3], [zk[0], zk[1], z], 0.008, b, 0.8);
      S.tyc([st[0], st[1], z * 0.6], [zk[0], zk[1], z], 0.009, b, 0.8);
      S.tyc([hd[0], hd[1], z], [0.46, 0.55, z], 0.011, b, 0.8);
      S.tyc([0.46, 0.55, z], [pk[0], pk[1], z], 0.01, b, 0.8);
    }
    S.tyc([hd[0], hd[1], -0.05], [hd[0], hd[1], 0.05], 0.013, b, 0.8);
    // sedlo, řidítka, brzdy
    S.tyc(sd, [-0.245, 0.93, 0], 0.012, a, 0.85);
    S.d(new THREE.SphereGeometry(1, 14, 8), '#2a2320', 0.35, -0.29, 0.95, 0, [0.12, 0.032, 0.085]);
    S.d(new THREE.SphereGeometry(1, 12, 8), '#2a2320', 0.35, -0.17, 0.95, 0, [0.11, 0.024, 0.032]);
    S.tyc(hl, [0.33, 0.97, 0], 0.012, a, 0.85);
    for (const s of [-1, 1]) {
      S.tyc([0.33, 0.97, 0], [0.37, 1.0, s * 0.17], 0.01, a, 0.85);
      S.tyc([0.37, 1.0, s * 0.17], [0.24, 1.0, s * 0.28], 0.01, a, 0.85);
      S.tyc([0.31, 1.0, s * 0.222], [0.2, 1.0, s * 0.314], 0.016, '#1f2022', 0.2);
      S.tyc([0.35, 0.985, s * 0.2], [0.28, 0.97, s * 0.29], 0.005, a, 0.8, 5);
    }
    // převodník, řetěz, kliky, pedály
    S.d(new THREE.TorusGeometry(0.085, 0.008, 6, 24), a, 0.8, st[0], st[1], 0.05);
    for (let i = 0; i < 5; i++)
      S.tyc(
        [st[0], st[1], 0.05],
        [st[0] + Math.cos(i * 1.257) * 0.085, st[1] + Math.sin(i * 1.257) * 0.085, 0.05],
        0.006,
        a,
        0.8,
        4,
      );
    S.d(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 14).rotateX(Math.PI / 2), '#6f7477', 0.6, zk[0], zk[1], 0.05);
    for (const s of [-1, 1]) S.tyc([st[0], st[1] + s * 0.086, 0.05], [zk[0], zk[1] + s * 0.035, 0.05], 0.004, '#55595c', 0.5, 4);
    for (const s of [-1, 1]) {
      const q = [st[0] + s * 0.12, st[1] - s * 0.12];
      S.tyc([st[0], st[1], s * 0.065], [...q, s * 0.075], 0.009, a, 0.8);
      S.d(vecKvadr(0.09, 0.02, 0.07, 0.005), '#222426', 0.2, q[0], q[1], s * 0.12);
    }
    // světla a stojánek
    S.d(new THREE.CylinderGeometry(0.03, 0.022, 0.05, 12).rotateZ(-Math.PI / 2), '#e8ecec', 0.95, 0.44, 0.86, 0);
    S.d(new THREE.SphereGeometry(0.02, 10, 6), '#b01c18', 0.9, -0.845, 0.49, 0);
    S.tyc([-0.12, 0.3, 0.04], [-0.2, 0.01, 0.15], 0.008, a, 0.7);
  },
};
function vecG(druh, b) {
  return (VECI_G[druh + (b || '')] ??= (() => {
    const S = vecStavba();
    VECI[druh](S, b);
    return S.hotovo();
  })());
}
function vec(druh, b) {
  const m = new THREE.Mesh(vecG(druh, b), vecM());
  m.castShadow = m.receiveShadow = true;
  return m;
}
