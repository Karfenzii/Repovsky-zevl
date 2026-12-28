// Závod s kamarády na telefonu: pozvánka, start a pořadí jsou celé na obrazovce a nekryjí ovládání.
(async () => {
  const OUT = require('path').join(__dirname, 'out') + '/',
    v = (p, f, x) => p.evaluate(f, x),
    cekejM = (p, n) => p.waitForTimeout(n),
    dokud = (p, f, x, t = 20000) => p.waitForFunction(f, x, { timeout: t, polling: 50 }).then(() => true, () => false);
  await Promise.all([[390, 844], [360, 640], [844, 390], [667, 375]].map(async ([w, h]) => {
    const m = require('./_mistnost.cjs')(), { stranky: [p], konec } = await m.hra(1, { w, h, kresli: 0, kontext: { hasTouch: true, isMobile: true } });
    await v(p, () => { document.body.classList.add('dotyk'); document.getElementById('otocn').click(); Object.assign(sim.hra, { px: 100, pz: 20 }) });
    const L = [0, 1, 2, 3, 4].map(i => m.umely({ v: 1, a: { v: 1, n: 'Dlouhé jméno ' + i, t: i }, av: 1, p: [1, 1, 7000 - i * 600, 900, 3400 + i * 100], zv: [77, 100 + i, i ? 2 : 1, i, 0, i ? 0 : 38000] })),
      kryje = q => v(p, q => {
        const R = s => { const e = document.querySelector(s); return e && e.offsetWidth && getComputedStyle(e).visibility != 'hidden' ? e.getBoundingClientRect() : null }, a = R(q), o = [];
        if (!a) return 'neni videt';
        if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) o.push('ven');
        for (const s of ['#hs', '#hm', '#hmap', '#hryc', '#smer', '#hzpr', '#koule', '#kos', '#hrad', '#hlas', '#zvp', '#zvn']) { const b = s != q && R(s); if (b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) o.push(s) }
        return o.join() || 'cisto';
      }, q),
      sn2 = async n => { await v(p, () => new Promise(o => { window.KRESLI = 1; let n = 3; const f = () => (n-- ? requestAnimationFrame(f) : o()); f() })); await p.screenshot({ path: OUT + `z_zavodm_${w}_${n}.jpg`, type: 'jpeg', quality: 85 }); await v(p, () => (window.KRESLI = 0)) };
    await dokud(p, () => !document.getElementById('zvn').hidden); const k1 = await kryje('#zvn'); await sn2('pozvanka');
    await p.locator('#zvn .zn').tap(); await dokud(p, () => sim.zavodApi.z?.L.size == 5); await cekejM(p, 600); const k2 = await kryje('#zvn'); await sn2('start');
    await v(p, () => (sim.zavodApi.z.start = performance.now() + 500)); await dokud(p, () => sim.zavodApi.z.stav == 3); L.forEach((x, i) => x.presence({ zv: [77, 100 + i, 3, i, i > 2 ? 1 : 0, 0] })); await cekejM(p, 1500); const k3 = await kryje('#zvp'); await sn2('jizda');
    console.log('mobil', w, k1, k2, k3, await v(p, () => document.querySelectorAll('#zvp div').length)); await konec();
  }));
})().catch(e => { console.log('PE test', e.stack); process.exit(1) });
