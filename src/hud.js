// ---------- panel, ukazatele a mapka ----------
// ---- ovládací prvky a mapka
function panel(on, t) {
  garKonec();
  $('pan').hidden = !on;
  $('pan').classList.remove('ceka');
  $('ubtn').setAttribute('aria-expanded', on);
  if (!on) {
    // zavřená nabídka krámu nesmí dál poslouchat číslice
    if (hra) hra.nab = null;
    return;
  }
  kou.pust?.();
  for (const k in kl) delete kl[k];
  $('pt').textContent = t || 'Projeď se Řepovem';
  $('ph').hidden = !!t;
  $('phd').hidden = jsemDite();
  // po dokončené práci je první tlačítko zpět do volného pohybu, přesně tam, kde hráč stojí
  const konec = hra && !hra.mise && t,
    volne = `<button data-u="v"${konec ? ' class="zn"' : ''}><b>${konec ? 'Zpět do volného pohybu' : 'Volně po obci'}</b><span>${konec ? 'Zůstaneš tam, kde jsi.' : 'Bez úkolu, kam chceš.'}</span></button>`;
  $('pu').innerHTML =
    (konec ? volne : '') +
    (hra?.mise
      ? '<button data-u="x"><b>Zrušit úkol</b></button>'
      : hra?.posl && t
        ? `<button data-u="${hra.posl[1]}"><b>${hra.posl[0] ? 'Ještě jednou' : 'Zkusit znovu'}</b></button>`
        : '') +
    // po úkolu daleko od obce se dá vrátit i s autem
    (hra && !hra.mise && k2(hra.au ? hra.x : hra.px, hra.au ? hra.z : hra.pz, 118, 14) > 250
      ? '<button data-u="n"><b>Zpátky na náves</b><span>I s autem.</span></button>'
      : '') +
    (konec ? '' : volne) +
    ukolySeznam() +
    (hra
      ? '<h3>Volný čas</h3><div class="ka">' +
        MISTA2.map((m, i) => `<button data-m="${i}"><b>${m[0]}</b><span>${mistoPop(i)}</span></button>`).join('') +
        '</div>' +
        kapsa()
      : '');
}

function hraHud(dt = 0, X = 0, Z = 0) {
  haHud(dt);
  const h = hra,
    m = h.mise;
  h.zt -= dt;
  txt('hkc', kc(h.pen));
  {
    const v = Math.round(Math.abs(h.v || 0) * 3.6);
    txt('hrych', h.au || h.let ? '' + v : '');
    $('hryc').style.setProperty('--s', Math.min(270, v * 2) + 'deg');
  }
  let p = h.zt > 0 ? h.zpr : '';
  if (!p && (vlakZ || posunZ) && provoz) {
    const b = bod(cesty.s3, PREJ);
    if (Math.hypot(b.x - X, b.z - Z) < 130)
      p = vlakZ ? 'Přejezd: výstraha, jede vlak' : 'Přejezd: posunují dlouhý vlak, chvíli to potrvá';
  }
  if (!p && objPriprava()) p = tlAkce('přeskočit');
  if (!p && h.akt?.rada) p = typeof h.akt.rada == 'function' ? h.akt.rada() : h.akt.rada;
  if (!p && m?.z?.rada) p = m.z.rada() || '';
  if (!p && m) p = radaUkolu(X, Z);
  if (!p && !h.au && !h.akt && !h.let) {
    const q = h.prom > 0.05 ? null : nejblizsi(),
      b = bodBlizko();
    if (b && !q) p = tlAkce(b[3]);
    else if (q) p = tlAkce('nastoupit');
  }
  if (!p && garProc()) p = 'Klepni sem a uprav si auto';
  if (!p && h.au && !m && !garJede() && h.kam && h.kam[1] > -500 && k2(X, Z, ...h.kam) < 28)
    p = 'Zaparkuj, vystup' + (mysl() ? ' (E)' : '') + ' a vejdi do kruhu';
  if (!p && dum && !dum.hra && !h.akt) p = mysl() ? 'Ven se jde dveřmi nebo klávesou R' : 'Klepni sem a jsi venku';
  txt('hzpr', p);
  $('hzpr').hidden = !p;
  const z = m && h.nav ? h.nav.d[uzelR(X, Z)] : 0;
  txt(
    'huk',
    h.akt
      ? h.akt.nazev + (h.akt.stav ? ' ' + h.akt.stav : '')
      : m?.i == 4
        ? 'Drift ' + Math.round(m.bo).toLocaleString('cs') + (m.ko >= 1 ? ' ×' + (1 + Math.floor(m.ko)) : '')
        : h.let
          ? 'Let ' + Math.round(h.let.nad) + ' m nad zemí'
          : h.kam && h.nav
            ? 'Cesta, ' + Math.round(h.nav.d[uzelR(X, Z)] / 10) * 10 + ' m'
            : m?.z
              ? m.z.stav
              : m
                ? UKOLY[m.i][0] +
                  (m.C.length > 1 ? ' ' + Math.min(m.f + 1, m.C.length) + '/' + m.C.length : '') +
                  ', ' +
                  (z > 950 ? (z / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(z / 10) * 10 + ' m')
                : h.prom > 0.05
                  ? PROM()
                  : '',
  );
  txt('hcas', m ? (m.cas ? mmss(m.cas - m.t) : mmss(m.t)) : '');
  $('hcas').classList.toggle('malo', !!m?.cas && m.cas - m.t < 10);
  $('blesk').style.opacity = h.blesk = Math.max(0, (h.blesk || 0) - dt * 3);
  h.tma = Math.max(0, (h.tma || 0) - dt);
  $('tma').style.opacity = Math.min(1, h.tma);
  if ((h.mapa += dt) > KV[kvL].mapa) {
    h.mapa = 0;
    mapka(X, Z);
  }
}

function mapka(X, Z) {
  const c = $('map'),
    x = c.getContext('2d'),
    w = c.width,
    h = hra,
    dal = h.cil ? k2(X, Z, ...h.cil) : 0,
    M = h.let ? Math.min(900, 240 + h.let.nad * 3) : h.au ? 300 : 190,
    s = w / M,
    ot = h.cr + h.co - Math.PI / 2,
    co = Math.cos(ot),
    si = Math.sin(ot);
  h.mot = ot;
  // nahoře je vždy směr pohledu
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#25343a';
  x.fillRect(0, 0, w, w);
  const cy = w * 0.6;
  x.setTransform(s * co, s * si, -s * si, s * co, w / 2, cy);
  x.save();
  x.translate(-X - D.W / 2, -Z - D.H / 2);
  x.drawImage(oPlat, 0, 0);
  if (X > 200) x.drawImage(vyPlat, D.W, VY.z0 + D.H / 2, VY.x1 - VY.x0, VY.z1 - VY.z0);
  x.fillStyle = 'rgba(10,24,30,.45)';
  x.fillRect(0, 0, VY.x1 + D.W / 2, D.H);
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#dfe4e4';
  x.lineWidth = 4.5;
  x.stroke(cUl);
  x.translate(D.W / 2, D.H / 2);
  const B = trasaBody(X, Z);
  if (B) {
    x.beginPath();
    B.forEach(q => x.lineTo(...q));
    x.strokeStyle = '#fff';
    x.lineWidth = (11 * M) / 300;
    x.stroke();
    x.strokeStyle = '#ff1f90';
    x.lineWidth = (7 * M) / 300;
    x.stroke();
    x.setLineDash([0.1, 16]);
    x.lineDashOffset = (-(h.mapT || 0) * 22) % 16;
    x.strokeStyle = '#fff';
    x.lineWidth = (4 * M) / 300;
    x.stroke();
    x.setLineDash([]);
  }
  for (const v of [...vlak, ...posun_.V])
    if (v.visible) {
      x.save();
      x.translate(v.position.x, v.position.z);
      x.rotate(-v.rotation.y);
      x.fillStyle = v.userData.l ? '#b8862c' : '#ffd23c';
      v.userData.l ? x.fillRect(-6.6, -2.4, 13.2, 4.8) : x.fillRect(-12, -3, 24, 6);
      x.restore();
    }
  x.restore();
  // značky už v souřadnicích obrazovky, písmena zůstávají rovně
  x.setTransform(1, 0, 0, 1, 0, 0);
  const na = (a, b) => {
      const u = (a - X) * s,
        v = (b - Z) * s;
      return [w / 2 + u * co - v * si, cy + u * si + v * co];
    },
    te = (a, b, f, r, t) => {
      x.beginPath();
      x.arc(a, b, r, 0, 7);
      x.fillStyle = f;
      x.fill();
      x.lineWidth = 3;
      x.strokeStyle = '#fff';
      x.stroke();
      if (t) {
        x.fillStyle = '#13242e';
        x.font = '800 ' + r * 1.35 + 'px sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(t, a, b + 1);
      }
    };
  if (h.au !== moje) {
    const q = na(moje.position.x, moje.position.z);
    te(...q, '#13242e', 8);
  }
  MISTA2.forEach(([, , a, b], i) => {
    const q = na(a, b);
    if (q[0] > 0 && q[1] > 0 && q[0] < w && q[1] < w) te(...q, '#f0c14a', 15, ZN2[i]);
  });
  {
    const n = [w / 2 + si * w * 0.44, w / 2 - co * w * 0.44];
    x.fillStyle = '#fff';
    x.font = '800 24px sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('S', Math.max(16, Math.min(w - 16, n[0])), Math.max(18, Math.min(w - 18, n[1])));
  }
  mapaSvet(x, na, te, w);
  if (sit.hraci.size) hraciMapa(x, na, te, w);
  if (h.cil) {
    const q = na(...h.cil),
      r = 30,
      u = q[0] - w / 2,
      v = q[1] - cy,
      R_ = w / 2 - r,
      q2 = u * u + v * v,
      e_ = cy - w / 2,
      k = Math.max(1, q2 / (-v * e_ + Math.sqrt(Math.max(0, v * v * e_ * e_ - q2 * (e_ * e_ - R_ * R_))) || 1)),
      a = w / 2 + u / k,
      b = cy + v / k,
      pu = 1 + 0.18 * Math.sin((h.mapT || 0) * 6);
    if (k > 1) {
      x.save();
      x.translate(a, b);
      x.rotate(Math.atan2(v, u));
      x.beginPath();
      x.moveTo(30, 0);
      x.lineTo(-14, 20);
      x.lineTo(-6, 0);
      x.lineTo(-14, -20);
      x.closePath();
      x.fillStyle = '#ff1f90';
      x.strokeStyle = '#fff';
      x.lineWidth = 5;
      x.stroke();
      x.fill();
      x.restore();
    } else {
      x.beginPath();
      x.arc(a, b, 24 * pu, 0, 7);
      x.strokeStyle = '#ff1f90';
      x.lineWidth = 5;
      x.stroke();
      te(a, b, '#ff1f90', 13);
    }
  }
  x.translate(w / 2, cy);
  x.rotate(ot - (h.au ? h.r : h.pr));
  x.scale(1.7, 1.7);
  x.beginPath();
  x.moveTo(11, 0);
  x.lineTo(-7, 7.5);
  x.lineTo(-3.5, 0);
  x.lineTo(-7, -7.5);
  x.closePath();
  x.fillStyle = '#fff';
  x.lineWidth = 4;
  x.strokeStyle = '#13242e';
  x.stroke();
  x.fill();
}
