// ---------- zvonička na návsi a socha Panny Marie u hlavní silnice ----------
// Místa: zvonička z parcely (ČÚZK), socha z bodu „Panna Maria“ v ZABAGED (ČÚZK, CC BY 4.0). Tvary podle pohledů z ulice,
// ty sloužily jen jako předloha pro oči. Vše jde do společné sítě naves(), nic se nestahuje a nepřibývá žádné volání.
const ZVON = [86.4, -6.6, -0.6435], // střed a natočení dveří k uličce
  SOCHA = [120.1, -329, Math.PI / 2]; // čelem k silnici
// jehlan nebo komolý hranol: spodní a horní polovina strany, od výšky do výšky
function komoly(o, b, w0, y0, w1, y1, M, x = 0, z = 0) {
  const g = new THREE.CylinderGeometry(w1 * Math.SQRT2, w0 * Math.SQRT2, y1 - y0, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
  g.computeVertexNormals();
  dil(o, g, b, x, (y0 + y1) / 2, z, 1, 1, 1, M);
}
function zvonicka(o) {
  const [x, z, r] = ZVON,
    M = new THREE.Matrix4().makeRotationY(r).setPosition(x, Math.min(vyska(x, z), vyska(x - 1, z + 1.2)), z),
    d = (g, b, ...a) => dil(o, g, b, ...a, M),
    BI = '#e9e7dd',
    ZE = '#6f8b76',
    TM = '#2f3a35';
  komoly(o, ZE, 1.32, -0.5, 1.31, 0.3, M);
  komoly(o, '#dcd9cd', 1.27, 0.3, 1.22, 1.1, M);
  komoly(o, '#c9c6ba', 1.25, 1.1, 1.13, 1.18, M);
  komoly(o, BI, 1.08, 1.1, 0.99, 4.5, M);
  // na každé straně vpadlé pole mezi nárožními pruhy
  for (let s = 0; s < 4; s++) {
    const S = M.clone().multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 2)),
      e = (g, b, ...a) => dil(o, g, b, ...a, S);
    for (const q of [-1, 1]) e('k', '#f1efe6', q * 0.85, 2.75, 1.05, 0.3, 3.2, 0.09);
    e('k', '#f1efe6', 0, 4.2, 1.02, 1.9, 0.36, 0.09);
  }
  // čelo do uličky: zelené dveře s mříží, stříška, letopočet, vývěska
  d('k', '#4c6f59', 0, 1.2, 1.2, 0.86, 2.05, 0.16);
  d('k', '#26332c', 0, 1.65, 1.285, 0.6, 0.85, 0.02);
  for (let i = -2; i < 3; i++) d('k', '#5d8069', i * 0.13, 1.65, 1.3, 0.025, 0.85, 0.02);
  for (const y of [1.4, 1.65, 1.9]) d('k', '#5d8069', 0, y, 1.3, 0.6, 0.025, 0.02);
  d('k', ZE, 0, 2.36, 1.2, 1.15, 0.09, 0.34);
  d('k', '#8a6a45', -0.92, 1.75, 1.2, 0.42, 0.56, 0.06);
  d('k', '#e9e6dc', -0.92, 1.75, 1.235, 0.34, 0.46, 0.01);
  '1825'.split('').forEach((c, i) => {
    const P = { 1: '010110010010111', 8: '111101111101111', 2: '111001111100111', 5: '111100111001111' }[c];
    for (let k = 0; k < 15; k++)
      if (+P[k])
        d('k', '#3c4a42', (i - 1.5) * 0.2 + ((k % 3) - 1) * 0.045, 3.35 - Math.floor(k / 3) * 0.055, 1.03, 0.045, 0.055, 0.02);
  });
  // boky: černá deska padlým bez čitelných jmen, zadní kříž pod stříškou
  d('k', '#23272a', 1.07, 2.25, 0, 0.05, 1.15, 0.85);
  d('k', '#23272a', 1.13, 1.42, 0, 0.05, 0.3, 0.6);
  for (let i = 0; i < 7; i++) d('k', '#a99a5c', 1.1, 2.62 - i * 0.12, 0, 0.012, 0.025, 0.6 - (i % 3) * 0.12);
  d('k', ZE, 1.14, 2.95, 0, 0.3, 0.08, 1.15);
  d('k', '#33383a', -1.06, 2.2, 0, 0.05, 0.8, 0.6);
  d('k', '#4a3527', 0, 2.3, -1.12, 0.1, 1.5, 0.08);
  d('k', '#4a3527', 0, 2.65, -1.12, 0.75, 0.1, 0.08);
  d('k', '#4a3527', 0, 3.15, -1.2, 0.95, 0.06, 0.3);
  // římsa, střecha, otevřená lucerna se zvonem a strmá špička
  komoly(o, ZE, 1.12, 4.44, 1.26, 4.58, M);
  komoly(o, ZE, 1.3, 4.58, 1.3, 4.68, M);
  komoly(o, '#66756b', 1.34, 4.68, 0.5, 5.35, M);
  for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) d('k', TM, a, 5.8, b, 0.1, 1.1, 0.1);
  for (const q of [-0.4, 0.4]) {
    d('k', TM, q, 5.42, 0, 0.07, 0.07, 0.8);
    d('k', TM, 0, 5.42, q, 0.8, 0.07, 0.07);
  }
  dil(o, new THREE.CylinderGeometry(0.11, 0.24, 0.36, 10).toNonIndexed(), '#8c7434', 0, 5.92, 0, 1, 1, 1, M);
  d('v', '#8c7434', 0, 5.71, 0, 0.27, 0.05, 0.27);
  d('k', '#5a4632', 0, 6.15, 0, 0.8, 0.09, 0.09);
  komoly(o, '#39423d', 0.72, 6.28, 0.46, 6.62, M);
  komoly(o, '#333c37', 0.46, 6.62, 0.03, 8.5, M);
  d('v', '#8c7434', 0, 8.6, 0, 0.02, 0.5, 0.02);
  d('s', '#a98d3d', 0, 8.62, 0, 0.07, 0.07, 0.07);
  // chodníček ke dveřím a záhon za zeleným plůtkem
  d('k', '#a9a396', 0, -0.02, 1.9, 1.3, 0.1, 1.3);
  d('k', '#5a4634', 1.75, 0.02, 0, 0.8, 0.12, 2.3);
  for (let i = 0; i < 9; i++)
    d('s', ['#c8405a', '#e6b93a', '#5f8a44'][i % 3], 1.58 + (i % 2) * 0.32, 0.2, -1 + i * 0.25, 0.13, 0.13, 0.13);
  for (const y of [0.16, 0.5]) {
    d('k', '#3f6b50', 2.2, y, 0, 0.03, 0.03, 2.5);
    for (const q of [-1.25, 1.25]) d('k', '#3f6b50', 1.75, y, q, 0.9, 0.03, 0.03);
  }
  for (let i = 0; i < 15; i++) d('k', '#3f6b50', 2.2, 0.32, -1.25 + (i * 2.5) / 14, 0.022, 0.62, 0.022);
  navesK.push([x, z, 1.7]);
}
const ZIDKA = [
    [121.9, -341],
    [122.05, -329],
    [122.3, -318.5],
  ],
  CHODN = [
    [118.9, -343.5],
    [117.6, -335],
    [116.9, -326],
    [118.4, -317],
    [121.2, -312.5],
  ],
  zidkaV = z => 0.12 + 0.6 * meze((-319 - z) / 9, 0, 1);
// zídka zadrží auto i člověka stejně jako nízký plot
function pamatky(o) {
  zvonicka(o);
  pannaMarie(o);
  rohZmrzlina();
  areal(o);
  chlum(o);
  vychod(o);
  strechyLog(o);
  zastavka(o);
  prijem(o);
  uKrizovatek(o);
  sever(o);
  doplnky(o);
  letak(o);
  tenis(o);
  hrbitov();
}
// velké věci u křižovatek, které v datech nejsou: příhradový stožár vedení, modrý kontejner a kůlna u posledního dvora
const STOZAR = [-226.5, -41.3],
  KONTEJNER = [-246.5, -47.5, -0.17],
  KULNA = [-82.8, 71, 0.27];
function uKrizovatek(o) {
  const na = (x, z, r) => new THREE.Matrix4().makeRotationY(r).setPosition(x, vyska(x, z), z);
  {
    const M = na(...STOZAR, 0.25),
      B = '#6f787a',
      Y = new THREE.Vector3(0, 1, 0),
      pol = y => (y < 17 ? 2.1 - (y / 17) * 1.5 : 0.6 - ((y - 17) / 11) * 0.45),
      tyc = (a, b, w) => {
        const p = new THREE.Vector3(...a),
          v = new THREE.Vector3(...b).sub(p),
          Q = new THREE.Matrix4().compose(
            p.addScaledVector(v, 0.5),
            new THREE.Quaternion().setFromUnitVectors(Y, v.clone().normalize()),
            new THREE.Vector3(1, 1, 1),
          );
        dil(o, 'k', B, 0, 0, 0, w, v.length(), w, M.clone().multiply(Q));
      },
      V = [0, 3.6, 7, 10.2, 13, 15.4, 17.5, 20, 22.5, 25, 28],
      r = (y, i) => [pol(y) * (i == 1 || i == 2 ? 1 : -1), y, pol(y) * (i > 1 ? 1 : -1)];
    for (let k = 1; k < V.length; k++)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        tyc(r(V[k - 1], i), r(V[k], i), 0.13);
        tyc(r(V[k - 1], i), r(V[k], j), 0.07);
        if (k < 7) tyc(r(V[k - 1], j), r(V[k], i), 0.07);
      }
    for (const [y, l] of [[17.5, 4.2], [21.5, 3.4], [25, 2.6]]) for (const s of [-1, 1]) {
      tyc([s * pol(y), y, 0], [s * l, y + 0.35, 0], 0.11);
      tyc([s * pol(y), y + 1.1, 0], [s * l, y + 0.35, 0], 0.08);
      dil(o, 'v', '#5b4a3a', s * l, y - 0.5, 0, 0.08, 1.5, 0.08, M);
    } // prettier-ignore
    for (let i = 0; i < 4; i++) dil(o, 'k', '#a09a8e', ...r(0, i), 0.7, 0.5, 0.7, M);
    navesK.push([...STOZAR, 3]);
  }
  {
    const M = na(...KONTEJNER);
    dil(o, 'k', '#23479c', 0, 1.35, 0, 6.1, 2.6, 2.45, M);
    dil(o, 'k', '#1b3a85', 0, 2.68, 0, 6.2, 0.1, 2.55, M);
    for (let i = -7; i < 8; i++) for (const s of [-1, 1]) dil(o, 'k', '#1f4092', i * 0.38, 1.35, s * 1.24, 0.12, 2.3, 0.05, M);
    dil(o, 'k', '#17306e', 1.9, 1.2, 1.25, 0.9, 2, 0.05, M);
    navesK.push([KONTEJNER[0], KONTEJNER[1], 3.4]);
  }
  {
    const M = na(...KULNA);
    dil(o, 'k', '#d9b566', 0, 1.3, 0, 5.6, 2.8, 3.6, M);
    dil(o, 'k', '#5b4636', 0, 2.78, 0, 6.1, 0.14, 4.1, M);
    dil(o, 'k', '#6a4a32', -1.2, 0.95, 1.81, 1, 1.9, 0.05, M);
    dil(o, 'k', '#4a4f52', 1.2, 1.7, 1.81, 0.9, 0.6, 0.05, M);
    navesK.push([KULNA[0], KULNA[1], 3.3]);
  }
}
