// ---------- vozidla ----------
// karoserie tažená přes průřezy: [x, spodek, linie boku, střecha, půl šířky, půl šířky střechy, sloupek]
const vozM = {};
let vozH, vozB, vozT, vozN;
// kola v shaderu: ko = střed kola (x, y = poloměr, z) a 1 u řízené nápravy; uk = natočení předních kol, ujetá dráha, náklon a klopení nástavby
const KOLA = `attribute vec4 ko;
#ifdef KOLA_
varying vec3 vK;
#endif
uniform vec4 uk;uniform vec4 de[6];varying vec3 vO;varying float vD;
vec3 kolo_(vec3 p,vec3 o){if(dl>1.5){float a=uk.y/max(ko.y,.1),c=cos(a),n=sin(a);vec3 d=p-o;d.xy=vec2(c*d.x+n*d.y,c*d.y-n*d.x);
if(ko.w>.5){float e=cos(uk.x),f=sin(uk.x);d.xz=vec2(e*d.x+f*d.z,e*d.z-f*d.x);}return d+o;}
float y=p.y-(o.y>0.?.35:0.);return p+vec3(-y*uk.w,p.x*uk.w-p.z*uk.z,y*uk.z);}
float rana_=0.;
vec3 mackej(vec3 p){vec3 o=vec3(0.);if(dl<1.5)for(int i=0;i<6;i++){float h=dot(de[i].zw,de[i].zw);if(h<1e-4)continue;
vec2 e=p.xz-de[i].xy;float q=1.-dot(e,e)*.78-(p.y-.62)*(p.y-.62)*.8;if(q<=0.)continue;q*=q;
o.xz+=de[i].zw*q*(1.+.38*sin(p.y*17.+p.z*9.+p.x*5.));o.y+=sqrt(h)*q*.3*sin(p.x*11.+p.z*13.);rana_+=q*sqrt(h)*2.6;}rana_=min(rana_,1.);return o;}`;
// vrcholy kol se podle mezer v ose x rozdělí na nápravy, poslední vpředu je řízená
function kolaStredy(f, n) {
  const A = new Float32Array(n * 4),
    I = [];
  for (let i = 0; i < n; i++) if (f[i * 9 + 8] > 1.5) I.push(i);
  I.sort((a, b) => f[a * 9] - f[b * 9]);
  const N = [];
  I.forEach((i, k) => {
    if (!k || f[i * 9] - f[I[k - 1] * 9] > 0.12) N.push([]);
    N[N.length - 1].push(i);
  });
  N.forEach((L, k) => {
    for (const s of [1, -1]) {
      const M = L.filter(i => f[i * 9 + 2] * s > 0);
      if (!M.length) continue;
      const m = o => {
        let a = 1e9,
          b = -1e9;
        for (const i of M) {
          a = Math.min(a, f[i * 9 + o]);
          b = Math.max(b, f[i * 9 + o]);
        }
        return (a + b) / 2;
      };
      const c = [m(0), m(1), m(2)];
      for (const i of M) A.set([...c, k == N.length - 1 ? 1 : 0], i * 4);
    }
  });
  return new THREE.BufferAttribute(A, 4);
}
// osobní auta z vozy.py: síť, výkres karoserie a maska (R lak, G lesk, B svítí)
// t, m: výkresy a masky podle atlasu ('' osobní auta, '2' kamion a autobus, '3' traktor)
function vozyNacti(b, t, m) {
  vozB = b;
  const n = new DataView(vozB).getUint32(0, true);
  vozH = JSON.parse(new TextDecoder().decode(new Uint8Array(vozB, 4, n)));
  vozH.o = 4 + n;
  vozT = t;
  vozN = m;
}
function osobni(b, druh) {
  const h = vozH[druh],
    o = vozH.o;
  h.g ??= (() => {
    const v = new THREE.InterleavedBuffer(new Float32Array(vozB.slice(o + h.v, o + h.v + h.n * 36)), 9),
      g = new THREE.BufferGeometry();
    [
      ['position', 3, 0],
      ['uv', 2, 3],
      ['normal', 3, 5],
      ['dl', 1, 8],
    ].forEach(([k, n, p]) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(v, n, p)));
    g.setAttribute('ko', kolaStredy(v.array, h.n));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(vozB.slice(o + h.i, o + h.i + h.t * 6)), 1));
    g.computeBoundingSphere();
    h.gd = h.d.map(q => {
      const e = new THREE.BufferGeometry();
      for (const k in g.attributes) e.setAttribute(k, g.attributes[k]);
      e.setIndex(new THREE.BufferAttribute(new Uint16Array(vozB.slice(o + q.i, o + q.i + q.t * 6)), 1));
      e.boundingSphere = g.boundingSphere;
      return e;
    });
    return g;
  })();
  const mat = (vozM[b + druh] ??= osobniMat(b, h));
  const m = new THREE.Mesh(h.g, mat);
  m.lodH = h;
  m.barva_ = b;
  m.druh_ = druh;
  m.castShadow = m.receiveShadow = true;
  return m;
}
// us: brzdová světla a blinkr (1 vlevo, -1 vpravo, 2 výstražná)
function osobniMat(b, h) {
  const m = new THREE.MeshStandardMaterial({ map: vozT[h.a || ''], color: barva(b), envMapIntensity: 1.2 });
  m.uk = { value: new THREE.Vector4(0, 0, 0, 0) }; /* Vector4 má jinak w = 1 */
  m.us = { value: new THREE.Vector2() };
  m.de = { value: Array.from({ length: PROMACEK }, () => new THREE.Vector4(0, 0, 0, 0)) };
  // kola z garáže: barva a počet paprsků, zapíná je define KOLA_
  m.kb = { value: new THREE.Color() };
  m.kn = { value: 5 };
  m.onBeforeCompile = q => {
    q.uniforms.de = m.de;
    q.uniforms.kb = m.kb;
    q.uniforms.kn = m.kn;
    q.uniforms.sviti = sviti;
    q.uniforms.uk = m.uk;
    q.uniforms.us = m.us;
    q.uniforms.mk = { value: vozN[h.a || ''] };
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float dl;' + KOLA)
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nvec3 mo_=mackej(position);vD=rana_;objectNormal=normalize(objectNormal+rana_*.5*vec3(sin(position.z*8.3+position.y*6.1),sin(position.x*7.1+position.z*4.7),sin(position.y*9.7+position.x*5.3)));objectNormal=kolo_(objectNormal,vec3(0.));',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvO=position;transformed=kolo_(position+mo_,dl>1.5?ko.xyz:vec3(0.,1.,0.));\n#ifdef KOLA_\nvK=vec3((position.xy-ko.xy)/max(ko.y,.1),dl>1.5?1.:0.);\n#endif',
      );
    q.fragmentShader = q.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float sviti;uniform vec2 us;uniform sampler2D mk;varying vec3 vO;varying float vD;
#ifdef KOLA_
varying vec3 vK;uniform vec3 kb;uniform float kn;
#endif
float ha_(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*4375.5);}
float sum_(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec2 e=vec2(0.,1.);
return mix(mix(mix(ha_(i),ha_(i+e.yxx),f.x),mix(ha_(i+e.xyx),ha_(i+e.yyx),f.x),f.y),mix(mix(ha_(i+e.xxy),ha_(i+e.yxy),f.x),mix(ha_(i+e.xyy),ha_(i+e.yyy),f.x),f.y),f.z);}`,
      )
      .replace(
        '#include <map_fragment>',
        `vec4 tx=texture2D(map,vUv),mm=texture2D(mk,vUv);diffuseColor.rgb=mix(tx.rgb,diffuseColor.rgb*tx.rgb*1.12,smoothstep(.4,.6,mm.r));
#ifdef KOLA_
float kr_=vK.z>.5?length(vK.xy):9.;if(kr_<.72){float ka_=abs(fract(atan(vK.y,vK.x)*kn/6.28318+.5)-.5)*6.28318/kn*kr_,kp_=max(max(smoothstep(.58,.61,kr_),1.-smoothstep(.17,.2,kr_)),1.-smoothstep(.62/kn,.62/kn+.03,ka_));
diffuseColor.rgb=mix(vec3(.012),kb,kp_*(1.-smoothstep(.69,.72,kr_)));mm=vec4(0.,.75*kp_,0.,1.);}
#endif
float od_=0.;if(vD>.02){od_=smoothstep(.55,.95,vD*.8+.75*(sum_(vO*vec3(5.,13.,5.))*.6+sum_(vO*vec3(17.,41.,17.))*.4)-.2);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*vD),vec3(.17,.16,.155),od_*.85);}`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=1.-mm.g*.93*(1.-od_*.8);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mm.r>.5?.3:0.;')
      .replace(
        '#include <emissivemap_fragment>',
        `float sm_=smoothstep(.5,.9,mm.b)*(1.-smoothstep(.3,.7,vD));totalEmissiveRadiance+=tx.rgb*sviti*sm_;
if(vO.x<0.&&tx.r>tx.g*1.6)totalEmissiveRadiance+=vec3(1.4,.05,.03)*us.x*sm_;
if(us.y>1.5||us.y*vO.z<-.45)totalEmissiveRadiance+=vec3(1.6,.62,.04)*sm_*step(.62,abs(vO.z))*step(vO.y,2.);`,
      );
  };
  m.customProgramCacheKey = () => 'vuz9';
  return m;
}
// jedoucí auto dostane vlastní materiál (stejný program), aby mělo svoje kola a světla
function ozivit(q) {
  if (q.lodH && q.material === vozM[q.barva_ + q.druh_]) q.material = osobniMat(q.barva_, q.lodH);
  return q;
}
function profil(b, h, s) {
  const S = new THREE.Shape();
  b.forEach(([x, y], i) => (i ? S.lineTo(x, y) : S.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(S, {
    depth: s - h * 2,
    bevelEnabled: true,
    bevelThickness: h,
    bevelSize: h,
    bevelSegments: 2,
    curveSegments: 3,
  });
  g.translate(0, 0, -(s - h * 2) / 2);
  return g.index ? g.toNonIndexed() : g;
}
let gK,
  gPn,
  gVo,
  matVuz,
  poradi = 0;
const vuzG = {};
const sviti = { value: 0 };
function vuz(b, druh) {
  if (druh == 'auto') druh = ['kombi', 'hatch', 'suv', 'kombi', 'hatch'][poradi++ % 5];
  if (vozH[druh]) return osobni(b, druh);
  const klic = b + druh;
  matVuz ??= (() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.15 });
    m.onBeforeCompile = q => {
      q.uniforms.sviti = sviti;
      q.vertexShader = q.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float le;varying float vle;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvle=le;');
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vle;uniform float sviti;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=1.-min(vle,1.)*.93;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vle>.55&&vle<.9?.35:vle>.95&&vle<1.5?.6:0.;')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\nif(vle>1.5)totalEmissiveRadiance+=diffuseColor.rgb*sviti;',
        );
    };
    return m;
  })();
  if (!vuzG[klic]) {
    const o = { p: [], c: [], e: [] },
      M = new THREE.Matrix4(),
      d = (g, c, l, ...a) => {
        lesk = l;
        dil(o, g, c, ...a, M);
        lesk = 0;
      },
      I = [0, 0, 0, 1, 1, 1];
    gK ??= new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2).toNonIndexed();
    gPn ??= (() => {
      const g = new THREE.LatheGeometry(
        [
          [0.66, -0.5],
          [0.93, -0.5],
          [1, -0.36],
          [1, 0.36],
          [0.93, 0.5],
          [0.66, 0.5],
        ].map(v => new THREE.Vector2(...v)),
        28,
      ).rotateX(Math.PI / 2);
      return g.index ? g.toNonIndexed() : g;
    })();
    const kolo = (x, r, s, w, pl) => {
      for (const z of [-s, s]) {
        const v = Math.sign(z);
        d(gPn, '#141517', 0.2, x, r, z, r, r, w);
        d(gK, '#1c1e20', 0.2, x, r, z, r * 0.7, r * 0.7, w * 0.5);
        if (pl) d(gK, '#a9aeb0', 0.7, x, r, z + v * w * 0.34, r * 0.62, r * 0.62, w * 0.2);
        else
          for (let i = 0; i < 5; i++) {
            const a = i * 1.2566,
              m = new THREE.Matrix4().makeRotationZ(a).setPosition(x, r, z + v * w * 0.36);
            lesk = 0.97;
            dil(o, 'k', '#b4b9bc', r * 0.36, 0, 0, r * 0.66, r * 0.19, w * 0.16, m);
            lesk = 0;
          }
        d(gK, '#b4b9bc', 0.97, x, r, z + v * w * 0.36, r * 0.17, r * 0.17, w * 0.24);
        const R = new THREE.TorusGeometry(0.68, 0.05, 6, 28);
        d(R.index ? R.toNonIndexed() : R, '#b4b9bc', 0.97, x, r, z + v * w * 0.38, r, r, w * 0.6);
      }
    };
    if (druh == 'vagon') {
      gVo ??= profil(
        [
          [-11.5, 1.0],
          [-11.5, 3.4],
          [-11.1, 3.8],
          [11.1, 3.8],
          [11.5, 3.4],
          [11.5, 1.0],
        ],
        0.1,
        2.8,
      );
      d(gVo, b, 0.7, ...I);
      d('k', '#2f6db3', 0.7, 0, 1.55, 0, 23.3, 0.5, 2.88);
      d('k', '#10181d', 0.93, 0, 2.75, 0, 21, 0.95, 2.87);
      for (let i = 0; i < 10; i++) d('k', b, 0.7, -10.35 + i * 2.3, 2.75, 0, 0.5, 0.97, 2.89);
      for (const x of [-10.6, 10.6]) d('k', '#d9b43a', 0.6, x, 2.3, 0, 0.95, 2.2, 2.9);
      for (const x of [-8.8, -7, 7, 8.8]) kolo(x, 0.45, 0.75, 0.14);
      d('k', '#8b9092', 0.3, 0, 3.98, 0, 14, 0.25, 1.7);
    }
    const g = geo(o.p, { col: o.c, no: o.no });
    g.setAttribute('le', new THREE.Float32BufferAttribute(o.e, 1));
    vuzG[klic] = g;
  }
  const m = new THREE.Mesh(vuzG[klic], matVuz);
  m.castShadow = m.receiveShadow = true;
  return m;
}
