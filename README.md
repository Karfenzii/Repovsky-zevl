# Řepovský zevl
Hra v prohlížeči ve skutečné obci Řepov. Jak je postavená, jaká platí pravidla a jak se testuje: `ARCHITEKTURA.md`.

    npm i && npm run build && npm run hra
    npm test

AI agenti začínají v `AGENTS.md`.

`modely/` jsou skripty, které vyrobily vozidla (`vozy.py`, tvary a výkresy ve `vozy_typy.py`), postavy (`postavy.py`) a jejich vzdálené verze (`zmensi_dalku.mjs`).
Vozidla jsou vlastní výtvor: obecné tvary bez značek, SPZ obsahují písmena, která se v Česku nepřidělují (kromě „3D REPOV“).
Data: ČÚZK (CC BY 4.0), VÚV.
Hlasy obyvatel `web/hlasy.mp3` jsou umělé, namluvené v elevenlabs.io (model eleven_v4, bezplatný účet: jen nekomerční použití a s uvedením zdroje, před jiným použitím ověř podmínky). Věty, nálady a role jsou v `tools/hlasy/vety.txt`, stříhá je `rez.py` a skládá `balik.py` tamtéž. Děti mluví hlasy Teddy Twinkle (kluk) a Chutki (holka) z tamní knihovny, zdrojové nahrávky jsou v `hlasy-src/` (`dk*`, `dh*`). Že každá hláška ve hře má nahrávku, hlídá `npm run hlasy` a git před každým commitem.
Rádio (`src/zive.js`): živé stanice si prohlížeč hráče pouští přímo ze serverů play.cz, adresu mu řekne `api.play.cz`. Hra vysílání nepřeposílá ani nenahrává. Podmínky play.cz pro cizí přehrávače se nepodařilo najít, pro veřejné nasazení je potřeba se zeptat; stanice Českého rozhlasu v nabídce schválně nejsou, jejich podmínky vkládání do cizích přehrávačů omezují. Na claude.ai živé vysílání nejde, hrají tam vlastní stanice. Nahrávky `web/radio0.mp3` (Rádio Klenice, dechovka) a `web/radio3.mp3` (Večer na Rku, klavír) jsou vlastní skladby hry zahrané na skutečně nahrané nástroje VSCO-2-CE a VCSL (Sam Gossner, CC0) z npm balíčků `@minicut/music-samples-1` a `-2` verze 1.0.0; vyrábí je `tools/radio/nahraj.py`. Hovor na Radnici se skládá za běhu z nahrávek v `hlasy.mp3`.

Zvuk motorů `web/motor0.mp3` až `motor6.mp3` (0 až 3 tvoje auto, 4 kamion, 5 autobus, 6 traktor) je spočítaný programem Firing Order (https://github.com/Meenic/firing-order, port do JavaScriptu https://github.com/rayhe/firing-order-web, © 2026 Meenic a rayhe, licence MIT), verze 011a54d. Vyrábí je `tools/motory/motory.mjs`; čtyřválec 1.4, autobus a traktor jsou vlastní nastavení, kamion je upravený Semi-truck Diesel. Kód toho programu ve hře není.

Smyky a rány `web/razy.mp3` skládá `tools/zvuky/razy.py` ze zvuků z OpenGameArt.org (oříznuto, srovnána hlasitost, smyčky prolnuté): pneumatiky „Car tire squeal skid loop“, audible-edge (Tom Haigh), vložil qubodup (https://opengameart.org/content/car-tire-squeal-skid-loop, CC BY 3.0) a „Car Tire Skid Squealing“, Mike Koenig (Soundbible), upravil qubodup (https://opengameart.org/content/car-tire-skid-squealing, CC BY 3.0); rány „Crash Collision“, qubodup (CC0), „75 CC0 breaking / falling / hit sfx“, rubberduck (CC0) a „Metal Impact Sounds“, BMacZero (CC0).

Ozvěna v halách a na Radnici (`zvOdezva` v `src/zvuk.js`) je vlastní kód; nápad skládat odezvu místnosti z doznívajícího šumu je z reverbGen (https://github.com/adelespinasse/reverbGen, Apache 2.0).
Stáří domů: RÚIAN, ČÚZK (`STARI` v `src/domy.js`).

Poloha sochy Panny Marie je bod ze ZABAGED a průběh plotů na nárožích i parcela zvoničky jsou z katastru (ČÚZK, CC BY 4.0). Tvary a barvy v `src/pamatky.js`, `src/socha.js` a `src/narozi.js` jsou vytvořené podle pohledů z ulice na Mapy.com, ty sloužily jen jako předloha pro oči a ve hře ani v repozitáři nejsou.

Editor postavy a vlastní hráč na počítači používají jemnější verze týchž postav (`web/d<typ>.json`, `d<typ>.webp`, `d<typ>n.webp`, dohromady 7,4 MB). Vznikly z týchž balíčků MakeHuman jako ostatní postavy příkazem `DETAIL=1 python modely/postavy.py …` a stahují se jen po jedné, až když jsou potřeba.

Radnice zvenku (`src/radvenek.js`) a křižovatka u zmrzliny (`src/rohzmr.js`): půdorysy ČÚZK (CC BY 4.0), vzhled podle Mapy.com Panoramy ze všech směrů. Cihelna (`src/areal.js`, `src/panely.js`), hřiště na Chlumu (`src/chlum.js`) průmyslová zóna (`src/vychod.js`, `src/sedacky.js`), hala se svitky (`src/svitky.js`) a vlaková zastávka s vlečkou (`src/zastavka.js`): rozměry z ortofota ČÚZK (CC BY 4.0), vzhled podle fotek od zadavatele a Panoramy ze silnice I/16. Snímky a fotky sloužily jen jako předloha pro oči, v repozitáři ani ve hře nejsou. Znaky firem, jména a tváře taky ne; bannery, čísla dílů a výsledek na tabuli jsou vymyšlené.

Domy čp. 93, 96, 162, 163, 184, 218 a 226, čistírna (`src/doplnky.js`), přehrada a Leťák (`src/letak.js`) a hřbitov (`src/hrbitov.js`): půdorysy a hranice podle ortofota a katastru ČÚZK (CC BY 4.0), vzhled podle Mapy.com Panoramy a fotek od zadavatele. Snímky ani fotky ve hře nejsou, sloužily jen jako předloha.

Tenisový kurt (`src/tenis.js`): poloha, rozměr a natočení podle ortofota ČÚZK (CC BY 4.0), síť, pletivo, stolička a lavičky jsou typické, ne doložené. Soupeři jsou vymyšlení. Vše je kreslené a počítané v kódu, bez obrázků a nahrávek.

Stánek Zmrzlina Řepov (`src/zmrzlina.js`): poloha a rozměr z ortofota (ČÚZK, CC BY 4.0), provozní doba z cedule na Mapy.com Panoramě, sortiment podle fotek od zadavatele. Snímky sloužily jen jako předloha, kresba na štítu je vlastní, ceny jsou vymyšlené.

Podle fotek z Wikimedia Commons (autor Juandev, 5. 2. 2015, CC BY-SA 3.0) jsou postavené domy v `src/stavby.js`: „Řepov, škola“, „Řepov, dům III“, „Řepov, cihlový dům“ a „Řepov, autobusová zastávka“. Fotky byly jen předloha, v repozitáři ani ve hře nejsou.

Haly v průmyslové zóně jsou postavené podle fotek od zadavatele (sedačky, svitky, vlaková zastávka, regál se závažíčky na montáži kol, přístřešek s paletami disků) a podle fotek na webech schedl.de, preymesser.de a magna-automotive.jobs.cz (žluté stroje, zakladač, ovíječka). Fotky byly jen předloha, v repozitáři ani ve hře nejsou. Dům čp. 186 (`src/vila.js`) a střechy, světlíky a retenční nádrž logistického areálu (`src/strechy.js`) jsou podle fotky, letecké fotky a plánu od zadavatele, půdorysy z RÚIAN a ortofota ČÚZK (CC BY 4.0). Vlaky, vozy a lokomotiva jsou vlastní modely, žádný cizí model se nepoužil.

Průčelí a ploty ostatních domů (`src/detaily.js`) a domy čp. 120, 126, 66 a 252 (`src/domy4.js`) jsou podle pohledů z ulice v Mapy.com. Snímky byly jen předloha, neukládají se ani nezobrazují.

Řadovky čp. 239–245, domy čp. 176, 180, 183 a křižovatka u severní zastávky (`src/radovky.js`): půdorysy RÚIAN, poloha z ortofota ČÚZK, vzhled podle pohledu z ulice v Mapy.com. Snímky se neukládají ani nezobrazují.

Postavy vycházejí z MakeHuman. Co je o licenci ověřené:
- Tvary těl a obličejů (`targets.npz`) jsou z balíčku makehuman 1.3.2 na PyPI. Licence CC0 je zapsaná přímo v souboru.
- Základní síť, kostra, oblečení, boty, vlasy, obočí a textury kůže jsou z makehuman-data 1.1.1 (archive.ubuntu.com). Tenhle balíček uvádí AGPL3 a CC0 jen jako výjimku pro export z programu. Program 1.3.2 píše, že přibalený grafický obsah vyšel jako CC0, ale balíček na PyPI tyto soubory neobsahuje (stahuje je z repozitáře makehumancommunity/makehuman-assets). Shoda souborů s CC0 vydáním proto NENÍ ověřená; před zveřejněním hry je potřeba je s tím repozitářem porovnat nebo z něj vzít.
- Úpravy (montérky, dres, trika bez potisku, čepice, batoh) jsou vlastní.

Obloha `web/mraky.webp` je vlastní výpočet (`python tools/mraky.py web/mraky.webp`), silnice, značky, sloupy a krajina za hranou vznikají v kódu (`src/silnice.js`, `src/okoli.js`).

Nová výroba modelů (po každé změně `vozy.json` nebo `postavy.json` je nutný i poslední krok pro dálku):

    python modely/vozy.py <výstup> <složka s meshoptimizer>      # vozy*.webp a vozy.json do web/
    python modely/postavy.py <data 1.3.2> <data 1.1.1> <výstup> <složka>   # t*.webp do web/, postavy.bin jako base64 řetězec do web/postavy.json
    node modely/zmensi_dalku.mjs web <složka s meshoptimizer>
    node tools/zabal.mjs                                         # nakonec oba soubory zabalí na třetinu

Když se mění jen některé vozidlo, ostatní zůstanou beze změny:

    python modely/vozy.py <výstup> <složka s meshoptimizer> bus
    node modely/zmensi_dalku.mjs <výstup> <složka s meshoptimizer>   # postavy.json ve výstupu chybí, hláška o něm nevadí
    node modely/vymen.mjs <výstup>/vozy.json bus                     # a zkopírovat vozy4.webp a vozy4_m.webp do web/

Logo `web/logo.svg` je vlastní kresba, nápis převedený na křivky z písma Passion One (SIL Open Font License).

Linka 30 do Řepova: číslo podle zprávy uživatele a webu DPMLB (seznam jízdních řádů). Místa zastavení a délka stání jsou odhad. Vzhled autobusu (červená, bílé pruhy, tmavě modrý spodek, červené kryty na střeše, záď) je vlastní model a kresba podle tří fotek od uživatele; fotky slouží jen jako předloha a nejsou v repozitáři, bez značky výrobce a s vymyšlenou SPZ.
