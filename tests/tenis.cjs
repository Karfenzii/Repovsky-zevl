// tenis: kurt je volný a síť drží, zápas se dohraje, robot vyhraje nad začátečníkem, kdo nic nedělá, prohraje; konec uklidí
require('./pomoc.cjs')(async(p,sn)=>{
await p.evaluate(()=>{volne();const h=sim.hra;h.casStoji=1;
 // hráč na klávesách: doběhne do kroužku a pustí mezerník chvíli před míčem; umi=0 jen stojí, sum rozhodí načasování v sekundách
 window.zapas=(ob,umi,max=900,kdy,sum=0)=>{let sm=0;sim.tenis(ob);const k=sim.kl,o={t:0,nan:0,ven:0,uh:0};let D=9,ces=0;
  for(;h.akt&&o.t<max*60;o.t++){const g=h.akt.tenis,[u,v]=sim.tenUV(h.px,h.pz);if(umi){for(const c of['KeyW','KeyS','KeyA','KeyD'])delete k[c];
    const d=Math.hypot(g.b.u-u,g.b.v-v);
    if(g.faze=='podani'&&!g.podava){const s=parseFloat($_('sila').style.getPropertyValue('--v'))/100;if(k.Space&&!$_('sila').hidden&&Math.abs(s-.72)<.03){delete k.Space;ces=40}else if(ces--<0)k.Space=1}
    else if(g.faze=='hra'&&g.kdo<0&&g.kam){const du=g.kam.u-.3-u,dv=g.kam.v-.6-v;if(du>.25)k.KeyW=1;if(du<-.25)k.KeyS=1;if(dv>.25)k.KeyD=1;if(dv<-.25)k.KeyA=1;
      if(g.kam.t<.6&&!k.Space&&g.kam.t>sm)k.Space=1,sm=.09+(Math.random()+Math.random()-1)*sum;if(g.kam.t<sm&&k.Space)delete k.Space,o.uh++}
    else delete k.Space}
   sim.hraKrok(1/60);if(h.akt&&(isNaN(g.b.u+g.b.y+h.px)))o.nan++;const[a,b]=sim.tenUV(h.px,h.pz);if(h.akt&&(a>-.8||Math.abs(b)>8.6||a<-17.3))o.ven++;if(kdy&&kdy(g,o))break}
  pust();o.vys=$_('pt').textContent;return o}});
console.log(await p.evaluate(()=>{const h=sim.hra,o=[];let[x,z]=sim.tenB(-23,1);h.px=x;h.pz=z;jdi(...sim.tenB(-13,2),{max:20});o.push('na kurt od jihu '+(sim.tenUV(h.px,h.pz)[0]>-18.1&&/Tenis/.test($_('pt').textContent)));$_('pan').hidden=true;h.nab=null;[h.px,h.pz]=sim.tenB(-13,2);
 o.push('nabídka u kurtu '+/tenis/.test(sim.bodBlizko()?.[3]||''));
 [h.px,h.pz]=sim.tenB(-2,1);jdi(...sim.tenB(3,1),{max:3});o.push('síť drží '+(sim.tenUV(h.px,h.pz)[0]<0));
 let pl=0;for(let v=-9;v<=9;v+=.5)if(!sim.plotU(...sim.tenB(19,v),.3))pl++;o.push('pletivo drží '+!pl);
 let vol=0;for(let u=-17;u<=17;u++)for(let v=-7;v<=6;v++)if(Math.abs(u)>.9&&!sim.pesVolno(...sim.tenB(u,v)))vol++;o.push('plocha volná '+!vol);return o.join('\n')}));
await p.evaluate(()=>{$_('pan').hidden=true;const h=sim.hra;[h.px,h.pz]=sim.tenB(-13,2);sim.akce()});await p.waitForTimeout(300);await sn('tenis_nabidka');
console.log(await p.evaluate(()=>{const n=$_('pu').children.length,b=[...document.querySelectorAll('#pu [data-n]')];b[0].click();const o='výběr soupeře '+(b.length==4&&sim.hra.akt?.nazev=='Tenis');sim.konecAkt();return o}));
for(const u of[1,3,4,6])await p.evaluate(u=>{$_('pan').hidden=true;if(!sim.hra.akt)zapas(1,1,60,g=>g.uderu>=u);else{}},u),await p.waitForTimeout(400),await sn('tenis_'+u),await p.evaluate(()=>sim.konecAkt());
console.log(await p.evaluate(()=>{const o=[];let vyh=0,nej=0;const s={nan:0,ven:0};const c0=sim.hra.pen;
 for(let i=0;i<4;i++){$_('pan').hidden=true;const r=zapas(0,1);s.nan+=r.nan;s.ven+=r.ven;if(/výhra/.test(r.vys))vyh++;nej=Math.max(nej,+(r.vys.match(/výměna (\d+)/)||[0,0])[1]);o.push('   '+(r.t/60|0)+' s '+r.vys)}
 o.push('robot vyhrává '+(vyh>=2)+' '+vyh+'/4','výměny '+(nej>=4)+' '+nej,'výplata '+(sim.hra.pen>c0),'rekord '+(sim.postup.rek.tenis>0),'čísla v mezích '+(!s.nan&&!s.ven)+' '+JSON.stringify(s));
 for(const ob of[1,2]){$_('pan').hidden=true;const r=zapas(ob,1);o.push('   soupeř '+ob+': '+(r.t/60|0)+' s '+r.vys)}
 return o.join('\n')}));
console.log(await p.evaluate(()=>{const o=[];$_('pan').hidden=true;const r=zapas(0,0,60);const g=sim.hra.akt?.tenis;o.push('bez podání se čeká '+(!!g&&g.faze=='podani'));sim.hraKrok(1/60);const P=g.P;sim.konecAkt();sim.hraKrok(1/60);
 o.push('konec uklidí '+(!P.visible&&!sim.hra.akt&&!sim.pan.children.some(q=>q!==sim.pan.siT&&q===sim.pan.rak&&q.visible)));return o.join('\n')}));
});
