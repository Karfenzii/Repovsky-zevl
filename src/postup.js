// ---------- postup: hvězdy, pověst, razítka míst, rekordy; vše v jednom malém objektu ----------
const POSTUP0 = () => ({ v: 1, hv: {}, hot: {}, rek: {}, mista: {}, nap: {} });
// dej() vrátí kopii k uložení, nastav(o) ji obnoví
const postup = Object.assign(POSTUP0(), {
  dej() {
    const { v, hv, hot, rek, mista, nap } = this;
    return JSON.parse(JSON.stringify({ v, hv, hot, rek, mista, nap }));
  },
  nastav(o) {
    const z = POSTUP0();
    this.v = z.v;
    delete z.v;
    // ve všech oddílech jsou jen čísla, hvězdy nejvýš tři; s poškozeným zápisem by se hra nerozběhla
    for (const k in z) {
      const q = (this[k] = z[k]);
      if (o?.v !== 1 || !o[k] || typeof o[k] != 'object') continue;
      for (const i in o[k]) {
        const n = +o[k][i];
        if (n > 0 && n < Infinity) q[i] = k == 'hv' ? Math.min(3, Math.round(n)) : n;
      }
    }
  },
  uloz() {
    sklad.pis('postup', this.dej());
  },
});
postup.nastav(sklad.cti('postup'));
const UROVNE = [
  [0, 'Nováček'],
  [3, 'Soused', 'Sousedka'],
  [8, 'Místní'],
  [15, 'Pravá ruka návsi'],
  [24, 'Srdcař', 'Srdcařka'],
  [34, 'Legenda Řepova'],
];
const urNaz = i => rod(UROVNE[i][1], UROVNE[i][2] || UROVNE[i][1]);
// pověst = hvězdy za zakázky + navštívená místa návrhu + sportovní výkony
const SPORT = {
  basket: [30, 'Basket za 30 bodů'],
  fotbal: [3, 'Tři góly ve fotbálku'],
  baba: [25, 'Na babu do 25 s'],
  tenis: [12, 'Tenisová výměna na 12 úderů'],
};
const secti = o => Object.values(o).reduce((a, b) => a + (+b || 0), 0),
  razitka = () => Object.values(postup.mista).filter(v => v === 3).length,
  povest = () => secti(postup.hv) + razitka() + Object.keys(SPORT).filter(k => (postup.rek[k] || 0) >= SPORT[k][0]).length * 2,
  uroven_ = (b = povest()) => UROVNE.filter(u => u[0] <= b).length - 1,
  hvezdicky = n => '★'.repeat(n) + '☆'.repeat(3 - n);
// po každé změně: uloží, oznámí novou úroveň a co se odemklo; vrací text
function postupZmena(pred) {
  const b = povest(),
    a = uroven_(pred),
    c = uroven_(b);
  postup.uloz();
  let t = '';
  if (c > a) {
    penize(100 * c, 'Nová úroveň: ' + urNaz(c));
    t = 'Nová úroveň: ' + urNaz(c) + ', +' + kc(100 * c) + '. ';
    zv('cil');
  }
  const n = Object.keys(ODEMK).filter(i => nabizi(+i) && ODEMK[i] > pred && ODEMK[i] <= b);
  if (n.length) t += 'Nová zakázka: ' + n.map(i => '„' + UKOLY[i][0] + '“').join(', ') + '. ';
  return t;
}
function postupRadek() {
  const b = povest(),
    u = uroven_(b),
    d = UROVNE[u + 1];
  return `${urNaz(u)}, pověst ${b}` + (d ? `, do úrovně ${urNaz(u + 1)} chybí ${d[0] - b}` : '');
}
function zapisRekord(k, v) {
  const p = povest(),
    n = v > (postup.rek[k] || 0);
  if (n) postup.rek[k] = v;
  const t = postupZmena(p);
  return (n ? ' Nový rekord!' : postup.rek[k] ? ' Rekord ' + postup.rek[k] + '.' : '') + (t ? ' ' + t : '');
}
// ---- nápovědy ve správnou chvíli, každá jen jednou
function napoveda(k, t, s = 6) {
  const h = hra;
  if (postup.nap[k] || h.zt > 0 || (h.napT || 0) > 0) return false;
  postup.nap[k] = 1;
  postup.uloz();
  h.napT = s + 5;
  zprava(t, s);
  return true;
}
let mistoZ = [];
function napovedaKrok(dt, X, Z) {
  const h = hra,
    m = mysl();
  h.napT = Math.max(0, (h.napT ?? 3) - dt);
  h.vol = h.mise || h.akt || h.kam ? 0 : (h.vol || 0) + dt;
  mistaKrok(dt, X, Z);
  if (h.let) return;
  if (h.au) {
    h.jel = (h.jel || 0) + (Math.abs(h.v) > 3 ? dt : 0);
    if (h.jel > 4) napoveda('auto', m ? 'R tě vrátí na silnici, H zatroubí, B pustí rádio' : 'Zpět tě vrátí na silnici');
    if (h.jel > 25 && Math.abs(h.v) > 15)
      napoveda('ruc', m ? 'Mezerník je ruční brzda, hodí se do ostrých zatáček' : 'Ruční pomůže v ostré zatáčce');
  } else if (!h.akt) {
    h.sel = (h.sel || 0) + (h.v > 1 ? dt : 0);
    if (h.sel > 2.5)
      napoveda('beh', m ? 'Shift běží, mezerník vyskočí. Tažením se rozhlížíš' : 'Čím dál koulí táhneš, tím rychleji běžíš');
    if (h.sel > 14 && k2(X, Z, 118, 20) < 45) napoveda('lide', 'Zastav se u lidí, řeknou ti novinky');
  }
  if (h.vol > 25 && !hotovoUkolu())
    napoveda('ukol', (m ? 'Esc nebo tlačítko Úkoly' : 'Tlačítko Úkoly') + ': v Radnici shánějí řidiče na obědy');
}
const hotovoUkolu = () => Object.keys(postup.hv).length;
// ---- devět míst návrhu: kdo si místo prohlédne Dnes i v Návrhu, dostane razítko
function mistaKrok(dt, X, Z) {
  if (!NAVRH) return;
  const h = hra;
  if (!mistoZ.length)
    for (let i = 1; i < 10; i++) {
      const [x, z] = D.mista[i],
        t = platno(128, 128, (c, w) => {
          c.beginPath();
          c.arc(w / 2, w / 2, 58, 0, 7);
          c.fillStyle = '#c30f71';
          c.fill();
          c.lineWidth = 8;
          c.strokeStyle = '#fff';
          c.stroke();
          c.fillStyle = '#fff';
          c.font = '800 76px sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(i, w / 2, w / 2 + 5);
        }),
        s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
      s.scale.setScalar(1.3);
      s.position.set(x, vyska(x, z) + 3.6, z);
      s.visible = false;
      scene.add(s);
      mistoZ.push(s);
    }
  let bl = 0;
  for (let i = 1; i < 10; i++) {
    const [x, z] = D.mista[i],
      d = k2(x, z, X, Z);
    mistoZ[i - 1].visible = d < 110 && postup.mista[i] !== 3 && !h.akt && !h.mise;
    if (d < (i == 2 || i == 3 || i > 6 ? 26 : 17)) bl = i;
  }
  // nejdřív ať se nováček rozejde nebo rozjede
  if (!bl || h.akt || h.let?.nad > 40 || !(postup.nap.beh || postup.nap.auto || h.mise)) {
    h.mst = 0;
    return;
  }
  h.mst = h.mst === bl ? h.mst : bl;
  h.mstT = h.mstI === bl + (navrh ? 'n' : 'd') ? (h.mstT || 0) + dt : 0;
  h.mstI = bl + (navrh ? 'n' : 'd');
  if (h.mstT < 1.5) return;
  const p = postup.mista[bl] || 0,
    n = p | (navrh ? 2 : 1);
  if (n === p) {
    if (p !== 3 && h.zt <= 0 && !h.mise && !((h.mstP ??= {})[bl] > 1)) {
      h.mstP[bl] = (h.mstP[bl] || 0) + 1;
      zprava(
        'Místo ' +
          bl +
          ', ' +
          MISTA[bl][0] +
          '. ' +
          (mysl() ? 'Klávesa N' : 'Tlačítko nahoře') +
          ' ukáže ' +
          (navrh ? 'dnešek' : 'návrh'),
        5,
      );
    }
    return;
  }
  const b = povest();
  postup.mista[bl] = n;
  if (n === 3) {
    penize(30, 'Razítko: ' + MISTA[bl][0]);
    zv('cil');
    const t = postupZmena(b);
    zprava('Razítko ' + razitka() + ' z 9: ' + MISTA[bl][0] + ', +30 Kč. ' + t, 5);
    if (razitka() === 9) zprava('Všech devět razítek! Teď víš o návrhu víc než kdo jiný.', 7);
  } else {
    postup.uloz();
    if (!h.mise) zprava(MISTA[bl][navrh ? 2 : 1], 7);
  }
}
