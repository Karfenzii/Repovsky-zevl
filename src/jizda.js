// ---------- fyzika auta, nastupování, srážky, provoz kolem hráče ----------
function svetlomet(q) {
  if (!svet) return;
  svet.visible = !!q && noc_ > 0.15;
  if (!svet.visible) return;
  const [c, n] = vpred(q.rotation.y),
    p = q.position,
    l = q.userData.l / 2;
  svet.intensity = 2.6 * noc_;
  svet.position.set(p.x + c * (l - 0.2), p.y + 1.1, p.z + n * (l - 0.2));
  svet.target.position.set(p.x + c * (l + 16), p.y - 0.6, p.z + n * (l + 16));
  svet.target.updateMatrixWorld();
}

function mistoAuta(x, z, r, l) {
  const [c, n] = vpred(r);
  for (let a = -l / 2; a <= l / 2 + 0.01; a += l / 4)
    for (const b of [-0.9, 0.9]) if (!volnoZdi(x + c * a - n * b * -1, z + n * a - c * b)) return false;
  for (let a = -l / 2 + 0.8; a < l / 2; a += 1.4) if (kmen(x + c * a, z + n * a, 0.85)) return false;
  return !plotAuta(x, z, r, l);
}

function naSilnici(q, n, k) {
  const p = graf.N[n],
    e = graf.N[k >= 0 ? k : graf.E[n][0][0]],
    r = Math.atan2(-(e[1] - p[1]), e[0] - p[0]),
    o = [1.5, 0.8, 0, -1.2].find(o => mistoAuta(p[0] + Math.sin(r) * o, p[1] + Math.cos(r) * o, r, q.userData.l)) ?? 0,
    x = p[0] + Math.sin(r) * o,
    z = p[1] + Math.cos(r) * o;
  q.rotation.set(0, r, 0);
  q.position.set(x, vyska(x, z) + 0.05, z);
  if (hra?.au === q)
    Object.assign(hra, {
      x,
      z,
      r,
      vx: 0,
      vz: 0,
      w: 0,
      st: 0,
      cr: r,
      avys: null,
      uv: 0,
      rg: 1,
      tk: undefined,
      tp: undefined,
    });
}

function vratit(q) {
  const u = q.userData,
    i = stoji.indexOf(q);
  if (i >= 0) stoji.splice(i, 1);
  q.rotation.set(0, 0, 0);
  u.s = blizkoR(u.t, q.position)[0];
  u.v = 0;
  auta.push(q);
}

const NASTUP_ = {
  kamion: 'Kamion. Brzdí pomalu.',
  bus: 'Autobus. Brzdí pomalu.',
  traktor: 'Traktor. Nespěchá.',
};
function nastup(q) {
  const h = hra,
    i = auta.indexOf(q);
  if (i >= 0) auta.splice(i, 1);
  const j = stoji.indexOf(q);
  if (j >= 0) stoji.splice(j, 1);
  h.au = q;
  h.x = q.position.x;
  h.z = q.position.z;
  h.r = q.rotation.y;
  Object.assign(h, {
    vx: 0,
    vz: 0,
    w: 0,
    st: 0,
    zl: 0,
    ax: 0,
    rg: 1,
    gl: 0,
    bl: 0,
    avys: null,
    uv: 0,
    tk: undefined,
    tp: undefined,
  });
  Object.assign(q.userData, { vx: 0, vz: 0, w: 0, rx: 0, rz: 0 });
  ozivit(q);
  h.co = 0;
  pan.visible = false;
  document.body.classList.add('vauta');
  zprava(
    q.userData.moje
      ? 'Tvoje auto'
      : q.druh_ in NASTUP_
        ? NASTUP_[q.druh_]
        : q.userData.park
          ? 'Půjčené auto'
          : 'Půjčené auto. Řidič počká.',
  );
}

function vystup(tvrde) {
  const h = hra,
    q = h.au,
    v = Math.hypot(h.vx, h.vz);
  if (!tvrde && v > 4) return zprava('Nejdřív zastav');
  const [c, n] = vpred(h.r);
  let ok = 0;
  for (const [a, b] of [
    [0, 1.9],
    [0, -1.9],
    [-q.userData.l / 2 - 1, 0],
    [q.userData.l / 2 + 1, 0],
  ]) {
    const x = h.x + c * a + n * b,
      z = h.z + n * a - c * b;
    if (volno(x, z)) {
      h.px = x;
      h.pz = z;
      ok = 1;
      break;
    }
  }
  if (!ok && !tvrde) return zprava('Tady nejdou otevřít dveře');
  h.pr = h.cr = h.r;
  if (h.sk) q.position.y = vyska(h.x, h.z) + 0.05;
  h.au = h.sk = null;
  h.bok = h.v = h.smy = h.blik = 0;
  q.material.us?.value.set(0, 0);
  if (q.material.uk) q.material.uk.value.z = q.material.uk.value.w = 0;
  Object.assign(q.userData, { vx: 0, vz: 0, w: 0 });
  stoji.push(q);
  pan.visible = true;
  document.body.classList.remove('vauta');
}

function nejblizsi() {
  const h = hra;
  let m = 2.6,
    o = null;
  for (const q of [...stoji, ...auta]) {
    const [c, n] = vpred(q.rotation.y),
      dx = h.px - q.position.x,
      dz = h.pz - q.position.z,
      a = Math.max(0, Math.abs(dx * c + dz * n) - q.userData.l / 2),
      b = Math.max(0, Math.abs(dx * n - dz * c) - 0.95),
      d = Math.hypot(a, b);
    if (d < m && (q.userData.v || 0) < 5) {
      m = d;
      o = q;
    }
  }
  return o;
}

function navrat() {
  const h = hra;
  if (!h || h.akt) return;
  if (dum?.hra) return (haZrus(), zprava('Směna zrušena'));
  if (dum) return rdVen();
  if (h.mise?.z?.navrat) return h.mise.z.navrat();
  if (h.au) {
    {
      const n = uzel(h.x, h.z);
      naSilnici(h.au, n, h.nav ? h.nav.p[n] : -1);
    }
    zprava(h.au.rozbite ? 'Zpátky na silnici, auto je vyklepané' : 'Zpátky na silnici');
    opravAuto(h.au);
  } else {
    // z parkoviště na drift by nejbližší silnice byla daleko
    if (h.mise?.i == 4) autoNaDrift();
    else naSilnici(moje, uzel(h.px, h.pz));
    opravAuto(moje);
    zprava(h.mise?.i == 4 ? 'Tvoje auto stojí na parkovišti' : 'Tvoje auto stojí na silnici');
  }
}

// ---- překážky kolem auta
// normála k autu, když bod leží v překážce: součet směrů, kde je volno
function normala(x, z) {
  let a = 0,
    b = 0;
  for (const r of [0.7, 1.4, 2.2])
    for (let i = 0; i < 12; i++) {
      const c = Math.cos(i * 0.5236),
        s = Math.sin(i * 0.5236);
      if (volnoZdi(x + c * r, z + s * r)) {
        a += c / r;
        b += s / r;
      }
    }
  const l = Math.hypot(a, b);
  return l > 0.05 ? [a / l, b / l] : null;
}
const kmenN = (x, z, r) => {
  const a = Math.floor(x / 4),
    b = Math.floor(z / 4);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      for (const k of kmeny[a + i + ',' + (b + j)] || [])
        if ((!k[3] || navrh) && Math.hypot(k[0] - x, k[1] - z) < k[2] + r) return k;
  return null;
};
function dotykAuta(x, z, r, l) {
  const [c, n] = vpred(r);
  let a = 0,
    b = 0,
    p = 0,
    q = 0,
    m = 0;
  const dej = (N, X, Z) => {
    a += N[0];
    b += N[1];
    p += X;
    q += Z;
    m++;
  };
  const V = [];
  if (plotAuta(x, z, r, l, V)) for (const [e, f, X, Z] of V) dej([e, f], X, Z);
  for (let u = -l / 2; u <= l / 2 + 0.01; u += l / 4)
    for (const v of [-0.9, 0.9]) {
      const X = x + c * u + n * v,
        Z = z + n * u - c * v;
      if (!volnoZdi(X, Z)) {
        const N = normala(X, Z) || [(x - X) / Math.hypot(x - X, z - Z), (z - Z) / Math.hypot(x - X, z - Z)];
        dej(N, X, Z);
      }
    }
  for (let u = -l / 2 + 0.8; u < l / 2; u += 1.4) {
    const X = x + c * u,
      Z = z + n * u,
      k = kmenN(X, Z, 0.85);
    if (k) {
      const e = Math.hypot(X - k[0], Z - k[1]) || 1;
      dej([(X - k[0]) / e, (Z - k[1]) / e], k[0] + ((X - k[0]) / e) * k[2], k[1] + ((Z - k[1]) / e) * k[2]);
    }
  }
  if (!m) return null;
  let e = Math.hypot(a, b);
  if (e < 0.1) {
    a = x - p / m;
    b = z - q / m;
    e = Math.hypot(a, b) || 1;
  }
  return [a / e, b / e, p / m, q / m];
}
// nejbližší volné místo; auto, které stojí v překážce nebo se zaklínilo, se k němu samo vysune
function volneMisto(x, z, r, l, od = 0.3) {
  for (let d = od; d < 7; d += 0.4)
    for (let i = 0; i < 16; i++) {
      const X = x + Math.cos(i * 0.3927) * d,
        Z = z + Math.sin(i * 0.3927) * d;
      for (const o of [0, 0.35, -0.35, 0.8, -0.8]) if (mistoAuta(X, Z, r + o, l)) return [X, Z, r + o];
    }
  return null;
}

// ---- krok jízdy
const parAuta = q => (q === moje ? garMotor() : q.userData.l > 6 ? KAMION_ : q.druh_ == 'traktor' ? TRAKTOR_ : AUTO_),
  povrch = (x, z, dr) => (dr ? PLAC : naTrave(x, z) ? TRAVA : ASFALT);
// kruhy podél auta pro srážky aut mezi sebou
const kruhyAuta = (x, z, r, l) => {
  const [e, s] = vpred(r),
    k = Math.max(2, Math.round(l / 2.2)),
    R = [];
  for (let i = 0; i < k; i++) {
    const t = (i / (k - 1) - 0.5) * (l - 1.9);
    R.push([x + e * t, z + s * t]);
  }
  return R;
};
function autoKrok(dt) {
  const n = Math.max(1, Math.ceil(dt * 60 - 1e-6));
  for (let i = 0; i < n && hra.au; i++) jizdaKrok(dt / n);
  stojiKrok(dt);
  if (hra.au) karoserie(dt);
}
function jizdaKrok(dt) {
  const h = hra,
    q = h.au,
    L = q.userData.l,
    P = parAuta(q),
    volne = (x, z, r) => mistoAuta(x, z, r, L);
  const [c, n] = vpred(h.r),
    u = {
      g: +plyn() || 0,
      b: +brzda() || 0,
      ru: kl.Space ? 1 : 0,
      z: meze(vlevo(), -1, 1),
    },
    T = povrch(h.x, h.z, h.mise?.i == 4 || uvPoly(DRIFT, h.x, h.z)),
    o = Math.min(2, L * 0.3),
    skl = meze((vyska(h.x + c * o, h.z + n * o) - vyska(h.x - c * o, h.z - n * o)) / (2 * o), -0.25, 0.25);
  h.pov = T;
  vrakPedaly(h, u, dt);
  if (h.sk) {
    // ve vzduchu se nedá řídit ani brzdit
    h.r0 = h.r;
    h.r += (h.w || 0) * dt;
    h.ax = h.bok = h.smy = 0;
    // kola se nemají čeho chytit, motor se vytočí
    h.ot += ((u.g ? 1 : 0.35) - h.ot) * (1 - Math.exp(-dt * 5));
  } else fyzKrok(h, u, dt, P, T, skl);
  popAuto(h, L, dt);
  kereAuto(h, L, dt);
  detiAuto(h, L, dt);
  let I = 0;
  if (volne(h.x, h.z, h.r0)) {
    I = posun(h, dt, P, volne, (x, z, r) => dotykAuta(x, z, r, L));
    if (I && h.nab) lampaNaraz(h.nab, I);
    if (I && h.nab) promackniAuto(q, h.x, h.z, h.r, h.nab[2], h.nab[3], h.nab[0], h.nab[1], I);
    h.nab = null;
    // zaklíněné auto: řidič šlape a nic, po chvíli se kousek posune samo
    h.dt_ = h.dot ? 0.4 : Math.max(0, (h.dt_ || 0) - dt);
    h.uv = (u.g || u.b) && h.dt_ && Math.hypot(h.vx, h.vz) < 1.1 ? (h.uv || 0) + dt : 0;
    // opřené o překážku se auto pomalu dotočí za volantem, i když se nehýbe
    if (h.uv > 0.2 && Math.abs(u.z) > 0.2) {
      const r = h.r + Math.sign(u.z) * (u.b && !u.g ? -1 : 1) * 1.3 * dt;
      for (const o of [0, 0.06, 0.15])
        if (volne(h.x - c * o, h.z - n * o, r)) {
          h.x -= c * o;
          h.z -= n * o;
          h.r = r;
          h.uv = Math.min(h.uv, 1);
          break;
        }
    }
    // dlouhé popojíždění na místě: nápověda, jak ven
    if (!h.kot || Math.hypot(h.kot[0] - h.x, h.kot[1] - h.z) > 5) h.kot = [h.x, h.z, 0];
    if (h.dt_ && (u.g || u.b)) h.kot[2] += dt;
    if (h.kot[2] > 5 && h.zt <= 0) {
      zprava(mysl() ? 'Uvázlo? R tě vrátí na silnici.' : 'Uvázlo? Zpět tě vrátí na silnici.');
      h.kot[2] = -5;
    }
    if (h.uv > 2) h.avys = volneMisto(h.x, h.z, h.r, L, 0.7);
  } else {
    h.vx *= 0.9;
    h.vz *= 0.9;
    h.avys ??= volneMisto(h.x, h.z, h.r, L);
    if (!h.avys) naSilnici(q, uzel(h.x, h.z), -1);
  }
  if (h.avys) {
    const [x, z, r] = h.avys,
      d = Math.hypot(x - h.x, z - h.z),
      k = Math.min(1, (3 * dt) / (d || 1));
    h.x += (x - h.x) * k;
    h.z += (z - h.z) * k;
    h.r += uhel(r - h.r) * k;
    h.vx = h.vz = h.w = 0;
    if (k >= 1) {
      h.avys = null;
      h.uv = 0;
    }
  }
  if (!h.sk || h.sk.y - h.sk.g < 1.2) I = Math.max(I, razyAut(h, q, L, P));
  const [e, s] = vpred(h.r);
  h.v = h.vx * e + h.vz * s;
  h.toc_ = ((h.toc_ || 0) + h.v * dt) % 1000;
  skokKrok(h, dt, L);
  if (I) naraz(I);
}
// srážky s ostatními auty: zaparkované se odsune, jedoucí zastaví a couvne ze stopy
function razyAut(h, q, L, P) {
  let I = 0,
    A = null;
  for (const w of [auta, stoji])
    for (const o of w) {
      const p = o.position,
        l = o.userData.l;
      if (o === q || !o.visible || Math.hypot(p.x - h.x, p.z - h.z) > (l + L) / 2 + 1) continue;
      A ??= kruhyAuta(h.x, h.z, h.r, L);
      let m = 1.86,
        N = null;
      for (const a of kruhyAuta(p.x, p.z, o.rotation.y, l))
        for (const b of A) {
          const dx = b[0] - a[0],
            dz = b[1] - a[1],
            d = Math.hypot(dx, dz) || 0.01;
          if (d < m) {
            m = d;
            N = [dx / d, dz / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          }
        }
      if (!N) continue;
      const u = o.userData;
      // sevření mezi jedoucím autem a zdí nebo opakované čelní srážky: po chvíli auto hráče pustí a odjede skrz
      if (u.duch > 0) continue;
      if (w === auta && (u.v || 0) < 1) {
        u.sev = Math.min(5, (u.sev || 0) + (u.kon > 0 ? KROK : 1.2));
        u.kon = 0.7;
        if (u.sev > 4) {
          u.sev = 0;
          u.duch = 7;
          continue;
        }
      }
      const [e, s] = vpred(o.rotation.y),
        jede = w === auta,
        t = {
          x: p.x,
          z: p.z,
          vx: jede ? e * (u.v || 0) + (u.rx || 0) : u.vx || 0,
          vz: jede ? s * (u.v || 0) + (u.rz || 0) : u.vz || 0,
          w: u.w || 0,
        },
        j = razDvou(h, P, t, parAuta(o), ...N),
        Mo = parAuta(o).m,
        X = h.x + N[0] * (1.86 - m),
        Z = h.z + N[1] * (1.86 - m);
      if (mistoAuta(X, Z, h.r, L)) {
        h.x = X;
        h.z = Z;
        A = null;
      } else if (!jede) {
        // za mnou je zeď, ustoupí to druhé
        t.vx -= N[0] * 0.6;
        t.vz -= N[1] * 0.6;
      }
      if (j > 0.05 || !jede) {
        if (jede) {
          // lehké opření zezadu nebo z boku jedoucí auto nezastaví, jinak by před ním oba zůstali stát
          if (j > 2 || N[0] * e + N[1] * s > 0.35) {
            u.rx = t.vx * 0.7;
            u.rz = t.vz * 0.7;
            u.v = 0;
            u.sok = j > 2 ? 4 : 1;
          }
        } else if (Math.hypot(t.vx, t.vz) > 0.15) {
          u.vx = t.vx;
          u.vz = t.vz;
          u.w = t.w;
        }
      }
      if (j > 2) {
        promackniAuto(q, h.x, h.z, h.r, N[2], N[3], N[0], N[1], j * 1.5);
        promackniAuto(o, p.x, p.z, o.rotation.y, N[2], N[3], -N[0], -N[1], (j * 1.5 * P.m) / Mo);
      }
      I = Math.max(I, j);
    }
  return I;
}
// odsunutá zaparkovaná auta dojíždějí třením
function stojiKrok(dt) {
  for (const q of stoji) {
    const u = q.userData;
    if (!u.vx && !u.vz) continue;
    const p = q.position,
      v = Math.hypot(u.vx, u.vz),
      k = Math.max(0, 1 - (6.5 * dt) / (v || 1)),
      x = p.x + u.vx * dt,
      z = p.z + u.vz * dt,
      r = q.rotation.y + (u.w || 0) * dt;
    if (mistoAuta(x, z, r, u.l)) {
      p.set(x, vyska(x, z) + 0.05, z);
      q.rotation.y = r;
      u.vx *= k;
      u.vz *= k;
      u.w = (u.w || 0) * k;
    } else {
      u.vx *= -0.2;
      u.vz *= -0.2;
      u.w = 0;
    }
    if (Math.hypot(u.vx, u.vz) < 0.1) u.vx = u.vz = u.w = 0;
  }
}
// výška, na které auto stojí: průměr kol, ale ne pod terénem uprostřed
function zemAuta(h, L) {
  const [c, n] = vpred(h.r),
    a = L * 0.3,
    b = 0.78;
  let y = 0;
  for (const u of [a, -a]) for (const v of [b, -b]) y += vyska(h.x + c * u + n * v, h.z + n * u - c * v) / 4;
  return Math.max(y, vyska(h.x, h.z) - 0.04);
}
// skok přes hrb mostu: auto se odlepí, když vozovka klesá rychleji, než stihne padat; h.sk je let
// { y výška, v svislá rychlost, g zem pod autem, d uletěno, x, z }
function skokKrok(h, dt, L) {
  if (!h.sk && !naMostu(h.x, h.z, 2)) return (h.gz = null);
  const G = zemAuta(h, L),
    s = h.sk;
  if (s) {
    const d = Math.hypot(h.x - s.x, h.z - s.z);
    // návrat na silnici uprostřed letu
    if (d > 3) return (h.sk = h.gz = null);
    const v = (G - s.g) / dt;
    s.d += d;
    s.t += dt;
    s.v -= TIHA * dt;
    s.y += s.v * dt;
    [s.x, s.z, s.g] = [h.x, h.z, G];
    if (s.y > G) return;
    h.sk = h.gz = null;
    dopadAuta(h, Math.max(0, v - s.v), s.d, s.t);
    return;
  }
  const o = h.gz,
    v = o ? (G - o.g) / dt : 0;
  if (o?.v > 0.5 && h.z > MOHUP[0] + 1.5 && h.z < MOHUP[1] - 1.5 && Math.abs(h.v) > 12 && v < o.v - TIHA * dt)
    h.sk = { y: o.g + (o.v - TIHA * dt) * dt, v: o.v - TIHA * dt, g: G, d: 0, t: 0, x: h.x, z: h.z };
  // první krok na mostě ještě nezná svislou rychlost
  h.gz = { g: G, v: o ? v : 0 };
}
// s je rychlost dopadu proti vozovce, d délka a t doba letu: nárazníky a kamera se zhoupnou, od kol se zapráší
function dopadAuta(h, s, d, t) {
  h.apv = (h.apv || 0) - Math.min(0.9, s * 0.16);
  h.tres = Math.max(h.tres || 0, Math.min(0.3, s * 0.045));
  h.kdv = -Math.min(2.6, s * 0.5);
  h.dos = Math.min(0.3, s * 0.06);
  zv('dopadAuta', s);
  if (!prach) prachInit();
  const [c, n] = vpred(h.r),
    a = h.au.userData.l * 0.3,
    k = Math.min(1, 0.35 + s * 0.1);
  for (let i = 0; i < 12; i++) {
    const e = i & 1 ? 0.85 : -0.85,
      f = i & 2 ? a : -a;
    // do stran od kol
    prasi(h.x + c * f + n * e, h.z + n * f - c * e, h.vx * 0.25 + n * e * 2.4, h.vz * 0.25 - c * e * 2.4, PRACH_S, 0.8 * k);
  }
  if (h.mise?.z?.dopad) h.mise.z.dopad(d, t);
  else if (d > 3 && !h.mise) skokVolny(d, t);
}
// karoserie na pérování: kola sledují terén, nástavba se kolébá podle přetížení
function karoserie(dt) {
  const h = hra,
    q = h.au,
    L = q.userData.l,
    [c, n] = vpred(h.r),
    a = L * 0.3,
    b = 0.78,
    V = (x, y) => vyska(h.x + c * x + n * y, h.z + n * x - c * y),
    pl = V(a, b),
    pp = V(a, -b),
    zl = V(-a, b),
    zp = V(-a, -b),
    k = 1 - Math.exp(-dt * (h.sk ? 5 : 16)),
    // v letu míří příď po dráze
    kl_ = h.sk
      ? Math.atan2(h.sk.v, Math.max(5, Math.abs(h.v))) * Math.sign(h.v) * 0.7
      : Math.atan((pl + pp - zl - zp) / 2 / (2 * a)),
    kp = Math.atan((pl + zl - pp - zp) / 2 / (2 * b));
  h.tk = (h.tk ?? kl_) + (kl_ - (h.tk ?? kl_)) * k;
  h.tp = (h.tp ?? kp) + (kp - (h.tp ?? kp)) * k;
  const cn = meze(h.w * h.v * 0.0062, -0.075, 0.075),
    cp = meze((h.ax || 0) * 0.0042, -0.045, 0.03);
  for (let i = Math.max(1, Math.ceil(dt * 60)), e = dt / i; i--;) {
    h.nv = (h.nv || 0) + ((cn - (h.nak || 0)) * 90 - (h.nv || 0) * 11) * e;
    h.nak = (h.nak || 0) + h.nv * e;
    h.apv = (h.apv || 0) + ((cp - (h.pch || 0)) * 90 - (h.apv || 0) * 10) * e;
    h.pch = (h.pch || 0) + h.apv * e;
  }
  const y = (h.sk ? h.sk.y : Math.max((pl + pp + zl + zp) / 4, vyska(h.x, h.z) - 0.04)) + 0.05,
    U = q.material.uk;
  q.position.set(h.x, y, h.z);
  if (U) {
    q.rotation.set(h.tp, h.r, h.tk, 'YZX');
    U.value.set(h.st, h.toc_ || 0, h.nak, h.pch);
  } else q.rotation.set(h.tp + h.nak, h.r, h.tk + h.pch, 'YZX');
  // blinkr sám: při pomalém zatáčení na silnici, zhasne s povolením volantu; zvuk ho čte z h.blik
  const zt = Math.abs(h.v) > 1 && Math.abs(h.v) < 9 && Math.abs(h.st) > 0.16 && h.pov === ASFALT ? Math.sign(h.st) : 0;
  h.bz = zt ? (h.bz || 0) + dt : 0;
  if (h.bz > 0.6) h.bd = 0.7;
  h.bd = Math.max(0, (h.bd || 0) - dt);
  h.blik = h.bd > 0 ? zt || h.blik || 0 : 0;
  h.bf = h.blik ? (h.bf || 0) + dt : 0;
  if (q.material.us) q.material.us.value.set(brzda() && h.v > -0.3 ? 1 : 0, h.bf % 0.7 < 0.35 ? h.blik : 0);
  efektyJizdy(dt, c, n, L);
}

function naraz(s) {
  if (s < 3 || hra.nt > 0) return;
  if (hra.mise?.i == 4) {
    hra.mise.ko = 0;
    zprava('Náraz, kombo je pryč');
  }
  hra.nt = 0.6;
  hra.nar = (hra.nar || 0) + 1;
  hra.tres = Math.min(0.5, s * 0.03);
  zv('bum', s);
  if (hra.mise?.i == 1 && hra.mise.f > 0) {
    hra.mise.sp = Math.max(0, hra.mise.sp - 60);
    zprava('Au! Spropitné klesá na ' + kc(hra.mise.sp));
  }
  if (hra.mise?.i == 0) {
    hra.mise.vyd -= 20;
    zprava('Balíky dostaly ránu, −20 Kč');
  }
}
