// Závod s kamarády: pozvánka, přihláška, společný start, pořadí za jízdy, výsledky, vzdání, výpadek, zrušení a zlomyslná data.
(async () => {
  const m = require('./_mistnost.cjs')({ zpozdeni: 60, kolisani: 40, ztrata: 0.03 }),
    OUT = require('path').join(__dirname, 'out') + '/',
    { stranky: [a, b, c], konec } = await m.hra(3, { w: 640, h: 400, kresli: 0 }, [{ ws: true }, { ws: true }, {}]),
    v = (p, f, x) => p.evaluate(f, x),
    cekej = n => a.waitForTimeout(n),
    dokud = (p, f, x, t = 20000) => p.waitForFunction(f, x, { timeout: t, polling: 50 }).then(() => true, () => false),
    sn = async (p, n) => {
      await v(p, () => new Promise(o => { window.KRESLI = 1; let n = 3; const f = () => (n-- ? requestAnimationFrame(f) : o()); f() }));
      await p.screenshot({ path: OUT + 'z_zavod_' + n + '.jpg', type: 'jpeg', quality: 85 });
      await v(p, () => (window.KRESLI = 0));
    },
    text = (p, q) => v(p, q => { const e = document.querySelector(q); return e && !e.hidden ? e.textContent : '' }, q),
    // přesun na trati k bráně; v testu se nejezdí celé kolo
    kBrane = (p, i, d = 0) => v(p, ([i, d]) => { const [x, z] = sim.zavodApi.B[i]; const n = sim.graf.N[sim.uzel(x + d, z)]; Object.assign(sim.hra, { x: n[0], z: n[1], vx: 0, vz: 0 }) }, [i, d]),
    dojed = async (p, od = 0) => { for (let i = od; i < 6; i++) { await kBrane(p, i); await dokud(p, i => sim.zavodApi.z.f > i, i, 5000) } };
  const jm = ['Karel', 'Ema <b>', 'Ota'];
  for (const [i, p] of [a, b, c].entries()) { await v(p, n => sim.avatarUloz({ v: 1, n, t: 1 }), jm[i]); await dokud(p, () => sim.sit.hraci.size == 2) }
  await dokud(b, () => [...sim.sit.hraci.values()].some(h => h.jmeno == 'Karel'));

  // místa na startu jsou volná a za čárou
  console.log('mista', await v(a, () => { const M = sim.zavodApi.trat().mista; return M.length >= 12 && M.every(q => sim.mistoAuta(...q, 4.5)) && M.every((q, i) => M.every((w, j) => i == j || Math.hypot(q[0] - w[0], q[1] - w[1]) > 2)) }), await v(a, () => sim.zavodApi.trat().mista.length));
  await v(a, () => sim.ukol(21));
  const poz = await dokud(b, () => !document.getElementById('zvn').hidden && /Karel zve na závod/.test(document.getElementById('zvn').textContent));
  console.log('pozvanka', poz, await text(b, '#zvn')); await sn(b, 'pozvanka');
  await v(b, () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' })));
  const prihl = await dokud(a, () => /Ema <b>/.test(document.getElementById('zvn').textContent));
  await v(c, () => [...document.querySelectorAll('#zvn button')].find(b => b.textContent == 'Teď ne').click());
  console.log('prihlaska', prihl, 'odmitnuti', await v(c, () => document.getElementById('zvn').hidden && !sim.hra.mise));
  // Ota si to rozmyslí a přidá se přes úkoly
  await v(c, () => sim.ukol(21)); await dokud(a, () => sim.zavodApi.z.L.size == 2); await cekej(600);
  const misto = await Promise.all([a, b, c].map(p => v(p, () => sim.zavodApi.z.misto + ':' + sim.zavodApi.z.id)));
  console.log('misto', new Set(misto).size == 3 && new Set(misto.map(q => q.split(':')[1])).size == 1, misto.join(' '));
  // před startem se nedá ujet
  await v(b, () => (sim.kl.KeyW = 1)); const s0 = await v(b, () => [sim.hra.x, sim.hra.z]); await cekej(900); const s1 = await v(b, () => [sim.hra.x, sim.hra.z]);
  console.log('drzi', Math.hypot(s0[0] - s1[0], s0[1] - s1[1]) < 0.3, 'provoz stoji', await v(b, () => sim.auta.length == 0)); await sn(a, 'start');
  for (const p of [a, b, c]) await v(p, () => { delete sim.kl.KeyW; const f = () => (sim.zavodApi.z?.stav == 3 ? (window.START = Date.now()) : setTimeout(f, 5)); f() });
  await v(a, () => document.querySelector('#zvn .zn').click());
  await dokud(b, () => document.getElementById('zvo').textContent == '2' && !document.getElementById('zvo').hidden); const nekryje = await v(b, () => document.getElementById('zvn').hidden); await sn(b, 'odpocet');
  for (const p of [a, b, c]) await dokud(p, () => window.START);
  // plánovaný okamžik startu ve společném čase stroje; skutečný se v testu zdrží podle vytížení
  const S = await Promise.all([a, b, c].map(p => v(p, () => Date.now() + sim.zavodApi.z.start - performance.now())));
  console.log('start', nekryje && Math.max(...S) - Math.min(...S) < 200, Math.round(Math.max(...S) - Math.min(...S)), 'ms');

  // jízda a průběžné pořadí: všichni ho vidí stejně
  await v(a, () => (sim.kl.KeyW = 1)); await cekej(2500); await v(a, () => { delete sim.kl.KeyW; sim.kl.Space = 1 }); await cekej(1500); await v(a, () => delete sim.kl.Space);
  const por = p => v(p, () => sim.zavodApi.z.P.map(q => (q.ja ? sim.avatarMuj().n : q.jmeno)).join()), ujel = await v(a, () => { const t = sim.zavodApi.trat().mista[sim.zavodApi.z.misto]; return Math.hypot(sim.hra.x - t[0], sim.hra.z - t[1]) });
  console.log('vede', ujel > 10 && /^Karel/.test(await por(a)) && (await por(b)) == (await por(a)) && (await por(c)) == (await por(a)), ujel.toFixed(0), 'm', await por(b)); await sn(b, 'jizda');
  await kBrane(b, 0); await dokud(b, () => sim.zavodApi.z.f == 1); await kBrane(b, 1); await dokud(b, () => sim.zavodApi.z.f == 2);
  const pred = await dokud(a, () => sim.zavodApi.z.P[0].jmeno == 'Ema <b>' && sim.zavodApi.z.P[0].f == 2);
  console.log('predjeti', pred, await text(a, '#huk'), '|', await text(a, '#zvp')); await sn(a, 'poradi');
  // výpadek spojení uprostřed: po návratu je to pořád tentýž jezdec
  m.vypadek(b, true); await cekej(3500); m.vypadek(b, false); await dokud(a, () => [...sim.zavodApi.z.L.values()].every(q => !q.pryc)); await cekej(500);
  console.log('vypadek', (await v(a, () => sim.zavodApi.z.L.size)) == 2 && (await v(b, () => sim.zavodApi.z.stav == 3 && sim.zavodApi.z.f == 2)));

  await dojed(b, 2); const v1 = await dokud(b, () => !document.getElementById('pan').hidden);
  console.log('cil 1', v1, /1\. ze 3/.test(await text(b, '#pt')), await text(b, '#pt'), await v(b, () => sim.postup.hv[21])); await sn(b, 'vysledky1');
  await dojed(a); await dokud(a, () => !document.getElementById('pan').hidden);
  console.log('cil 2', /2\. ze 3/.test(await text(a, '#pt')), await text(a, '#pt'));
  // třetí to vzdá, tabulka se ostatním doplní v otevřeném okně
  await v(c, () => { document.getElementById('ubtn').click(); document.querySelector('#pu [data-u=x]').click() });
  const vzd = await dokud(b, () => /Ota ?vzdáno/.test(document.getElementById('zvv').textContent)), T = await Promise.all([a, b].map(p => text(p, '#zvv')));
  console.log('vysledky', vzd && /^1\..*Ema <b>.*2\.Ty.*3\.Ota/.test(T[0]) && /^1\.Ty.*2\.Karel.*3\.Ota/.test(T[1]), T.join(' | ')); await sn(b, 'vysledky2');
  console.log('uklid', await v(a, () => sim.auta.length > 5 && document.getElementById('zvp').hidden), await v(c, () => sim.auta.length > 5 && !sim.hra.mise && document.getElementById('zvp').hidden));

  // odveta: pořadatel odejde, závod se zruší všem
  await v(b, () => document.querySelector('#pu [data-u="21"]').click());
  for (const p of [a, c]) await v(p, () => (document.getElementById('pan').hidden = true));
  await dokud(a, () => !document.getElementById('zvn').hidden); await v(a, () => document.querySelector('#zvn .zn').click()); await dokud(b, () => sim.zavodApi.z.L.size == 1);
  await v(b, () => [...document.querySelectorAll('#zvn button')].find(b => b.textContent == 'Zrušit závod').click());
  console.log('zruseno', await dokud(a, () => !sim.hra.mise && !sim.zavodApi.z), await dokud(c, () => document.getElementById('zvn').hidden), await v(a, () => sim.auta.length > 5));
  // nikdo se nepřidá
  await v(c, () => { sim.ukol(21); sim.zavodApi.z.start = performance.now() + 1500 });
  console.log('sam', await dokud(c, () => !sim.hra.mise && /Nikdo se nepřidal/.test(sim.hra.zpr)));

  // zlomyslná data nic nerozbijí
  const X = [null, 5, 'x', [], [1, 2, 3], [1, 1, 1, 0, 0, 1e15], [1, 1, 9, 0, 0, 0], [1.5, 1, 1, 0, 0, 0], [1, 1, 3, 99, 0, 0], [1, 1, 3, 0, 50, 0], { length: 6 }, ['1', 1, 1, 0, 0, 0]].map((zv, i) => m.umely({ v: 1, a: { v: 1, n: 'Z' + i, t: 1 }, av: 1, p: [1, 0, 10000, 900, 2000], zv }));
  await cekej(900); console.log('zlomyslni', await v(b, () => document.getElementById('zvn').hidden && [...sim.sit.hraci.values()].filter(h => /^Z\d/.test(h.jmeno)).every(h => !h.zv))); X.forEach(x => x.odejdi());
  // bez společné hry se závod nespustí a řekne proč
  m.ukonci(a, 'revoked'); await dokud(a, () => sim.sit.stav == 'chyba'); await v(a, () => sim.ukol(21)); console.log('bez spojeni', await v(a, () => !sim.hra.mise && /společnou hru/.test(sim.hra.zpr)));
  await konec();
})().catch(e => { console.log('PE test', e.stack); process.exit(1) });
