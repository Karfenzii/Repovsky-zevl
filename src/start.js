// obec bez lidí a drobností se ukáže hned, zbytek se dostaví za ní
async function prvniObraz() {
  velikost();
  cas(15);
  pohled(1, true);
  slunce.shadow.mapSize.setScalar(Math.min(KV[kvL].stin, mobil ? 1536 : 4096));
  ren.setPixelRatio(Math.min(devicePixelRatio, KV[kvL].pr));
  velikost();
  kvMat();
  blz.value.set(0, 0, 1e9, 0);
  obloha.position.copy(cam.position);
  orb.update();
  stinKrok(orb.target, 70);
  await shadery(70, 78);
  ren.render(scene, cam);
  performance.mark('prvni-obraz');
  document.body.classList.add('nacita');
  $('nac').classList.add('videt');
  // podruhé kvůli přeskládání stránky, jinak na části plátna zůstane otisk ukazatele
  await dech(0);
  ren.render(scene, cam);
}
async function start() {
  THREE.ColorManagement.legacyMode = false;
  ren = new THREE.WebGLRenderer({ canvas: $('c'), antialias: kvStart() % 3 > 0, powerPreference: 'high-performance' });
  document.body.classList.toggle('navrh', NAVRH);
  ren.setPixelRatio(Math.min(devicePixelRatio, mobil ? 1.5 : 2));
  // kontrola chyb shaderů nutí ovladač překládat jeden po druhém, nech ji jen pro testy
  ren.debug.checkShaderErrors = !!navigator.webdriver && !/rychle/.test(location.search);
  ren.outputEncoding = THREE.sRGBEncoding;
  // měkčí křivka než ACES: stíny nezčernají a barvy zůstanou jako na fotce
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; float l = dot( color, vec3( .3, .59, .11 ) ); color = mix( vec3( l ), color, 1.12 ); color = max( color, 0. ); return color * ( color + .014 ) * ( 1. + color * .12 ) / ( ( color + .035 ) * ( 1. + color * .84 ) ); }',
  );
  ren.toneMapping = THREE.CustomToneMapping;
  ren.toneMappingExposure = 1.42;
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = THREE.PCFSoftShadowMap;
  // celá linka nejdřív obci, na slabém připojení by jinak čekala na lidi a auta
  const obec = stahniSoubory(SOUB[0], 'high'),
    lidi = obec.then(() => stahniSoubory(SOUB[1], 'low'));
  lidi.catch(() => {});
  const [d, tex] = await stahniObec(await obec);
  await dech(0, 'Stavím terén a domy');
  D = d;
  navesData();
  const h = new Uint16Array(bajty(D.teren).buffer);
  T = Float32Array.from(h, v => v / 100);
  parkData();
  radovkyData();
  jihPred();
  severDomy();
  detailyData();
  ctyriData();
  vilaData();
  strechyData();
  naroziData();
  jihData();
  zmrzlinaData();
  rohData();
  arealData();
  chlumData();
  vychodData();
  zastavkaData();
  prijemData();
  severData();
  zelenData();
  doplnkyData();
  letakData();
  tenisData();
  hrbitovData();
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffffff, 700, 2600);
  cam = new THREE.PerspectiveCamera(50, 1, 0.3, 4000);
  slunce = new THREE.DirectionalLight(0xffffff, 1);
  slunce.castShadow = true;
  slunce.shadow.mapSize.setScalar(mobil ? 1536 : 4096);
  slunce.shadow.camera.near = 200;
  slunce.shadow.camera.far = 1000;
  nebe = new THREE.HemisphereLight(0xffffff, barva('#8c8465'), 1);
  scene.add(slunce, slunce.target, nebe);
  orb = new THREE.OrbitControls(cam, $('c'));
  orb.enableDamping = true;
  orb.maxPolarAngle = 1.5;
  orb.minDistance = 8;
  orb.maxDistance = 1500;
  orb.screenSpacePanning = false;
  oblohaInit();
  teren(tex);
  await dech(0);
  domy(tex);
  oknaInit();
  await dech(0);
  okoli();
  vychodZem();
  stromy();
  await prvniObraz();
  await dech(0, 'Obec stojí, dotahuji lidi a auta');
  await stahniLidi(lidi);
  await dech(80, 'Sázím stromy a lidi');
  travaInit(tex);
  plochyMaska();
  lampyData();
  navrhy();
  provozInit();
  await dech(87);
  ploty();
  plotZModelu(naves());
  plotZModelu(park());
  const stavby_ = stavby();
  oknaStaveb(stavby_);
  plotZModelu(stavby_);
  await dech(94);
  silnice();
  znSit();
  ovladani();
  hraOvladani();
  kouleInit();
  casovacInit();
  pocInit();
  pauzaInit();
  kvInit();
  velikost();
  addEventListener('resize', velikost);
  cas(15);
  pohled(1, true);
  stav(true);
  // co do dnešní obce nepatří, zmizí hned, ne postupně před očima
  skupKrok(9);
  await shadery(95, 99);
  // rovnou do volné procházky, bez nabídky
  if (!UVOD) {
    hraStart();
    panel(false);
    zprava(mysl() ? 'WASD nebo koule vpravo dole, tažením se rozhlížíš' : 'Levou koulí chodíš, tažením se rozhlížíš', 5);
  }
  obrazovka();
  avatarInit();
  $('nac').remove();
  document.body.classList.remove('nacita');
  requestAnimationFrame(snimek);
  performance.mark('hotovo');
  window.sim = {
    pauzaDej,
    get cas_() {
      return casN;
    },
    casTik,
    pocTik,
    pocUdal,
    UKOLY,
    pocZbytek,
    avatarMuj,
    avatarOver,
    nactiDetail,
    postDn,
    avatarPostava,
    avatarUvolni,
    avatarOtevri,
    avatarNahodne,
    avatarUloz,
    avatarZmena,
    get avE() {
      return avE;
    },
    sklad,
    det: { detI, PRUCS, domI, PRUC, DROBNE, PLOTYJ, FASN },
    plynule,
    snimek,
    hraFyz,
    lampyApi,
    krokNuluj: () => (akum = 0),
    get zel() {
      return [zelT, zelF];
    },
    adapt: true,
    get kv() {
      return { L: kvL, fps, pr: ren.getPixelRatio(), dl: Object.keys(dlO) };
    },
    kvNastav,
    pohled,
    stav,
    chodit,
    cas,
    ren,
    cam,
    get orb() {
      return orb;
    },
    kam: (x, z, a, b, f, p) => {
      smerP.y = Math.atan2(-a, -b);
      smerP.p = 0.06;
      cam.fov = (2 * Math.atan(Math.tan(f / 2) / (innerWidth / innerHeight)) * 180) / Math.PI;
      cam.updateProjectionMatrix();
      cam.position.set(x, vyska(x, z) + 2.4, z);
      window.pevna = 1;
    },
    krok,
    hraStart,
    hraKonec,
    ukol,
    akce,
    hraKrok,
    zvukApi,
    recApi: {
      rekni,
      nacti: recNacti,
      klip: recKlip,
      role: recRole,
      vyber: recVyber,
      get i() {
        return recI;
      },
      set i(v) {
        recI = v;
      },
      get h() {
        return recH;
      },
    },
    hlasApi,
    kl,
    get hra() {
      return hra;
    },
    get graf() {
      return graf;
    },
    get auta() {
      return auta;
    },
    get stoji() {
      return stoji;
    },
    volno,
    vilaB,
    NADRZ,
    logNad,
    uvPoly,
    naVychode,
    vyDum,
    VLR,
    POS,
    posun_,
    posunStart,
    posunMista,
    vpred,
    get posunZ() {
      return posunZ;
    },
    cesty,
    bod,
    get PREJV() {
      return PREJV;
    },
    vlakKde,
    ZAS,
    zasB,
    get vlakT() {
      return vlakT;
    },
    set vlakT(t) {
      vlakT = t;
    },
    vyTvrde,
    strecha,
    popKrok,
    LAMPY,
    lampaNaraz,
    lamKrok,
    lamKresli,
    diteVolno,
    volnoZdi,
    plotAuta,
    get popelnice() {
      return popel.L;
    },
    veVozovce,
    stozary,
    sloupky,
    get popel() {
      return popel.L.map(q => [q[2], q[3]]);
    },
    uDomu,
    pesVolno,
    clovekVolno,
    plotU,
    postava,
    gesto,
    kos,
    kouleKrok,
    poza,
    oknaPodil,
    krokFaze,
    kloubyT: t => postH[t].k,
    set poT(v) {
      poT = v;
    },
    plotM,
    mistoAuta,
    naDrift,
    MISTA2,
    HR,
    KU,
    vyska,
    get deti() {
      return deti;
    },
    bodBlizko,
    basket,
    fotbal,
    tenis: tenisHraj,
    TEN_P,
    tenRaketa,
    tenB,
    tenUV,
    baba,
    houpani,
    sklouznout,
    kolotoc,
    konecAkt,
    vibTuk,
    kram,
    RADV,
    STARI,
    TERB,
    hospoda,
    rdVstup,
    HALY,
    haVstup,
    haClovek,
    haPrace: () => dum?.hra,
    reMisto,
    rdVen,
    get data() {
      return D;
    },
    get dum() {
      return dum;
    },
    napij,
    zapal,
    kamDal,
    postup,
    povest,
    ZAK,
    HR,
    KAMLIDI,
    pole,
    hodina,
    zaber,
    TAXI,
    delky,
    uzel,
    get mic() {
      return koule_[0];
    },
    strel: (u, v, U, V, Y) => hra.akt?.strel?.(u, v, U, V, Y),
    vRece,
    get rekv() {
      return rekv;
    },
    get ceka() {
      return ceka;
    },
    get pan() {
      return pan;
    },
    get kou() {
      return kou;
    },
    get vrat() {
      return vrat;
    },
    driftZde,
    get cam() {
      return cam;
    },
    get scene() {
      return scene;
    },
    get mluvi() {
      return mluvi;
    },
    get bub() {
      return bubL;
    },
    prochazka,
    KRAMB,
    HOSP,
    ZMRB,
    dlan,
    konecUkolu,
    vec,
    get lide() {
      return lide;
    },
    pozice: i => {
      const m = new THREE.Matrix4();
      imL.getMatrixAt(i, m);
      return [m.elements[12], m.elements[14]];
    },
    get zavreno() {
      return vlakZ;
    },
    vidno,
    strecha,
    padKrok,
    prejezd: () => bod(cesty.s3, PREJ),
    sit,
    avatarZmena,
    sitPole,
    sitPosli,
    sitNa,
    sitKrok,
    hraciKrok,
    hraciPrenes,
    hraciRekni,
    get hraciL() {
      return hraciL;
    },
    mistoAuta,
  };
  sitStart();
  if (location.hash == '#hra') hraStart();
  dotahni(tex);
}
start().catch(e => {
  console.error(e);
  $('nt').textContent = window.WebGLRenderingContext
    ? 'Model se nepodařilo načíst. Zkus stránku obnovit.'
    : 'Tenhle prohlížeč neumí 3D (WebGL).';
  $('np').remove();
});
