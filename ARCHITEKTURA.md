# Řepovský zevl: jak je hra postavená
three.js r147 (UMD z CDN), bez enginu. Uživatel hraje na počítači se slabou grafikou.
- `src/*.js` moduly, pořadí v `src/poradi.json`; build je spojí do JEDNOHO blokového scope (jména se nesmí krýt, `const/let` musí být dřív, než se čtou; funkce jsou dostupné všude). `src/index.html` je stránka a CSS. Nový modul zapiš do poradi.json.
- `npm run build` → `web/sim.js`. `web/` jsou i data a obrázky. Nikdy needituj `web/sim.js`, `web/index.html`.
- `node tests/run.mjs [jméno…]` testy; výpis v `tests/out/`. `node tests/mereni.cjs 0|1|2` měří čas, trojúhelníky a volání při kvalitě. `node tests/cena.cjs [úrovně] [místa]` měří čas procesoru na snímek, takže tolik nezávisí na vytížení stroje; `SN=jméno` uloží snímky. Všechno, co spouští prohlížeč, pouštěj přes `tools/slot.sh` (run.mjs to dělá sám).
- Souřadnice: x východ, y výška, z jih, metry. Sever −z. Směr r: vpřed = (cos r, −sin r).
- `sim` na window je rozhraní pro testy. `hra` je stav hry, `kl` klávesy, `KV[kvL]` úroveň kvality.
- InstancedMesh v r147 má frustumCulled=false.
## Smyčka (`src/smycka.js`)
- `snimek` jednou za snímek, uvnitř `hraKroky(dt)` pustí `hraFyz(1/60)` tolikrát, kolik času uběhlo (nejvýš 0,25 s). Fyzika a pravidla patří do `hraFyz`, `autoKrok`, `letKrok`; kamera, ukazatele a zvuk do `hraObraz(dt)`, ta běží jednou se skutečným dt.
- Poloha hráče, auta a předmětů v `plynule` se mezi kroky interpoluje jen pro kreslení. V `hraObraz` ji čti, neměň. Co se hýbe v pevném kroku a má být plynulé, přidej do `plynule` (Object3D).
- `krok(dt, ted)` (lidé, provoz) běží jednou za snímek, musí snést dt do 0,25 s. `svetT` je čas světa, při pauze stojí. Testy volají `sim.hraKrok(dt)`.
- `hra.pauza` je jediný příznak pauzy, mění ho jen `pauzaDej(true/false)`. Esc, ztráta fokusu a skrytá karta hru pozastaví; po návratu se čeká na Pokračovat.
## Ukládání (`src/sklad.js`)
- `sklad.cti('klic', vychozi, prevod)` a `sklad.pis('klic', objekt)`. Zápis má verzi `SKLAD_V`; `prevod(data, stará verze)` převede starší, jinak se zahodí. Nikdy nevyhodí chybu, bez úložiště drží hodnoty v paměti. Čti vždy s kontrolou tvaru, zápis může být cizí.
- `uloz(k)`, `uloz(k, v)` pro jednotlivá čísla. „Začít od nuly“ smaže vše kromě `kvalita`, `zvuk`, `motor`, `parta` a `avatar`.
## Kvalita a kreslení (`src/kvalita.js`, `src/listi.js`)
- Posun stínů (`bias`, `normalBias`) se počítá ve `stinKrok` z velikosti bodu stínové mapy. Větší odlepí stín od nohou a kol, větší `normalBias` dělá pod auty pruhy. Auta mají na úrovních se `stat` vlastní stín pod karoserií (`flekA`), lidé kulatý (`flek`).
- `maleKrok`: stojící drobnosti do 3 m poloměru a auta za hranicí `auto_[2]` se na nízké a velmi nízké v dálce nekreslí. Schovávají se přes `layers`, `visible` patří hře. Prázdné skořápky z `rozdel` mají záporný poloměr, aby nestály volání.
- Úrovně v `KV`: 0 nízká, 1 střední, 2 vysoká, 3 velmi nízká; pořadí od nejslabší je `PORADI`. „Je to nízká“ se ptej `kvL % 3 == 0`, ne `!kvL`.
- V shaderech je na nízké `NIZKA` 1 a na velmi nízké 2, jinak není definované. Nový materiál přidaný za běhu projde `kvMat()`.
- Stromy a keře mají tři stupně: celé, řidší, obrázek z atlasu pečeného při startu.
## Načítání (`src/nacteni.js`)
- Pořadí: obec s hrubými snímky (`p??.webp`), potom lidé a auta, po startu `dotahni()` ostřejší snímky (`o??.webp`) a hlasy, podle místa `dlazdice()` (`h??.webp`). Nový soubor zapiš do `SOUB` (první skupina jen to, bez čeho nejde obec) a uprav `NAC_B`; co jde, stahuj až v `dotahni()` a počítej s tím, že chybí. Objem hlídá `node tests/run.mjs stahovani`.
- `postavy.json` a `vozy.json` balí `tools/zabal.mjs`, rozbalí je `src/balik.js`. Dlouhou práci při startu děl přes `await dech()`. `node tests/nacteni.cjs` měří dobu, `LINKA=20` je rychlost v Mb/s.
## Zvuk (`src/zvuk.js`, `src/radio.js`)
- Motor tvého auta (`src/motory.js`): 4 motory v `MOTORY`, každý jeden `web/motorN.mp3` se smyčkami podle otáček; stáhne se jen zvolený, do té doby a v cizích autech hraje syntéza. Výběr je v pauze (`uloz('motor')`), smyčky vyrábí `tools/motory/motory.mjs`. Zkouška: `node tests/run.mjs motory`.
- Smyky a nárazy (`src/razy.js`): `web/razy.mp3` se stáhne při prvním nastoupení do auta; `razNaraz` skládá ránu z vrstev podle síly, `razGumyKrok` řídí dvě smyčky pneumatik. Dokud soubor není, hraje syntéza v `zvuk.js`. Tabulku úseků vypíše `tools/zvuky/razy.py`. Zkouška: `node tests/run.mjs razy`, s `WAV=1` uloží ukázky.
- Rádio: `rad` je stanice v autě, `radH` na Radnici (`uloz('radRko')`), −1 vypnuto, 0 až 3 vlastní (`STAN`), od 10 živé (`ZIVE`). `proudKrok` v `src/zive.js` pouští živé vysílání a nahrané skladby (`NAHR`), jinak hraje syntéza v `radio.js`. Co nejde pustit, je v `radVadne` a při ladění se přeskočí. Mimo auto a Radnici, v pauze a na skryté stránce se nic nestahuje. Zkouška: `node tests/run.mjs radio`, se skutečným play.cz `SKUTECNE=1 node tests/radio.cjs`.
- Hovor na Radnici: `hovorBuf` smíchá při prvním přiblížení 26 s z nahrávek dospělých.
- Ozvěna (`zvOzvena`): v halách a na Radnici jde sběrnice `svet` navíc přes ConvolverNode, doba a síla jsou v `ZV_OZV`; na velmi nízké a venku uzel neexistuje.
- Zbytek je syntéza ve Web Audio. `zvukKrok` čte stav hry každý snímek (auto, kroky podle `h.faze`, peníze, let, míče, houpačky, vlak), takže většina dějů zní sama.
- Jednorázový zvuk: `zv('jmeno', sila, x, z)`, bez x a z zní u hráče. Jména a dosahy jsou v `ZVUKY`. Bez Web Audio nedělá nic.
- `h.blik` = 1, −1 nebo 0 ovládá blinkr; dokud není nastavené, cvaká sám při pomalém delším zatáčení.
- Nejvíc 22 krátkých zvuků, 4 cizí auta a 26 not rádia naráz. Pauza ztiší svět, skrytá stránka nebo ztráta fokusu uspí celý zvuk.
- Řeč obyvatel: `src/rec.js`. `rekni(veta, postava, x, z)` pustí nahrávku podle věku a pohlaví (`recRole`), bez ní český hlas prohlížeče, jinak brblání. Nová věta bez nahrávky se tedy brblá; „Dobrý den“ jen tomu, komu se vyká. Kontrola: `npm run hlasy` (`tools/hlasy/kontrola.mjs`) najde ve zdrojáku všechny hlášky a nepustí commit, když některé chybí nahrávka nebo řádek ve `vety.txt`; hook `.githooks/pre-commit` zapne `npm ci`. Seznam hlášek musí být pojmenovaná konstanta, ne poskládaný za běhu. Přímá řeč „…“, která se jen píše, patří do `jen_text.txt`. Děti mají vlastní role `dk` (kluk) a `dh` (holka); co mluví `deti[…]`, musí mít obě, dětský hráč si zbytek půjčí od `fy` o 20 % výš. Pár nových vět přidá `balik.py … pridat`, celý balík se kvůli nim neskládá. Zvuk ověří `node tests/run.mjs hlasky`.
- `node tests/run.mjs zvuk zvuk_mista` zvuk vykreslí a změří; s `WAV=1` uloží scény do `tests/out/zvuk_*.wav` k poslechu.
## Bouračky a řízení
- `src/bourani.js`: náraz přidá autu prohlubeň (`material.de`, nejvýš 6), zbytek dělá shader ve `vozidla.js`; síť se nemění. R auto opraví, auto v provozu se opraví při přesunu mimo záběr. Po síti jde `presence.d` v centimetrech. Škoda na tvém autě (`q.skoda`): po 110 bodech, asi sedmi ranách v 60 km/h, motor zhasne a auto jen dojede; R nebo Zpět ho spraví.
- `src/socha.js`: Panna Maria s andílky počítaná z křivek (`plocha`, `telo`, `trubka`, `hlavaSochy`), podstavec, plůtek, kvádrová zídka, chodník a trávník kolem.
- `src/avatar.js`, editor: karty a části jsou v `AV_KARTY`, ke každé patří záběr z `AV_ZABER` (kam se kamera přiblíží). Rysy obličeje jsou řetězec `f` (12 znaků 0 až k, `a` je střed) a barva očí `y`; `avRysy()` posouvá vrcholy hlavy i brýlí a vousů. Starší klient obě pole přeskočí.
- Jemná postava (`postDn`, `lod == 2`): načte ji `nactiDetail(typ)`. Má jiné rozložení textury než běžná, proto má vlastní materiál. Telefon ji po zavření editoru pustí z paměti.
- `src/postoj.js`, skok: `SKOK` má odraz, vrchol a dopad, mezi nimi se přechází podle svislé rychlosti `N.sk`. Dosednutí je pružina `dosed()` a `dosedKrok()`, pokrčí kolena přes `N.dr`.
- `src/ruka.js`, `src/penize.js`: věc v ruce s podáním od obsluhy, výpis peněženky.
- `src/objednavka.js`: příprava před podáním (`pri` sekund v záporném čase `h.pod.t`, pohyb v `deje(t)`), záběry kamery `objZaber` (`h.zab`), jídlo na pult a obrázky v nabídce (čtvrtý prvek položky `nabidka`). E nebo chůze přípravu přeskočí, při omezeném pohybu (`klid`) kamera zůstane. V testu ji přeskočí `sim.akce()`.
- `src/pocitadlo.js`, `server/pocitadlo.js`: počítání hraní na Cloudflare, popis v `server/README.md`. Na claude.ai a localhostu neběží, zkouší se s `?pocitej`. Zkouška: `node tests/run.mjs pocitadlo` a `tests/server_pocitadlo.mjs`.
- `src/casovac.js`: dětský časovač v pauze. Ukládá se do `casovac` (minuty denně, zbytek, den, otisk kódu), „Začít od nuly“ ho nechává; počítá jen běžící hru.
- Auta u plotů v bočních ulicích hledá `autaUPlotu` v `src/mobiliar.js`; že nestojí v jízdním pruhu ani v ničem jiném, hlídá `prekazky`.
- `src/radvenek.js`, `src/rohzmr.js`: Radnice zvenku a křižovatka u zmrzliny. `BEZSLOUPU` jsou kruhy, kam se nedá sloup.
- `src/areal.js`: dvůr cihelny (stohy, komín, cedule); vozík staví až `arealVoz()`, protože potřebuje postavu řidiče.
- `src/chlum.js`: velké hřiště. Fotbálek běží vždy na jednom hřišti `HR`; `hristePrepni()` ho přesune na Chlum a po zápase zpět na Leťák.
- `src/vychod.js`: průmyslová zóna. Pás `VY` leží za hranou dat (x nad 620), rastry `blok`, `cestM` a `oBarva` tam nesahají. Ptá se proto na `naVychode`, `vyDum`, `vyTvrde` a `vySilnice` (volá je `volno`, `strecha`, `naTrave`, `naCeste`, let i mapka). Domy 367 až 371 přidává do `D.domy` funkce `vychodData()`, musí běžet po ostatních `*Data()`.
- `src/zastavka.js`: přístřešek (dům 307, stěny jsou z `plotPridej`), nástupiště, obě větve vlečky (`VLE`, `VLJ`) a odstavené vozy. Jízdní řád je `vlakKde(t)`: vlak u nástupiště stojí 11 s a výstraha na přejezdu (`VLR.z0` až `z1`) začne 5 s před odjezdem. Vozy a lokomotiva jsou v `src/svitky.js` ze stavebnice `haStavba`, ven je přenese `zasDo()`.
- `src/posun.js`: souprava na větvi `VLE` (šest vagonů, lokomotiva vzadu) jednou za 3 až 7 minut asi na dvě minuty zavře přejezd (`posunZ`, plán `POS.kam`). Čeká na vlak s cestujícími (`vlakZ` je jen on), při zakázce uhne hned. Vagony jsou pevné přes `posunUvnitr()` a `posunHrac()`. Každý hráč má posun vlastní, po síti se neposílá, stejně jako vlak. Hlídá `node tests/run.mjs posun`.
- `src/strechy.js`: světlíky a odvětrání na halách 281, 337, 368 a 369 (`LOG_SV`, `LOG_V`), retenční nádrž `NADRZ` a stromy kolem ní.
- `src/graffiti.js`: nápisy na vagonech. Kreslí je `node tools/graffiti.cjs` do `web/graf.webp` (nový řádek do `GRAF` tam a zvednout `GRAF_N` ve hře), hra si obrázek dotáhne až po startu. Jen místní slova, žádné skutečné tagy ani značky.
- `src/prijem.js`: přístřešek na jižní straně haly 337, palety disků jsou krabice s kreslenou texturou (`prijemTex`), kolej v asfaltu je jen obraz.
- `src/zmrzlina.js`: buňka s okénkem u čp. 38, nabídka (`ZMRD`), prodavačka a zmrzlina v ruce. `zmrzlinaData()` běží po `naroziData()`. Po síti jde kód věci v `i[2]` (3 až 8), starší klient ho bere jako prázdnou ruku.
- `src/pamatky.js`: zvonička, stožár vedení, kontejner a kůlna; vše do sítě z `naves()`.
- `src/narozi.js`: ploty na rozích u křižovatek, které v datech končí 8 m před rohem, a vzhled nárožních domů. `naroziData()` běží po `ctyriData()`.
- `src/detaily_sever.js`: vzhled domů v severní polovině obce (z < 0) podle pohledů z ulice. Řádky tabulek `FASN`, `PRUC`, `HMOTY`, `DROBNE`, `ZELEN`, k tomu `KRABICE` (zjednodušený půdorys, `severDomy()` před `detailyData()`), `PLOTYS` a `KERE` (`severData()` před `zelenData()`) a přístřešky a drobnosti v `sever(o)` (volá je `pamatky()`).
- `src/doplnky.js`: domy čp. 93, 96, 162, 163, 184, 218 a 226 podle pohledů z ulice, vstup do továrny u čp. 184 a čistírna odpadních vod. `doplnkyData()` upraví data před stavbou (přidá domy 372 a 373), `PLOTYC` jsou čáry plotů zleva doprava při pohledu z ulice, `doplnky(o)` kreslí zbytek.
- `src/letak.js`: mini přehrada na Klenici (`JEZ`, `jezV` zvedá hladinu ve `voda.js`) a Leťák: síť se třemi vchody (`SITH`), osvětlení a stroje na cvičení.
- `src/hrbitov.js`: hřbitov ve vlastní soustavě `HRB` (počátek severozápadní roh). Náhrobky jsou bez jmen a mizí na dálku. Zkouška všech tří: `node tests/run.mjs doplnky`.
- Volant: `s.zl` ve `fyzika.js` se dotáčí 0,3 s a s rychlostí má menší doraz; s ruční brzdou a ve smyku je plný a hned, na tom stojí drift.

## Lampy a sloupy
- `veVozovce` v `mobiliar.js` hlídá, aby lampa ani sloup s dráty nestály v žádné ulici, na návsi ani v křižovatce. Test: `node tests/run.mjs lampy`.

## Co kde nesmí stát
- `zelenData` v `mobiliar.js` hned po načtení dat uklidí stromy z ulic a keře z domů, dřív než se cokoli staví. `sloupMisto` hlídá lampy, sloupy a značky, `kPlotu` staví popelnice k plotu vedle brány, stojící auta (`body`, `vadi`) jsou celá mimo jízdní pruh. Sloupy a popelnice jsou v `kmeny`, takže neprojde člověk ani auto.
- Popelnice (`src/popelnice.js`): auto je odkopne (`popAuto` před krokem jízdy je vyndá z `kmeny`) volným směrem podél plotu nebo přes něj (`popSmer`), letí jako krabice (`popKrok`), po dolehnutí jsou zase překážkou a mimo dohled se vrátí k vratům. Spoluhráčům jdou v poli `o` jejich stavu (`popPosli`, `popOver`): náraz s rychlostí a potom místo dopadu; odpovídá za ni ten, kdo ji odkopl naposled. Testy: `node tests/run.mjs popelnice popelnice_sit`.
- Srážky s ploty: rastr `blok` má buňky po metru, plot v něm tedy má okraj navíc. Hráč a auto se proto ptají `volnoZdi` (jen domy, kanál R rastru `blok`) a přesných úseček v `plotM` (`plotU` pěšky, `plotAuta` autem). `volno` s ploty zůstává pro rozmisťování věcí, obyvatele a kameru. Nový plot nebo zídka musí mít `plotPridej`.
- Lampy (`src/ohyb.js`): `LAMPY` drží úsek vrcholů každé lampy ve společné síti. Náraz auta (`lampaNaraz` z `jizdaKrok`) sloup ohne podle síly, zhasne ho a spoluhráčům se pošle pole `l` (číslo, ohnutí, směr). Po minutě a mimo dohled všech se narovná. Dřevěné a betonové sloupy vedení se neohýbají.
- Keře (`D.kere`) nejsou překážka, `kereAuto` jen zpomalí auto, zašustí a hodí listí.
- Děti na hřišti (`diteKrok`, `diteVolno` v `zabava.js`) překážku obcházejí, po dvou vteřinách bez postupu si najdou jiný cíl a nohy jim běží podle skutečné rychlosti. Před autem utíkají (`diteAuto`) a auto před nimi samo zastaví (`detiAuto`). Hlídá `tests/naraz_veci.cjs`.
- Běh: švih nohy v `poza()` řídí klouby (stehno do půli, pata dozadu), na krajích švihu přebírá dráha chodidla, aby noha neklouzala.
- Nový sloup přidej do `stozary` (značku do `sloupky`). `naLavce` drží navigaci mimo lávku.
- `node tests/run.mjs prekazky` rastruje celou nakreslenou obec po 25 cm: nic ve vozovce, ve zdi, ve vzduchu ani v sobě, každou ulicí se projde i projede, z mapy se nedá vypadnout.

## Hup na mostě
- `MOHUP` v `most.js` zvedá most i lávku o metr (ve skutečnosti je rovný). `skokKrok` v `jizda.js` auto odlepí jen na mostě, když vozovka klesá rychleji než volný pád; let je `hra.sk`, ve vzduchu se neřídí. Test: `node tests/run.mjs skok`.
- Úkol „Skok přes Klenici“ je celý v `src/skok.js` (číslo 20, mimo řadu). Po dobu úkolu drží `uzavirka()` provoz mimo úsek silnice; R vrací na start (`ZAK[i].navrat`). Rekord `postup.rek.skok` v metrech platí i pro volný skok. Test: `node tests/run.mjs ukol_skok`.
- Nový úkol v samostatném modulu: `UKOLY[číslo]`, `ODEMK[číslo]`, `SEZNAM.push(číslo)`, `ZAK[číslo]` s `od: [x, z]` (začátek) a `auto: 1`, když se začíná v autě; `rek()` vrátí text rekordu do okna.

## Hlas (`src/hlas.js`)
- Mikrofon se zapíná jen kliknutím, mluví se držením Q nebo tlačítka, případně volně s bránou. V tichu a bez hráče v doslechu se neposílá nic.
- Balík `{r, n, p, k, e}` a zvuk `b` (Uint8Array, když `sit.bin`) nebo `d` (base64), IMA ADPCM 16 kHz po 240 ms, nejvýš 5 zpráv za vteřinu. Přijímají se obě podoby.
- Hlasy mají vlastní větev `zvuk.hlasy` mimo `out`, proto je pauza ani ztráta fokusu neztiší; skrytá karta a „Ticho“ ano. Slyšet je do 40 m a jen 6 nejbližších.
- `sim.hlasApi` je rozhraní pro testy (`posli` se dá podvrhnout). `node tests/run.mjs hlas hlas_mobil hlas_sit`; `hlas` měří i zpoždění, útlum a objem dat.
## Svět, úkoly a postup
- `chuze.js` chůze, výskok, přelezení, klouzání podél zdí; `obyvatele.js` denní režim podle hodiny, uhýbání, hlášky (`hlaska(p)`); `rezim.js` kdo kde je během dne: svítící okna podle hodiny, směny v halách, větší děti ráno na zastávce, dopoledne ve škole a večer domů (nikoho nepřidává, jen přesouvá a skrývá; test `rezim`); `postup.js` hvězdy, pověst, rekordy, razítka a nápovědy, ukládá se jediný objekt `postup`; `zakazky.js` úkoly 5 až 10, úkoly 11 až 13 jsou v halách, 20 je skok (`skok.js`).
- Nová zakázka: řádek v `UKOLY`, body pro odemčení v `ODEMK` a obsluha v `ZAK` (`start`, `krok`, `stav`, `smer`, `rada`, `konec`). Rekord zapisuje `zapisRekord(jmeno, hodnota)`.
- `rada.js`: věta „co teď dělat“ ke každému úkolu (`RADA_U[číslo]`), ukáže se 14 s na začátku části a znovu po 20 s bez přiblížení. Zakázka ji přebije vlastní `rada()`. Konec úkolu musí říct, proč to nevyšlo. Text „Klepni sem“ v ukazateli dělá na telefonu totéž co R.
- Každé okno má viditelné tlačítko zpět, i pohled shora (`#zhry`). Hlídá to `node tests/run.mjs novacek zpet`.
- Test zakázky stojí na `tests/pomoc.cjs` (`jdi`, `jed`, `st`, `odemkni`); očekávání patří do `tests/run.mjs`.
## Návrat po výpadku a plná parta
- Stránka má při každém načtení náhodnou značku karty (`znacka` v `ws.js`, jde jako třetí podprotokol, ostatním se neposílá). Server podle ní při návratu zavře staré spojení (4009), takže nikdo nestojí v obci dvakrát a vejde se i do plné party. `uklid()` ve `worker.js` hlídá mrtvá spojení i za provozu.
- Jména ostatních se na obrazovce srovnají nad sebe (`hraciJmenaKrok`), na nízkém displeji jsou větší. Deset hráčů, data, jména a výpadek hlídá `node tests/run.mjs multi10`.
## Výrobní haly zevnitř (`src/haly.js`, `src/cihelna.js`, `src/panely.js`, `src/kola.js`, `src/regaly.js`, `src/sedacky.js`, `src/svitky.js`)
- Hala je místnost v `dum` jako Radnice, jen má `dum.hala`; funkce `rd*` v `radnice.js` ji hned na začátku předají `ha*`. Scéna se staví až při prvním vstupu (`HALY[id].postav`), venku stojí jen dveře (`haDvereVen`).
- Nová hala: záznam v `HALY` (dveře `dv`, zakázka `zak`, stanoviště `zast` pro popisy a dětskou exkurzi), stavba přes `haStavba` (sloučené sítě, ztmavení u země, stíny do podlahy) a `haPlast` (podlaha, stěny, vazníky, světlíky). Překážky `pr` jsou `[x0, z0, x1, z1, výška]`, drží chodce i kameru.
- Hala bez `zak` (Výroba sedaček, Hala se svitky) je jen k prohlídce: nemá směnu ani růžový kruh.
- Více hráčů: `HA_KODY` je číslo místnosti posílané sítí (0 venku, 1 Radnice, 2 a výš haly); vidí se jen hráči ve stejné. Novou halu přidej na konec, pořadí neměň.
- Hra je objekt pro `haHraStart`: `krok` (pevný krok), `kresli` (snímek), `kamera`, `klavesa`, `rada`, `konec`; běží jen s misí a skončí přes `hotovo`. Tlačítka kreslí `haTlac`, odezvu `haHlas`. Zakázku zapíše `haZakazka`, dítěti dá místo práce exkurzi.
- Přilbu a vestu dělá postava sama: doplněk hlavy 5 v `avNaHlavu` a barva `'vesta#rrggbb'` v `oblec`.
- Montáž kol (`src/kola.js`) má regál se závažíčky, zakladač a ovíječku podle fotek (viz README), sklad a zbytek vybavení jsou typické, ne doložené. Schedl je v hale 337 s kancelářemi 340, Preymesser v hale 181 (vede do ní vlečka), Magna ve 339 a 369. Sedačky a svitky jsou podle fotek od zadavatele.
## Noc (`src/lampy.js`)
- Lampy nejsou světla three.js. `lampyMapa()` spočítá jednu malou texturu (2 m na bod: síla, výška země, směr k lampě) a doplněk v `lights_fragment_end` podle ní přisvítí každý povrch, který světlo bere, i postavy a auta. Ve dne a uvnitř budov je `lmp.x` nula. Nová lampa: `lampaPridej(hlavice, kdy)`.
- `lampySviti(h)` rozsvítí mezi 20.42 a 21.00, zhasíná mezi 4.30 a 4.48. Záře hlavic je jedna síť bodů, světlomety provozu jedna síť pruhů na silnici (`kuzely`, nejvýš 10 nejbližších aut); skutečné světlo má jen auto hráče.
- Lampy na sloupech s dráty podél hlavních silnic a tři na okraji návsi jsou odhad polohy. Hlídá `node tests/run.mjs lampy`.
## Vlastní postava (`src/avatar.js`)

- Dětské oblečení je v `deti.js`: sedm střihů (`o` ve vzhledu, jen typy 10 a 11) vznikne rozříznutím sítě těla, bez dalších dat a bez kreslení navíc. `detOblec(postava(...), o)` převlékne i děti v obci. Látky 11 až 14 v materiálu postavy: holá kůže, proužky, vršek bez textury, druhá barva rukávů.
- Došlápnutá noha drží na místě: `nohaDrz()` v `postoj.js` si pamatuje otisk ve světě a po zastavení nebo otočce srovná nohy úkrokem. Dostává ho hráč a ostatní hráči (`nohyN`), dav jde stálou rychlostí a nepotřebuje ho. Kdo pustí klávesy, srovná nohy krokem už pod 0,7 m/s (`N.st`), v běhu jede noha těsně před dopadem rychlostí země a náklon těla ji nezatlačí pod zem (`N.np`, `N.nk`). Prokluz měří `node tests/run.mjs nohy`.
- `avatarMuj()` uložený vzhled (obyčejný JSON do 300 B), `avatarOver(o)` z čehokoli udělá platný a nikdy nevyhodí chybu, `avatarPostava(a)` skupina jako `postava()`, `avatarUvolni(g)` ji uklidí. Data odjinud pouštěj vždy přes `avatarOver`.
- `pan` se za běhu vymění (`avatarPan`), proto si odkaz na něj nikde neschovávej. Kdo chce vědět o změně, přidá funkci do `avatarZmena`.
- Čepice, brýle, vousy a batoh jsou vrcholy navíc ve stejné síti s vahami kloubů hlavy nebo trupu, takže nepřidávají volání. Tvar se změří paprsky na síti daného typu. Materiály 8 a 9 v shaderu berou barvu z uv, záporná pátá barva obarví boty.
- Editor kreslí náhled hlavním plátnem ze `snimek` (`avatarSnimek`); hra zatím stojí přes `pauzaDej`, jen bez okna pauzy.
- „Začít od nuly“ postavu nechá.
- Pohlaví a věk určuje typ těla `t` (10 kluk, 11 holka), zvlášť se neukládají: `avZena(t)`, `avDite(t)`, `avTyp`. Za dítě (`jsemDite()`) není ve hře alkohol, cigarety, zvaní na pivko ani řeči o nich; u cizích hráčů se to hlídá i při příjmu.
## Domy podle předloh (`src/stavby.js`, `src/radovky.js`)
- Dům v `STAV` nestaví `domy()`, ale `stavby()` nebo `radovky()`; půdorys pro srážky zůstává v `D.domy`. Řadovky mají souřadnice u (podél ulice) a v (do hloubky), `radB(u, v)` je převede do obce.
- `radovkyData()` běží po načtení terénu a upravuje data okolí (ploty, obrubníky, stromy, osu vedlejší ulice). `STARI` v `domy.js` musí mít znak pro každý dům.
- Vše se skládá do společných sítí, další dům nepřidává volání.

## Podrobnosti domů a plotů (`src/detaily.js`, `src/domy4.js`)
- Vše podle pohledů z ulice, klíčem je číslo domu v `D.domy`. `PRUC` popisuje jednu stěnu (okna, dveře, vrata, barevná pole, opadanou omítku, balkony, stříšky), `DROBNE` pilířky, schránky a střešní okna, `PLOTYJ` druh a barvy plotu. Popis domů, které v datech chybí, je ve `FASN`; `web/data.json` se nemění.
- Jižní polovina obce (z ≥ 0) má doplňky v `src/detaily_jih.js`: další záznamy do `PRUC`, `HMOTY` a `DROBNE`, vzhled domů `JIHF`, ploty `JIHP` (podle domu), `JIHU` (podle místa), `JIHN` a `JIHL` (nové), zeleň `JIHZ`, řadu garáží `JIHG` a v `jihDrobnosti()` volně stojící věci v síti domů. Klíč `PRUC` s písmenem (`116b`) popisuje druhou stěnu téhož domu, první značka `>n` říká, o kolik stěn dál leží.
- Dům s `PRUC` má na té stěně jen holou zeď a prvky přidá `pruceli()` jako ploché díly do společné sítě fasád. Prostorové díly jdou do sítě `ko` v `domy()`. Obojí je bez volání navíc.
- Úsek v `D.ploty` má nepovinnou devátou položku `{ b, z, v, vb, k }`: barva výplně, zdivo, pole vrat v atlasu, barva vrat, krytka zídky. Pole atlasu plotů jsou světlá a barví je vrchol.
- `OTOCENE` a `VYSKY` opravují hřeben a výšku tam, kde je data mají jinak než pohled.
- Čp. 186 je v `vila.js` (dům 201). `vilaB(x, z)` převádí místní osy (jih, západ) do obce, půdorys v `D.domy` nahrazuje `vilaData()`. Kryté stání za arkádou je průchozí, jeho stěny jsou z `plotPridej`. Hlídá `node tests/run.mjs vila`.
- Čp. 120, 126, 66 a 252 a přečerpávací stanice jsou vlastní modely v `domy4.js`: `ctyriData()` upraví ploty a keře, `ctyri()` staví na konci `radovky()` s jejími pomocníky.
- `HMOTY` v `src/hmoty.js`: dům jako skupina částí nad stejným půdorysem (`S` štít do ulice, `P` okap do ulice, `V` valba, `U` pult, `F` rovná) s vikýři `D`, `L`, `R`; zápis je v komentáři nad tabulkou. Rozměry jsou v decimetrech nad zemí, poloha v procentech uliční strany. Srážky se neřídí hmotami, ale půdorysem z dat, proto část nesmí ven z půdorysu. `ZELEN` tamtéž odstraní nebo přidá keře, smrky a túje před domem.
- Co kde stojí, se zapisuje do `detI`; `tests/detaily.cjs` podle toho hlídá vozovku, zem, stěny a vchody. Nový prvek tam zapiš také.

## Modely (`modely/`, `src/vozidla.js`, `src/lide.js`, `src/veci.js`)
- Vozidla: `vozH[druh]` je síť se dvěma řidšími verzemi `d`, `a` je přípona atlasu (`VOZY_A` v nacteni.js), atribut `dl` = 2 mají vrcholy kol. Druhy: hatch, kombi, suv, van, traktor, kamion, bus, celni a vagon (vlak).
- Drobné věci: `vec('kolo')` vrátí hotový Mesh, seznam a rozměry jsou na začátku `veci.js`. Každá je jedno volání.
- Textury modelů jsou nejvýš 1024 px, paměť grafiky je malá.
## Jízda a provoz
- `src/fyzika.js` jsou čisté funkce kroku bez three.js: `fyzKrok` (jednostopý model), `posun` (srážka s klouzáním, auto se nikdy nedostane do překážky), `razDvou`. Ladí se konstantami `AUTO_`, `KAMION_`, `TRAKTOR_` a povrchy `ASFALT`, `TRAVA`, `PLAC`; po změně spusť `node tests/fyzika.cjs` (bez prohlížeče, sekunda).
- `autoKrok(dt)` dělí dt na kroky nejvýš 1/60. `h.bok` je boční skluz zadní nápravy, `h.ot` otáčky 0..1, `h.rz` stupeň, `h.smy` pískání pneumatik 0..1. Při přemístění auta nuluj i `h.w`.
- `kameraKrok(dt, X, Z)` je kamera za hráčem; `pruhled` hlídá domy, ploty i listí.
- `provozKrok` řídí cizí auta: `u.obl` oblouk na křižovatce, `u.obj` objíždění, `u.sok` po nárazu, `u.cek` jak dlouho čeká. `vidno(x, y, z)` říká, jestli to místo je v záběru; auto smí zmizet jen mimo něj. Chodce řidiči vidí přes `p.wx`, `p.wz`.
- Každé jedoucí auto má vlastní materiál (`ozivit`), uniformy `uk` (kola, náklon) a `us` (brzdy, blinkr).
## Více hráčů (`src/sit.js`, `src/hraci.js`)
- `sitMistnost()` je jediné místo, které ví, odkud místnost je: `mistnostWS` (ws.js, vlastní server), jinak `window.claude.use('room')`, jinak null a hra je pro jednoho. Bez místnosti se v `snimek` nevolá nic.
- Posílá se nejvýš 10× za sekundu a jen pole, která se změnila; formát je v záhlaví `sit.js`. Změna významu polí = zvednout `SIT_V`, jiná verze se nekreslí. Odesílá se to, co je vidět (poloha, náklon a póza `pan` nebo auta), takže nová činnost hráče se u ostatních ukáže sama.
- Příjem: `sitVzor` ověří každé číslo, `avatarOver` avatara, jméno projde `sitJmeno` a kreslí se jen přes canvas nebo textContent. Do hry nikdy nepouštěj pole z presence přímo.
- `hraciPohyb` ukazuje stav asi před 150 ms (podle kolísání až 400), výpadek dopočítá nejvýš 0,3 s, rychlejší pohyb než 12/70/65 m/s je přenesení bez klouzání.
- Kreslí se nejvýš 12 nejbližších, ostatní jsou na mapce. S hráči nejsou srážky. Hodina, provoz a obyvatelé jsou u každého vlastní.
- Na zprávy (`sitPosli`, `sitNa`) se nespoléhej, mohou se ztratit nebo být zakázané; co musí dojít, patří do `sitPole`.
- Zkouší se přes `tests/_mistnost.cjs` (náhradní místnost, zpoždění, ztráta, zlomyslní hráči; návod v záhlaví): `node tests/run.mjs multi multi_mobil`.
## Závod s kamarády (`src/zavod.js`)
- Úkol číslo 21, mimo řadu jako skok. Server ani místnost o něm neví: každý posílá v poli `zv` jen svůj stav (popis v záhlaví), pořadí a výsledky si počítá každý sám z polohy ostatních. Starší klient pole přeskočí.
- Start: hodiny hráčů se neporovnávají. Pořadatel každou sekundu opakuje, kolik zbývá, platí nejdřívější odhad. Čas jede podle skutečných hodin, takže pauza ho nezastaví.
- Jezdce určuje `kdo`, ne číslo hráče; to se po výpadku mění. Po dobu závodu jsou cizí auta vyndaná z `auta` (`zavodProvoz`), protože je má každý jiná; vrátí je `konec()`.
- `ZAK[i].smi()` je nepovinná podmínka zakázky, `ZAK[i].vysledky()` doplní okno po konci. Zkouška: `node tests/run.mjs zavod zavod_mobil`.
## Server (`server/worker.js`, `src/ws.js`)
- `mistnostWS()` má stejná volání jako místnost na claude.ai. Kód party je v adrese (`#parta=`) a v `sklad` pod `parta`. Nasazení a zkoušky popisuje `server/README.md`.
## Pravidla
- Snímky Mapy.com Panorama (../data/most, ../data/naves, ../data/fasady; © Seznam.cz) jsou jen předloha pro oči. Do hry, do `web/` ani do gitu nesmí. Do hry jen vlastní výtvor nebo CC0 / ČÚZK CC BY 4.0, zdroj zapiš.
- Klíč k api.mapy.com přidává proxy sama. Nikdy ho nehledej a nikam nepiš.
- Postava je vždy vidět (žádný pohled z první osoby). Po alkoholu se neřídí, nelétá a neplní úkoly; alkohol a cigarety nikdy u dětí. Vodka, cigára a pivo jen za vydělané peníze.
- Hospoda je restaurace Radnice („na Radnici“, „na Rko“), čepuje Plzeň. Krám Potraviny je na návsi naproti zastávce. Vrátný u Preymesseru vyběhne a nadává. Texty česky, krátce, bez pomlček.
- Skutečné osoby z obce se do hry nedávají.
- Snímek na nízké kvalitě nesmí zdražit: porovnej `mereni` před a po.
- Haly nesmějí jen mávat naprázdno. Cihelna: `ciRobot` bere čtveřice cihel z vozu na stolek před pásem, tempo mu dává pořadí cihly na pásu (`F`), proto stíhá i zrychlenou směnu. Svitky: `svPreklad` vede dva jeřáby a místa pro svitky (vagon, sklad, odkládací místo, návěs); vagon se vymění a návěs vyprázdní, jen když tam nemíří kamera.
- Šála fanouška: `src/sala.js` ji tvaruje podle povrchu trupu a veze na stejné póze jako tělo (`OHYB`).
- Doporučení a návrhy veřejného prostoru jsou vidět jen s `?navrh` v adrese.
- Ohýbání (`src/ohyb.js`): lampy i značky jsou v `LAMPY`, značky (`zn`) až za lampami. Novou značku kresli přes `znTyc` a `dil(znO, …)`, uzavři ji `znHotova(x, z, od)` a dej ji do `sloupky`, jinak se neohne.
- Vibrace telefonu (`src/vibrace.js`): vzor podle jména zvuku v `VIBRACE`, volá je `zv()` i se zvukem vypnutým. Vypínač je v pauze.
- Motory vozidel: `motAuta(q)` řekne, který soubor vozidlo hraje. Vozidlo, které řídíš, má všech 12 smyček (`motHraj` + `motNastav`), cizí jen čtyři (`motCizi`), otáčky a řazení si počítá z rychlosti. Cizí motory se stahují až 10 s po zapnutí zvuku. Kamion a autobus po zastavení syknou (`vzduch`), při couvání pípají (`couva`). Kontrola: `node tests/run.mjs vozidla_zvuk` (`WAV=1` uloží ukázky).
- `web/data.json` drž zaokrouhlený na tisíciny, start hry se má vejít do 7,2 MB.
