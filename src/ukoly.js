// ---------- zadání, průběh a konec úkolů ----------
// ---- úkoly
function ukol(i) {
  const h = hra;
  if (h.prom > 0.05) {
    panel(false);
    return zprava(rod('Pil', 'Pila') + ' jsi, řídit nemůžeš. Vyspi se na Rku.', 5);
  }
  if (!UKOLY[i] || zamceno(i)) return;
  if (ZAK[i]?.smi && !ZAK[i].smi()) return;
  // práce v hale začíná rovnou tam, kde hráč stojí
  if (!(dum?.hala && dum.zak == i)) rdVen();
  pocUdal('u', UKOLY[i][0]);
  letKonec();
  konecAkt();
  zakUklid();
  h.album = null;
  h.kam = null;
  h.doj = 0;
  h.posl = null;
  panel(false);
  h.nar = 0;
  if (i > 4) return zakStart(i);
  if (h.au && h.au !== moje) vystup(true);
  if (!h.au) nastup(moje);
  const starty = [
      [75, 32],
      [40, 39],
      [75, 32],
      [75, 32],
      [206, -545],
    ],
    cile = [
      [
        [-164, -32],
        [-226, -53],
        [-97, 55],
        [265, -90],
        [480, 146],
      ],
      [
        [112, 14],
        [-90, 500],
      ],
      null,
      [
        [201, -239],
        [183, -113],
        [-264, 109],
        [-226, -53],
        [-164, -32],
        [75, 32],
      ],
      [[210, -588]],
    ][i];
  naSilnici(moje, uzel(...starty[i]));
  let C;
  if (i == 2) {
    const b = bod(cesty.s3, PREJ - 32);
    C = [uzel(b.x, b.z)];
  } else C = cile.map(c => uzel(...c));
  let o = uzel(h.x, h.z),
    L = 0;
  for (const c of C) {
    L += delky(c).d[o];
    o = c;
  }
  const cas = i == 0 ? L / 8 + C.length * 6 : i == 1 ? L / 9 + 15 : i == 2 ? L / 10 + 12 : i == 4 ? 60 : 0;
  vlakZ = false;
  h.mise = { i, C, f: 0, t: 0, cas, L, sp: 300, vyd: 0 };
  if (i == 2) vlakT = VLR.z0 - cas;
  // ať první metry nestojí v koloně
  for (const q of auta)
    if (Math.hypot(q.position.x - h.x, q.position.z - h.z) < 14) q.userData.s = (q.userData.s + 60) % q.userData.t.L;
  dalsi();
  {
    const n = uzel(h.x, h.z);
    naSilnici(moje, n, h.nav.p[n]);
  }
  zprava(
    [
      'Doruč balíky do kruhů',
      'Zastav na návsi pro cestující',
      'Za koleje, než začne výstraha',
      'Projeď všech šest bran',
      'Plyn, zatočit, ruční brzda a držet smyk',
    ][i],
    4,
  );
  if (i == 4) {
    h.mise.bo = 0;
    h.mise.ko = 0;
    h.zona = 'drift';
    const [x, z, r] = autoNaDrift();
    Object.assign(h, { x, z, r, cr: r, vx: 0, vz: 0, st: 0 });
    h.nav = h.cil = null;
  }
}

function autoNaDrift() {
  const [x, z, r] = [205, -545, 1.4];
  moje.position.set(x, vyska(x, z) + 0.05, z);
  moje.rotation.set(0, r, 0);
  return [x, z, r];
}
function dalsi() {
  const h = hra,
    m = h.mise,
    n = m.C[m.f];
  h.cil = graf.N[n];
  h.nav = delky(n);
}

// místo na kraji silnice vedle cíle
function kraj(x, z, k = 0) {
  const n = uzel(x, z),
    p = graf.N[n],
    e = graf.N[graf.E[n][0][0]],
    L = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1,
    c = (e[0] - p[0]) / L,
    s = (e[1] - p[1]) / L;
  for (const o of [4, -4, 3.4, -3.4, 2.9, -2.9]) {
    const X = p[0] - s * o + c * k,
      Z = p[1] + c * o + s * k;
    if (volno(X, Z) && !kmen(X, Z, 0.4)) return [X, Z, Math.atan2(-(p[1] - Z), p[0] - X)];
  }
  return [p[0] + c * k, p[1] + s * k, 0];
}

function rozestav(x, z) {
  ceka.forEach((q, i) => {
    const b = kraj(x, z, (i - 1) * 1.1);
    q.visible = true;
    q.position.set(b[0], vyska(b[0], b[1]) + 0.05, b[1]);
    q.rotation.y = b[2];
  });
}

function ukolKrok(dt, X, Z) {
  const h = hra,
    m = h.mise;
  if (dt > 0) {
    casKrok(dt);
    napovedaKrok(dt, X, Z);
    if (m && h.prom > 0.05) return konecUkolu(false, rod('Pil', 'Pila') + ' jsi, zakázku dodělá někdo střízlivý.');
  }
  if (zakA && zakA !== m) zakUklid();
  maj.visible = !!m;
  balik.visible = m?.i == 0;
  if (m?.z) return zakKrok(dt, X, Z);
  if (!m && h.kam) {
    const [x, z] = h.kam;
    maj.visible = true;
    maj.position.set(x, vyska(x, z) - 0.5, z);
  }
  if (!m) {
    if (!h.doj) for (const q of ceka) q.visible = false;
    return;
  }
  m.t += dt;
  if (m.i == 4) {
    maj.visible = false;
    const b = Math.abs(h.bok || 0),
      v = Math.abs(h.v);
    if (!m.ref || k2(X, Z, ...m.ref) > 9) {
      m.ref = [X, Z];
      m.rt = 0;
    }
    m.rt += dt;
    // minuta driftu se spustila sama při průjezdu; kdo vystoupí bez bodů, má volno a dveře haly ho pustí
    if (m.zde && !h.au && m.bo < 100) {
      h.mise = null;
      h.zt = 0;
      return;
    }
    const ven = !naDrift(X, Z);
    if (ven && h.zt <= 0) zprava('Zpátky na parkoviště', 0.5);
    if (h.au && m.rt > 2.2 && b > 1.8 && h.zt <= 0) zprava('Točíš se na místě, to se nepočítá', 0.8);
    if (h.au && !ven && m.rt < 2.2 && b > 1.8 && Math.hypot(b, v) > 4) {
      m.ko = Math.min(5, (m.ko || 0) + dt * 0.7);
      m.kl = 1;
      m.bo += b * dt * 9 * (1 + Math.floor(m.ko));
    } else if ((m.kl -= dt) < 0) m.ko = 0;
    if (m.zde && ven) {
      m.vn = (m.vn || 0) + dt;
      if (m.vn > 4) m.t = m.cas + 1;
    } else m.vn = 0;
    if (m.t > m.cas) {
      m.bo = Math.round(m.bo);
      // kdo parkovištěm jen projel, tomu do cesty žádné okno nevyskočí
      if (m.zde && m.bo < 100 && ven) {
        h.mise = h.cil = h.nav = null;
        return zprava('Drift skončil bez hvězdy, na tu je potřeba 500 bodů', 3);
      }
      const r = uloz('drift');
      if (m.bo > r) uloz('drift', m.bo);
      m.vyd = Math.min(400, Math.round(m.bo / 250) * 10);
      konecUkolu(
        m.bo >= 500,
        'Drift za ' +
          pocet(m.bo, 'bod', 'body', 'bodů') +
          (m.bo >= 500 ? '' : ', na hvězdu jich je potřeba 500. Rozjeď se, zatoč a podrž ruční brzdu') +
          (m.bo > r ? ', rekord.' : r ? '. Rekord ' + r.toLocaleString('cs') + '.' : '.'),
      );
    }
    return;
  }
  const [x, z] = h.cil;
  if (m.i == 0) {
    const b = kraj(x, z);
    balik.position.set(b[0], vyska(b[0], b[1]) + 0.32, b[1]);
  }
  if (m.i == 1 && !m.f) rozestav(x, z);
  else for (const q of ceka) q.visible = false;
  maj.position.set(x, vyska(x, z) - 0.5, z);
  const d = Math.hypot(X - x, Z - z),
    stat = m.i < 2;
  if (m.i == 2 && vlakZ)
    return konecUkolu(false, 'Výstraha už běží a vlak má přednost. Příště jeď svižněji, šipky vedou nejkratší cestou.');
  if (m.cas && m.t > m.cas)
    return konecUkolu(
      false,
      [
        'Čas vypršel, doručeno ' + m.f + ' z 5. V kruhu stačí na chvilku zastavit.',
        'Čas vypršel, zápas začal bez nich. Zkus to svižněji.',
        'Čas vypršel, vlak byl rychlejší. Příště jeď od začátku naplno.',
      ][m.i],
    );
  if (d < (stat ? 6.5 : 10)) {
    if (stat && Math.abs(h.v) > 3) {
      if (h.zt <= 0) zprava('Zastav v kruhu', 0.5);
      return;
    }
    m.f++;
    zv('cil');
    if (m.i == 0) {
      m.vyd += 100;
      if (m.f < m.C.length) zprava('Doručeno ' + m.f + ' z 5');
    }
    if (m.i == 1 && m.f == 1) zprava('Nastoupili. Teď na hřiště, opatrně.');
    if (m.f < m.C.length) return dalsi();
    if (m.i == 3) {
      const r = uloz('okruh'),
        n = !r || m.t < r;
      if (n) uloz('okruh', m.t.toFixed(1));
      m.vyd = n ? 400 : 200;
      konecUkolu(true, 'Okruh za ' + mmss(m.t) + (n ? ', nejlepší čas.' : '. Nejlepší: ' + mmss(r) + '.'));
    } else {
      m.vyd = m.i == 0 ? m.vyd + Math.round(((m.cas - m.t) * 3) / 10) * 10 : m.i == 1 ? 200 + m.sp : 300;
      konecUkolu(true, ['Všechno doručeno.', 'Zápas může začít.', 'Přejezd je za tebou a výstraha ještě nesvítí.'][m.i]);
    }
  }
}

let vysCeka;
// stisk z rozjeté práce nebo hry (čísla disků, střela, ťukání) nesmí na výsledku nic zvolit
function panelCeka() {
  $('pan').classList.add('ceka');
  clearTimeout(vysCeka);
  vysCeka = setTimeout(() => $('pan').classList.remove('ceka'), 900);
}
function konecUkolu(ok, t) {
  const h = hra,
    m = h.mise,
    pred = povest();
  let t2 = '';
  m.vyd = Math.max(0, m.vyd);
  h.doj = ok && m.i == 1;
  if (h.doj) rozestav(...h.cil);
  h.zt = 0;
  h.mise = h.cil = h.nav = null;
  // drift se spouští sám průjezdem, jako úkol se počítá až podle výsledku
  if (m.zde) pocUdal('u', UKOLY[m.i][0]);
  if (ok) {
    pocUdal('h', UKOLY[m.i][0]);
    penize(m.vyd, 'Úkol: ' + UKOLY[m.i][0]);
    h.hotovo = (h.hotovo || 0) + 1;
    const hv = m.hv ?? hvezdy(m, h.nar || 0),
      n = hv > (postup.hv[m.i] || 0);
    if (n) postup.hv[m.i] = hv;
    postup.hot[m.i] = (postup.hot[m.i] || 0) + 1;
    t2 = `<p class="nt hv">${hvezdicky(hv)}${hv < 3 ? (n ? '' : ' Nejlepší ' + hvezdicky(postup.hv[m.i])) : ' Na plný počet!'}</p>`;
    const z = postupZmena(pred);
    if (z) t2 += `<p class="nt">${z}</p>`;
    if (m.z?.dal) t2 += `<p class="nt">${m.z.dal}</p>`;
    if (m.al) t2 += '<div id="album"></div>';
    if (m.i == 5) rekni('Kdybys potkal paní s vodítkem, ztratil se jí pes.', { typ: 3 });
    if (m.i == 6) rekni('U řeky je ale nepořádek. Bobík tam pořád něco žere.', { typ: 3 });
    if (m.i == 7) rekni('Znáš to tu. Nafotíš mi místa pro návrh?', { typ: 1 });
    if (m.i == 8) rekni('S tímhle můžu na projednání. Lidi teď budou potřebovat odvoz.', { typ: 1 });
    if (m.i == 9) rekni('Nevzal by sis jednou noční hlídku?', { typ: 2 });
  }
  zakUklid();
  h.posl = [ok, m.i];
  panel(true, (ok ? 'Hotovo. ' : 'Nevyšlo to. ') + t + (ok && m.vyd ? ' +' + kc(m.vyd) : ''));
  panelCeka();
  if (t2) $('pu').insertAdjacentHTML('afterbegin', t2);
  if (m.al) doplnAlbum();
  m.z?.vysledky?.();
}
