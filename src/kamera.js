// ---------- kamera a ovládání ----------
let let_ = null;
const kl = {},
  smerP = { y: 0, p: 0 };
function pohled(m, hned) {
  misto = m;
  const [, , , r, uh] = MISTA[m],
    [x, z] = D.mista[m],
    y = vyska(x, z),
    c = new THREE.Vector3(x, y, z),
    k = innerWidth < innerHeight ? 1.25 : 1,
    u = uh,
    e = new THREE.Vector3(x + Math.sin(u) * r * 0.85 * k, y + r * 0.62 * k, z + Math.cos(u) * r * 0.85 * k);
  if (pes) chodit(false);
  if (hned || klid) {
    cam.position.copy(e);
    orb.target.copy(c);
  } else let_ = { t: 0, a: cam.position.clone(), b: e, c: orb.target.clone(), d: c };
  popis();
}
function popis() {
  const q = MISTA[misto];
  // zastavení s doporučeními patří jen k návrhu (?navrh); jinak panel ukazuje jen záplavu a nápovědu k procházce
  document.body.classList.toggle('zapl', zaplava.visible);
  $('it').textContent = NAVRH ? misto + '. ' + q[0] : 'Stoletá voda';
  $('ip').textContent = !NAVRH ? '' : navrh ? q[2] : q[1];
  $('iz').textContent = zaplava.visible
    ? 'Rozsah stoleté vody podle VÚV TGM. Hloubku data neuvádějí.'
    : navrh
      ? 'Návrh, vzhled prvků je ilustrativní.'
      : '';
  document.querySelectorAll('#mista button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m == misto));
}
function stav(n) {
  n = navrh = n && NAVRH;
  stZn = 6;
  trX = 1e9;
  txt('hst', n ? 'Návrh' : 'Dnes');
  $('dnes').setAttribute('aria-pressed', !n);
  $('navrh').setAttribute('aria-pressed', n);
  popis();
}
function chodit(on) {
  pes = on;
  document.body.classList.toggle('pes', on);
  $('walk').setAttribute('aria-pressed', on);
  orb.enabled = !on;
  let_ = null;
  if (on) {
    const [x, z] = D.mista[misto],
      s = [...Array(48).keys()]
        .map(i => {
          const r = [17, 12, 8][i >> 4],
            a = MISTA[misto][4] + ((i % 16) * Math.PI) / 8;
          return [Math.sin(a) * r, Math.cos(a) * r, a];
        })
        .find(([a, b]) => [0.25, 0.5, 0.75, 1, 1.15].every(k => volno(x + a * k, z + b * k))) || [0, 0, 0];
    cam.position.set(x + s[0], vyska(x + s[0], z + s[1]) + 1.7, z + s[1]);
    smerP.y = s[2];
    smerP.p = 0;
    $('it').textContent = 'Procházka';
    $('ip').textContent = 'Šipky nebo WASD chodí, tažením se rozhlížíš. Shift zrychlí.';
  } else {
    const v = new THREE.Vector3();
    cam.getWorldDirection(v);
    orb.target.copy(cam.position).addScaledVector(v, 30);
    orb.target.y = vyska(orb.target.x, orb.target.z);
    cam.position.y += 35;
    popis();
  }
}
const volno = (x, z) => {
  if (x > D.W / 2 - 4 && naVychode(x, z)) return !vyDum(x, z);
  const i = Math.floor(x + D.W / 2),
    j = Math.floor(z + D.H / 2);
  return i > 2 && j > 2 && i < D.W - 3 && j < D.H - 3 && blok[(j * D.W + i) * 4 + 3] < 100 && !zabradli(x, z);
};
// totéž bez plotů: ty mají v rastru po metru okraj navíc, hráč a auto se jich ptají přesně (plotU, plotAuta)
const volnoZdi = (x, z) => {
  if (x > D.W / 2 - 4 && naVychode(x, z)) return !vyDum(x, z);
  const i = Math.floor(x + D.W / 2),
    j = Math.floor(z + D.H / 2);
  return i > 2 && j > 2 && i < D.W - 3 && j < D.H - 3 && !blok[(j * D.W + i) * 4] && !zabradli(x, z);
};
function chuze(dt) {
  const r = (kl.ArrowLeft || 0) - (kl.ArrowRight || 0) - kou.x * 1.1,
    v = ((kl.ArrowUp || kl.KeyW || 0) - (kl.ArrowDown || kl.KeyS || 0) + kou.y * 1.5) * (kl.ShiftLeft ? 9 : 3.4) * dt,
    b = ((kl.KeyD || 0) - (kl.KeyA || 0)) * 3 * dt;
  smerP.y += r * 1.6 * dt;
  const s = Math.sin(smerP.y),
    c = Math.cos(smerP.y),
    x = cam.position.x - s * v + c * b,
    z = cam.position.z - c * v - s * b;
  if (volno(x, cam.position.z)) cam.position.x = x;
  if (volno(cam.position.x, z)) cam.position.z = z;
  cam.position.y += (vyska(cam.position.x, cam.position.z) + 1.7 - cam.position.y) * Math.min(1, dt * 10);
  cam.rotation.set(smerP.p, smerP.y, 0, 'YXZ');
}
function ovladani() {
  $('mista').innerHTML = Object.keys(MISTA)
    .map(m => `<button data-m="${m}" aria-label="${m}. ${MISTA[m][0]}" title="${MISTA[m][0]}">${m}</button>`)
    .join('');
  $('mista').onclick = e => e.target.dataset.m && pohled(+e.target.dataset.m);
  for (const m in MISTA) {
    const b = document.createElement('button');
    b.textContent = m;
    b.tabIndex = -1;
    b.title = MISTA[m][0];
    b.onclick = () => pohled(+m);
    $('zn').append(b);
    znac[m] = b;
  }
  $('dnes').onclick = () => stav(false);
  $('navrh').onclick = () => stav(true);
  $('walk').onclick = () => {
    chodit(!pes);
    $('ov').classList.remove('on');
  };
  const pr = (i, f) =>
    ($(i).onclick = () => {
      const n = $(i).getAttribute('aria-pressed') != 'true';
      $(i).setAttribute('aria-pressed', n);
      f(n);
    });
  pr('prov', n => (provoz = n));
  pr('voda', n => {
    zaplava.visible = n;
    if (!pes) popis();
  });
  pr('cisla', n => ($('zn').style.display = n ? '' : 'none'));
  $('men').onclick = () => $('men').setAttribute('aria-expanded', $('ov').classList.toggle('on'));
  $('cas').oninput = e => cas(+e.target.value);
  addEventListener('keydown', e => {
    if ((pes || (hra && $('pan').hidden)) && e.target.type != 'range') {
      if (e.code == 'Space' && e.target.tagName == 'BUTTON') return;
      kl[e.code] = 1;
      if (/^Arrow|Space/.test(e.code)) e.preventDefault();
    }
  });
  addEventListener('keyup', e => delete kl[e.code]);
  addEventListener('blur', () => {
    for (const k in kl) delete kl[k];
  });
  document.querySelectorAll('#chod button').forEach(b => {
    b.onpointerdown = e => {
      b.setPointerCapture(e.pointerId);
      kl[b.dataset.k] = 1;
    };
    b.onpointerup = b.onpointercancel = () => delete kl[b.dataset.k];
    b.oncontextmenu = e => e.preventDefault();
  });
  let t = null;
  const c = $('c');
  c.addEventListener('pointerdown', e => {
    let_ = null;
    if (pes || hra) {
      t = [e.clientX, e.clientY];
      c.setPointerCapture(e.pointerId);
    }
  });
  c.addEventListener('pointermove', e => {
    if (!t || (!pes && !hra)) return;
    if (hra) {
      const d = -(e.clientX - t[0]) * 0.005;
      hra.au ? (hra.co += d) : (hra.cr += d);
      hra.ct = 0;
      hra.cp = Math.max(-0.15, Math.min(0.9, hra.cp + (e.clientY - t[1]) * 0.004));
      t = [e.clientX, e.clientY];
      return;
    }
    smerP.y += (e.clientX - t[0]) * 0.004;
    smerP.p = Math.max(-1.2, Math.min(1.2, smerP.p + (e.clientY - t[1]) * 0.004));
    t = [e.clientX, e.clientY];
  });
  c.addEventListener('pointerup', () => (t = null));
  c.addEventListener('pointercancel', () => (t = null));
  c.addEventListener('wheel', () => (let_ = null), { passive: true });
}
function velikost() {
  const w = innerWidth,
    h = innerHeight;
  ren.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
// ---------- kamera za hráčem ----------
// Výšková maska zeleně: v každém metru spodek a vršek listí nad zemí (po čtvrt metru), keře od země
let listiM = null;
function zelenMaska() {
  const W = D.W,
    H = D.H;
  listiM = { a: new Uint8Array(W * H).fill(255), b: new Uint8Array(W * H) };
  const dej = (x, z, r, f) => {
    const X = x + W / 2,
      Z = z + H / 2;
    for (let j = Math.max(0, Math.floor(Z - r)); j <= Math.min(H - 1, Z + r); j++)
      for (let i = Math.max(0, Math.floor(X - r)); i <= Math.min(W - 1, X + r); i++) {
        const q = ((i + 0.5 - X) ** 2 + (j + 0.5 - Z) ** 2) / (r * r);
        if (q >= 1) continue;
        const [a, b] = f(Math.sqrt(1 - q)),
          k = j * W + i;
        listiM.a[k] = Math.min(listiM.a[k], Math.max(0, Math.floor(a * 4)));
        listiM.b[k] = Math.max(listiM.b[k], Math.min(255, Math.ceil(b * 4)));
      }
  };
  for (const [x, z, h, r] of D.stromy) dej(x, z, r * 1.12, e => [h * 0.6 - 0.41 * h * e, h * 0.6 + 0.41 * h * e]);
  for (const [x, z, h] of D.kere) dej(x, z, 1.35, () => [0, h * 1.05]);
}
// jak daleko od hráče může kamera být, než jí něco zakryje výhled: [vzdálenost, 1 = pevná zeď]
function pruhled(x, y, z, a, b, c, prisne) {
  if (!listiM) zelenMaska();
  const L = Math.hypot(a - x, b - y, c - z),
    n = Math.max(1, Math.ceil(L / 0.35));
  let venku = 0;
  if (!prisne && hra && L > 0.5) {
    const e = (a - x) / L,
      f = (c - z) / L;
    for (const [X, Z] of stozary) {
      const d = (X - x) * e + (Z - z) * f;
      if (d > 0.6 && d < L + 0.4 && d > L - 1.8 && Math.abs((X - x) * f - (Z - z) * e) < 0.24) return [d - 0.4, 1];
    }
  }
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      X = x + (a - x) * t,
      Y = y + (b - y) * t,
      Z = z + (c - z) * t,
      q = Math.floor(Z + D.H / 2) * D.W + Math.floor(X + D.W / 2);
    const v = Y - vyska(X, Z);
    // rastr střech má metrové buňky a přesahy: kde se dá stát, tam pod okapem zeď není
    if (strecha(X, Z) > Y - 0.35 && (prisne || v > 2.6 || !volno(X, Z))) return [L * t - (prisne ? 0.55 : 0.4), 1];
    // plot, vysoká zeď; pěšky i kmen stromu a zaparkované auto
    if (v < 2.3 && !volno(X, Z) && v < (nizky(X, Z) ? 1.45 : 2.3)) return [L * t - 0.4, 1];
    if (!prisne && hra && ((v < 3 && t * L > 0.5 && kmen(X, Z, 0.12)) || (v < 1.9 && uvnitr1(X, Z, stoji))))
      return [L * t - 0.45, 1];
    if (listiM.b[q] && v * 4 > listiM.a[q] - 1 && v * 4 < listiM.b[q] + 1) {
      // hráč sám stojí v keři nebo pod větvemi: první metry se nepočítají
      if (venku || t * L > 1.6) return [L * t - 0.5, 0];
    } else venku = 1;
  }
  return [L, 0];
}
function kameraKrok(dt, X, Z) {
  if (dum) return rdKamera(dt, X, Z);
  if (hra.mise?.va?.kamera) return hra.mise.va.kamera();
  const h = hra,
    au = h.au,
    kam = au?.userData.l > 6,
    v = Math.abs(h.v || 0),
    e = k => 1 - Math.exp(-dt * k);
  let R = h.pr;
  h.tres = Math.max(0, (h.tres || 0) - dt);
  if (au) {
    // dohled do zatáčky, ve smyku se kamera dívá, kam auto letí
    const [c, n] = vpred(h.r),
      vp = Math.hypot(h.vx, h.vz),
      be = h.v > 3 ? Math.atan2(h.vx * n - h.vz * c, h.v) : 0;
    R = h.r + meze(be, -0.7, 0.7) * 0.5 + (klid || h.v < 0 ? 0 : meze(h.w || 0, -1.3, 1.3) * 0.2);
    if (h.ct > 1.6 && (vp > 1 || h.ct > 12)) {
      h.co = uhel(h.co) * (1 - e(2.5));
      h.cp *= 1 - e(1.6);
    }
    h.cr += uhel(R - h.cr) * e(h.v < -0.8 ? 2.4 : 3.6 + Math.min(1.6, vp * 0.08));
    h.zad = (h.zad || 0) + ((h.v < -0.8 ? 1 : 0) - (h.zad || 0)) * e(2);
  } else h.zad = 0;
  // v letu kamera klesne a poodstoupí, po dopadu se jednou zhoupne
  h.ltk = (h.ltk || 0) + ((au && h.sk && !klid ? 1 : 0) - (h.ltk || 0)) * e(h.sk ? 6 : 4);
  if (h.kdv || h.kdy) {
    h.kdv += (-(h.kdy || 0) * 130 - h.kdv * 13) * Math.min(dt, 0.03);
    h.kdy = (h.kdy || 0) + h.kdv * Math.min(dt, 0.03);
    if (klid || !au || Math.abs(h.kdv) + Math.abs(h.kdy) < 0.004) h.kdv = h.kdy = 0;
  }
  const vz = au ? (kam ? 15 : 6.2 + (klid ? 0 : Math.min(1.5, v * 0.055)) + h.zad * 2 + h.ltk * 1.5) : 4.4,
    vy = au ? (kam ? 4.3 : 1.25 + h.zad * 1.1 - h.ltk * 0.55) : 0.65,
    zem = (h.sk ? Math.max(vyska(X, Z), au.position.y - 0.05) : vyska(X, Z)) + 1.1;
  // a v letu se kouká trochu z boku, ať je vidět vzduch pod koly
  let u = h.cr + h.co + (h.cu || 0) + h.ltk * 0.42,
    [c, n] = vpred(u);
  h.ky = h.ky === undefined || Math.abs(zem - h.ky) > 2.5 || !dt ? zem : h.ky + (zem - h.ky) * e(12);
  const y = h.ky + (h.kdy || 0),
    cp = Math.cos(h.cp),
    misto_ = (d, up) => [
      X - c * cp * d,
      Math.max(y + up + Math.sin(h.cp) * d, vyska(X - c * cp * d, Z - n * cp * d) + 0.7),
      Z - n * cp * d,
    ],
    zk = up => pruhled(X, y + (au ? 0.35 : 0.5), Z, ...misto_(vz, up), au);
  let niz = vy;
  // za autem je zeď: kamera auto obejde na nejbližší stranu, kde je na něj vidět
  if (au && dt) {
    const chce = kam ? 7 : 3.6;
    if (h.co || (h.cw = (h.cw || 0) - dt) <= 0) {
      h.cw = 0.25;
      const zpet = h.cu || 0,
        zkus = o => {
          [c, n] = vpred(h.cr + h.co + o);
          return zk(vy)[0];
        };
      let o = 0;
      if (Math.abs(h.co) < 0.1 && zkus(0) < chce + (h.cuc ? 1.2 : 0)) {
        for (const k of [0.45, 0.9, 1.35, 1.9, 2.5]) {
          const z = (h.cuc || 1) > 0 ? 1 : -1;
          if (zkus(k * z) >= chce) o = k * z;
          else if (zkus(-k * z) >= chce) o = -k * z;
          if (o) break;
        }
      }
      h.cuc = o;
      [c, n] = vpred(h.cr + h.co + zpet);
    }
    h.cu = (h.cu || 0) + ((h.cuc || 0) - (h.cu || 0)) * e(h.cuc ? 4 : 2);
  } else if (!au) h.cu = h.cuc = 0;
  let [d, zed] = zk(vy);
  // pod větvemi se kamera raději sníží, než aby vjela do listí
  if (d < vz - 0.3 && !zed && vy > 0.8) {
    const q = zk(0.75);
    if (q[0] > d + 0.5) {
      [d, zed] = q;
      niz = 0.75;
    }
  }
  d = meze(d, zed ? (au ? 0.9 : 0.15) : au ? (kam ? 8 : 3.4) : 2, vz);
  h.cn = (h.cn ?? niz) + (niz - (h.cn ?? niz)) * e(3);
  h.cd += (d - h.cd) * (d < h.cd ? (zed ? 1 : e(12)) : e(2.6));
  // těsně u zdi se kamera zvedne a dívá se dolů, hráč zůstane v záběru
  const tes = 1 - meze(h.cd / (au ? 3.6 : 2.4), 0, 1),
    P = misto_(h.cd, h.cn + tes * (au ? 1.6 : 2.1)),
    t = klid ? 0 : h.tres * 0.5;
  cam.position.set(P[0] + (Math.random() - 0.5) * t, P[1] + (Math.random() - 0.5) * t * 0.4, P[2] + (Math.random() - 0.5) * t);
  {
    const o = klid
      ? 0
      : Math.min(0.16, h.prom * 0.06) * Math.sin((h.dech || 0) * 1.1) + (h.toc > 0 ? Math.sin(h.dech * 4) * 0.05 * h.toc : 0);
    cam.up.set(Math.sin(o) * -n, Math.cos(o), Math.sin(o) * c);
  }
  const pr = au ? (kam ? 5 : 4) * (1 - tes) : 1.5 * (1 - tes * 0.5);
  cam.lookAt(X + c * pr, y + (au ? 0.3 : 0.45) - tes * 0.4, Z + n * pr);
  const fv = (innerWidth < innerHeight ? 68 : 56) + (au && !klid ? Math.min(13, v * 0.45) : 0);
  if (Math.abs(cam.fov - fv) > 0.2) {
    cam.fov += (fv - cam.fov) * Math.min(1, dt * 4 + 0.02);
    cam.updateProjectionMatrix();
  }
}
