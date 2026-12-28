// soutěž ve vaření guláše: pozvánka u ohniště, vaření tlačítky, porota před Radnicí, špatné vaření, zrušení; MOB=1 na telefonu na výšku, MOB=2 na šířku
const M = +process.env.MOB || 0;
require('./pomoc.cjs')(async (p, sn) => {
  const e = (f, a) => p.evaluate(f, a), z = M ? '_mob' + M : '';
  await e(() => {
    volne(); st(0.3);
    window.pust_ = k => { dispatchEvent(new KeyboardEvent('keydown', { code: k, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code: k, bubbles: true })); };
    // vaří jako pozorný hráč: přiloží, zamíchá a přidá v zeleném poli; do(o) skončí dřív
    window.var_ = (lin, az) => { const m = sim.hra.mise; let t = 0; for (; t < 200 && dal() && sim.hra.mise === m && m.f < 2; t += 1 / 30) {
      const o = m.va; if (o && !(o.start > 0) && !lin) { if (o.oh < 0.45) pust_('ArrowLeft'); if (o.dno > 0.55 && o.mi <= 0) pust_('KeyW'); if (o.n < 4 && o.p >= [12, 34, 56, 76][o.n] - 1) pust_('ArrowRight'); }
      sim.hraKrok(1 / 30); sim.krok(1 / 30, (window.T0 += 1 / 30)); if (o && az?.(o)) break; } return +t.toFixed(1); };
  });
  console.log('nabídka ' + (await e(() => { $_('ubtn').click(); const b = document.querySelector('#pu [data-u="22"]'), r = !!b && !b.disabled; $_('ubtn').click(); return r; })));
  const a = await e(() => { const h = sim.hra; if (h.au) { stuj(); sim.akce(); } h.px = 93.2; h.pz = -84; st(0.3); const x = 92.8 + Math.cos(0.95) * 0.98, z = -91.7 + Math.sin(0.95) * 0.98; const t = jdi(x, z, { r: 0.5, max: 20 }); st(0.2); const v = sim.bodBlizko()?.[3]; sim.akce(); st(1); return { t, v, i: h.mise?.i, f: h.mise?.f, zad: $_('hzpr').textContent, tl: [...document.querySelectorAll('#tov button')].map(b => b.firstChild.textContent).join() }; });
  await sn('gulas_zadani' + z);
  console.log('pozvánka ' + (/uvařit guláš/.test(a.v) && a.i === 22 && a.f === 1) + ' zadání ' + (/zeleném poli/.test(a.zad) && a.tl == 'Přiložit,Míchat,Přidat cibuli'), JSON.stringify(a));
  const k = await e(() => { const q = [...document.querySelectorAll('#tov button,#tovo')].map(b => b.getBoundingClientRect()); let n = 0; q.forEach((a, i) => q.slice(i + 1).forEach(b => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) n++; })); return [n, q.every(r => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight)]; });
  console.log('tlačítka se nekryjí ' + (!k[0] && k[1]));
  const b = await e(() => { const h = sim.hra; var_(1, o => o.start <= 0); const x = h.px; sim.kl.KeyW = 1; pust_('ArrowRight'); st(0.5); delete sim.kl.KeyW; const o = h.mise.va; return { stoji: Math.abs(h.px - x) < 0.1, brz: o.brz, n: o.n, t: $_('tovh').textContent }; });
  console.log('brzy nepustí ' + (b.stoji && b.brz === 1 && b.n === 0 && /brzy/.test(b.t)), JSON.stringify(b));
  await e(() => var_(0, o => o.p > 57 && o.mi > 0)); await sn('gulas_vareni' + z);
  const d = await e(() => { const h = sim.hra, m = h.mise; const t = var_(); st(1); return { t, f: m.f, body: m.body, cil: $_('smerp').textContent + ' ' + $_('smern').textContent, tl: $_('tov').hidden && $_('tovo').hidden, tr: document.body.classList.contains('tovarna') }; });
  await sn('gulas_nese' + z);
  console.log('uvařeno ' + (d.f === 2 && d.body.length === 3 && d.body[0] + d.body[1] + d.body[2] >= 25 && /Dones guláš/.test(d.cil) && d.tl && !d.tr), JSON.stringify(d));
  const f = await e(() => { const h = sim.hra, t = jdi(...h.cil, { r: 1, max: 60, beh: 1 }); st(4.2); return { t, f: h.mise?.f, pos: [h.px, h.pz], hl: $_('tovh').textContent }; });
  await sn('gulas_porota' + z);
  console.log('porota ' + (f.f === 3 && /z 10/.test(f.hl)), JSON.stringify(f));
  const g = await e(() => { st(5); return { pt: $_('pt').textContent, hv: sim.postup.hv[22], rek: sim.postup.rek.gulas, kc: sim.hra.pen, akt: !!sim.hra.akt, tr: document.body.classList.contains('tovarna') }; });
  await sn('gulas_konec' + z);
  console.log('konec ' + (/^Hotovo\. [123]\. místo, \d+ bodů z 30\. Soupeři mají \d+ a \d+\..*\+/.test(g.pt) && g.hv >= 2 && g.rek >= 25 && g.kc > 100 && !g.akt && !g.tr), JSON.stringify(g));
  // kdo nic nedělá, dozví se proč to nevyšlo
  const c = await e(() => { document.querySelector('#pu [data-u=v]').click(); const x = 92.8 + Math.cos(0.95) * 0.98, z = -91.7 + Math.sin(0.95) * 0.98; const h = sim.hra; h.px = x; h.pz = z; sim.ukol(22); st(0.5); const t = var_(1); const m = h.mise; const bd = m.body; [h.px, h.pz] = h.cil; st(9); return { t, bd, pt: $_('pt').textContent }; });
  console.log('neúspěch ' + (/^Nevyšlo to\. 3\. místo, \d+ bod.*Na hvězdu je potřeba 15\. Příště hlavně/.test(c.pt)), JSON.stringify(c));
  // zrušení uprostřed vaření po sobě uklidí a jde zase chodit, i ukončení ovladačem
  const u = await e(() => { const r = []; const h = sim.hra; const zac = () => { document.querySelector('#pu [data-u=v]')?.click(); h.px = 93.4; h.pz = -90.9; sim.ukol(22); var_(1, o => o.start <= 0); }; zac(); r.push(h.mise.f === 1); $_('ubtn').click(); document.querySelector('#pu [data-u=x]').click(); st(0.3); r.push(!h.akt && !h.mise && $_('tov').hidden && !document.body.classList.contains('tovarna')); const x = h.pz; sim.kl.KeyW = 1; h.cr = -Math.PI / 2; st(1); pust(); r.push(Math.abs(h.pz - x) > 0.5); zac(); sim.akce(); r.push(/nedovařený/.test($_('pt').textContent) && !h.akt && !h.mise); $_('pu').querySelector('[data-u=v]').click(); st(0.3); r.push(!document.body.classList.contains('tovarna')); return r; });
  console.log('zrušení ' + u.every(Boolean), JSON.stringify(u));
}, M ? (M == 2 ? { mob: 1, w: 844, h: 390 } : { mob: 1 }) : {});
