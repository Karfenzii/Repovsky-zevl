// ---------- peníze a akce: každý pohyb v peněžence jde do výpisu, tlačítko Akce ukazuje, co zrovna udělá ----------
const VYPN = 60; // kolik posledních pohybů se pamatuje
let nabCo = ''; // co se právě kupuje, ať je to ve výpisu poznat
function penize(d, co) {
  const h = hra,
    z = Math.max(0, h.pen + d) - h.pen;
  h.pen += z;
  uloz('kc', h.pen);
  if (!z) return 0;
  const L = sklad.cti('vypis', []);
  L.unshift([z, co, h.pen, Date.now()]);
  sklad.pis('vypis', L.slice(0, VYPN));
  return z;
}
const pohyby = () =>
  sklad.cti('vypis', []).filter(q => Array.isArray(q) && q.length == 4 && Number.isFinite(q[0]) && Number.isFinite(q[3]));
const vypDen = t => {
  const d = new Date(t),
    n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
  return (
    (n == 0 ? 'dnes' : n == 1 ? 'včera' : d.getDate() + '. ' + (d.getMonth() + 1) + '.') +
    ' ' +
    d.getHours() +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  );
};
function vypis() {
  const h = hra,
    L = pohyby(),
    s = f => L.reduce((a, q) => a + (f(q[0]) ? Math.abs(q[0]) : 0), 0);
  h.nab = b => {
    if (b != 'x') return;
    h.nab = null;
    panel(false);
  };
  panel(true, 'Peněženka');
  const e = $('pu');
  e.innerHTML =
    `<p class="nt">Máš ${kc(h.pen)}</p>` +
    (L.length
      ? `<p class="nt vs">Přišlo ${kc(s(x => x > 0))}, utraceno ${kc(s(x => x < 0))}</p><ol id="vyp"></ol>`
      : '<p class="nt vs">Zatím žádný pohyb. Vyděláš si úkolem, basketem nebo fotbálkem.</p>') +
    '<button data-n="x" class="zn"><b>Zpět do hry</b></button>';
  for (const [d, co, z, t] of L) {
    const r = document.createElement('li');
    for (const [c, x] of [
      ['co', co],
      [d > 0 ? 'kc pl' : 'kc', (d > 0 ? '+' : '−') + kc(Math.abs(d))],
      ['cs', vypDen(t)],
      ['zu', 'zbylo ' + kc(z)],
    ]) {
      const q = document.createElement('span');
      q.className = c;
      q.textContent = x;
      r.append(q);
    }
    $('vyp').append(r);
  }
}
// ---- krátký popisek na kulaté tlačítko; dlouhý je ve výzvě dole
const AKCK = [
  [/^vstát/, 'Vstát'],
  [/^ven/, 'Jít ven'],
  [/^přeladit/, 'Přeladit'],
  [/^objednat/, 'Objednat'],
  [/^sednout/, 'Sednout'],
  [/^nakoupit/, 'Nakoupit'],
  [/zmrzlinu/, 'Koupit zmrzku'],
  [/^na pivko/, 'Na pivko'],
  [/^na kofolu/, 'Na kofolu'],
  [/^vejít/, 'Vejít'],
  [/houpačku|koníka|pejska/, 'Houpat se'],
  [/skluzavku/, 'Sjet dolů'],
  [/kolotoč/, 'Roztočit'],
  [/na babu/, 'Hrát babu'],
  [/basket/, 'Hrát basket'],
  [/fotbálek/, 'Hrát fotbal'],
  [/^co je to/, 'Co je to'],
  [/^začít/, 'Začít'],
  [/^upravit auto/, 'Garáž'],
];
const akceKr = t => (AKCK.find(q => q[0].test(t)) || [0, t[0].toUpperCase() + t.slice(1).split(' ')[0]])[1];
// co tlačítko udělá, když jde hráč pěšky: [popisek, funkce], nebo null
function akceTed() {
  const h = hra,
    b = bodBlizko(),
    q = dum ? null : nejblizsi();
  if (h.pod) return objPriprava() ? ['Přeskočit', akce] : null;
  if (b && !(q && h.prom <= 0.05)) return [akceKr(b[3]), akce];
  if (q) return ['Nastoupit', akce];
  if (dum) return dum.hra || h.mise ? null : ['Jít ven', navrat];
  return ['Auto sem', navrat];
}
// výzva dole: na klávesnici s písmenem, na telefonu bez něj; klepnutí na ni akci provede
let vyzva = '';
const tlAkce = t => (vyzva = mysl() ? 'E: ' + t : t[0].toUpperCase() + t.slice(1));
