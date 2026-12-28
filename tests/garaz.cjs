// Garáž: vjezd autem i příchod pěšky, zkoušení a koupě dílů, peníze, silnější motor, uložení, poškozený zápis a co z toho vidí spoluhráč
require('./pomoc.cjs')(async (p, sn, nacti) => {
  const e = (f, a) => p.evaluate(f, a), v = (n, ok, ...x) => console.log(n, !!ok, JSON.stringify(x));
  await p.setViewportSize({ width: 844, height: 390 });
  const zaklad = () => e(() => {
    window.muj = () => (sim.hra.au?.userData.moje ? sim.hra.au : sim.stoji.find(q => q.userData.moje));
    window.kl_ = n => document.querySelector(`#pu [data-n="${n}"]`).click();
    window.jeG = () => !document.getElementById('pan').hidden && document.getElementById('pan').classList.contains('gar');
    window.barva_ = () => muj().material.color.getHexString();
    window.postav = (x, z) => { const h = sim.hra; Object.assign(h, { x, z, r: 0, cr: 0, vx: 0, vz: 0, v: 0, w: 0, avys: null }); };
    volne(); st(0.1); sim.hra.zam = null;
  });
  await zaklad();
  const r = await e(() => {
    const h = sim.hra, g = sim.garMisto(), V = {};
    // z nabídky míst a v souladu s vraty
    const M = sim.MISTA2.findIndex(q => q[0] == 'Garáž'); V.misto = [M >= 0 && Math.hypot(sim.MISTA2[M][2] - g.x, sim.MISTA2[M][3] - g.z) < 0.5, M];
    h.pen = 1000; kAutu(); sim.kamDal(M); const vede = !!h.nav && h.cil[0] == sim.MISTA2[M][2];
    postav(g.x + 1, g.z + 0.3); h.vx = 6; sim.hraKrok(1 / 60); const jede = jeG(); h.vx = h.vz = 0; h.v = 0; st(0.3);
    V.vjezd = [vede && !jede && jeG() && Math.hypot(h.x - g.x, h.z - g.z) < 0.1 && sim.mistoAuta(h.x, h.z, h.r, 4.5) && !h.cil, vede, jede];
    // zkoušení nic nestojí a po zavření zmizí
    const b0 = barva_(); kl_(1); const b1 = barva_(); document.getElementById('panz').click(); V.zkus = [b1 != b0 && barva_() == b0 && h.pen == 1000 && !jeG(), b0, b1];
    st(1); const znovu = jeG(); document.getElementById('hzpr').click(); V.okno = [!znovu && jeG(), document.getElementById('hzpr').textContent];
    kl_(1); kl_('koupit'); V.lak = [h.pen == 750 && barva_() == b1 && sim.garS.b[0] == 1, h.pen];
    kl_(0); const zpet = barva_() == b0; kl_(1); V.zdarma = [zpet && barva_() == b1 && h.pen == 750 && !document.querySelector('#pu [data-n=koupit]')];
    kl_('k'); kl_(1); kl_('koupit'); V.kola = [h.pen == 450 && muj().material.defines?.KOLA_ == 1 && muj().material.kn.value == 5, h.pen];
    kl_('m'); kl_(2); kl_('koupit'); V.nema = [h.pen == 450 && sim.garS.m[0] == 0 && sim.garS.m[1].length == 1 && /nemáš/.test(document.getElementById('pu').textContent)];
    h.pen = 2200; kl_('m'); kl_(2); kl_('koupit'); V.motor = [h.pen == 0 && sim.garMotor().mx > 38, h.pen];
    V.vypis = [sim.sklad.cti('vypis').slice(0, 3).map(q => q[1]).join() == 'Motor: Závodní,Kola: Stříbrná,Lak: Červená' && sim.sklad.cti('vypis').slice(0, 3).every(q => q[0] < 0)];
    return V;
  });
  await p.waitForTimeout(700); await sn('garaz_sirka');
  // na ležatém telefonu je koupě vidět bez posouvání
  const vid = await e(() => { kl_('b'); sim.hra.pen = 900; kl_(8); const q = document.querySelector('#pu [data-n=koupit]').getBoundingClientRect(); return [q.bottom <= innerHeight && q.top >= 0 && q.height > 30, q.top, q.bottom]; });
  for (const k in r) v({ misto: 'místo sedí', vjezd: 'vjezd otevře', zkus: 'zkoušení zdarma', okno: 'znovu klepnutím', lak: 'lak koupen', zdarma: 'střídání zdarma', kola: 'kola koupena', nema: 'bez peněz nic', motor: 'motor koupen', vypis: 've výpisu' }[k], ...r[k]);
  v('koupit je vidět', ...vid);
  // zavodní motor je rychlejší, vrací se i do běžné jízdy; kamera hráče je zpátky
  const j = await e(() => {
    const h = sim.hra; document.getElementById('panz').click(); st(0.2);
    const jizda = m => { const M = sim.garS.m[0]; sim.garS.m[0] = m; postav(206, -600); h.r = h.cr = Math.PI / 2; sim.kl.KeyW = 1; for (let i = 0; i < 150; i++) sim.hraKrok(1 / 60); pust(); sim.garS.m[0] = M; const v = h.v; h.vx = h.vz = 0; return v; };
    const a = jizda(0), b = jizda(2); return [b > a * 1.15 && a > 8 && !sim.cam.view?.enabled, a, b];
  });
  v('motor zrychlí', ...j);
  // co by dostal spoluhráč: jen ve vlastním autě
  const la = await e(() => { const h = sim.hra, a = sim.garVen(h.au); stuj(); sim.akce(); return [a?.join() == '1,1' && sim.garVen(h.au) === null && [null, [1], [99, 0], [0, -1], ['1', 1], [1.5, 0], {}].every(q => sim.garOver(q) === null) && !!sim.garOver([3, 2]), a]; });
  v('po síti', ...la);
  // po načtení zůstane, pěšky se auto přistaví a hráč v něm nestojí
  await nacti(); await zaklad();
  const n = await e(() => { const h = sim.hra, g = sim.garMisto(), a = [sim.garS.b[0], sim.garS.k[0], sim.garS.m[0], barva_()]; h.px = g.x; h.pz = g.z; h.v = 0; st(0.3); const m = muj().position; return [[a.slice(0, 3).join() == '1,1,2' && a[3] != 'c30f71', a], [jeG() && !h.au && Math.hypot(m.x - g.x, m.z - g.z) < 0.1 && Math.hypot(h.px - g.x, h.pz - g.z) > 2 && sim.volno(h.px, h.pz), h.px - g.x]]; });
  v('po načtení zůstane', ...n[0]); v('pěšky přistaví', ...n[1]);
  await p.setViewportSize({ width: 390, height: 844 }); await e(() => kl_('k')); await p.waitForTimeout(700); await sn('garaz_vyska');
  // poškozený zápis hru nerozbije
  await e(() => sim.sklad.pis('garaz', { b: [77, [1, 'x', -3, 99]], k: 'nic', m: [2, null] })); await nacti(); await zaklad();
  v('vadný zápis', await e(() => JSON.stringify(sim.garS) == '{"b":[0,[0,1]],"k":[0,[0]],"m":[0,[0]]}'), await e(() => sim.garS));
}, { mob: 1, w: 844, h: 390 });
