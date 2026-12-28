// ---------- vibrace telefonu: krátké ťuknutí u nárazu, dopadu a hotového úkolu ----------
// Událost přijde přes zv() i s vypnutým zvukem. Safari na iPhonu vibrace webu nedovoluje, tam se tlačítko neukáže.
const vibJde = () => !!navigator.vibrate && document.body.classList.contains('dotyk'),
  vibZap = () => uloz('vibrace') != 2; // 0 a 1 zapnuto, 2 vypnuto
let vibKdy = 0,
  vibDel = 0,
  vibBlok = false; // prohlížeč vibraci odmítl
// jméno zvuku → vzor v milisekundách; s je síla události. Pod 30 ms se motorek spousty telefonů ani neroztočí.
const VIBRACE = {
  bum: s => [Math.min(400, 60 + s * 18)],
  dopadAuta: s => (s < 1.2 ? 0 : [Math.min(200, 40 + s * 20)]),
  dopad: s => (s < 2 ? 0 : [Math.min(120, 35 + s * 7)]),
  tyc: () => [80],
  popel: s => [Math.min(150, 40 + s * 6)],
  strepy: () => [45, 40, 45],
  kere: () => [35],
  raketa: () => [35],
  cil: () => [60, 70, 120],
  foto: () => [35],
  klik: () => [30],
  bzuk: () => [130],
};
function vib(d, s, x, z) {
  if (!VIBRACE[d] || !vibJde() || !vibZap() || !hra || hra.pauza || document.hidden) return;
  // co se stalo jinde ve vsi nebo spoluhráči, to telefonem nehne
  if (x !== undefined && Math.hypot(x - (hra.au ? hra.x : hra.px), z - (hra.au ? hra.z : hra.pz)) > 3.5) return;
  const v = VIBRACE[d](s),
    t = performance.now();
  if (!v) return;
  const d_ = v.reduce((a, b) => a + b) + 60;
  // slabší nebo stejná událost nepřeruší tu, která ještě běží
  if (t < vibKdy && d_ <= vibDel) return;
  vibDel = d_;
  vibKdy = t + d_;
  navigator.vibrate(v);
}
// ťuknutí tlačítka na displeji; nové vibrate() ruší běžící, náraz má přednost
function vibTuk() {
  if (vibJde() && vibZap() && performance.now() > vibKdy) navigator.vibrate(30);
}
function vibDal() {
  uloz('vibrace', vibZap() ? 2 : 1);
  // zapnutí je zároveň zkouška, proto dlouhá
  vibBlok = vibZap() ? navigator.vibrate([200, 100, 200]) === false : (navigator.vibrate(0), false);
}
