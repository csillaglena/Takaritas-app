# Ragyogó

Magyar és német nyelvű takarítási napló. A GitHub Pages webhely forrása a `docs` könyvtár. A webhely nyilvános, a munkanapló saját Supabase-projektben marad.

## Üzemeltetési feltételek

- Külön, kizárólag ehhez az apphoz létrehozott ingyenes Supabase-projekt szükséges. A nyílt regisztrációt az Authentication beállításaiban ki kell kapcsolni. Egyetlen, a vezérlőpulton létrehozott és megerősített fiók szükséges. A jelszó-visszaállításhoz a webhely pontos URL-jét a Site URL és az engedélyezett átirányítások között kell megadni. A beépített levélküldés korlátozott, a projekt tulajdonosának e-mail-címével érdemes beállítani.
- A `setup.sql` ehhez az egyetlen fiókhoz köti a naplót. A szabályok külön tiltják más fiók hozzáférését. A regisztráció tiltása önálló szerverbeállítás.
- Az app a docs/config.js fájlból olvassa a projekt címét és a nyilvános sb_publishable_ kulcsot. Titkos kulcs, adatbázisjelszó vagy személyes adat nem kerülhet a tárolóba.
- A saját eszközt képernyőzárral védd. A tartós bejelentkezés és az offline adatok a böngészőben maradnak. Kijelentkezés előtt szinkronizálj. Az exportált JSON személyes adatokat tartalmazhat, titkosítás nélkül. Ne töltsd fel a GitHubra.
- A helyi szótár működéséhez nem kell hálózat. A választható MyMemory fordítás külső szolgáltatás, az elküldött szöveget tárolhatja. Bizalmas szövegekhez hagyd kikapcsolva és használd a kézi fordítást. A szolgáltató korlátai vagy hálózati hiba esetén a fordítás várakozik.
- A szinkronizálás nyitott appban működik. Két offline eszköz párhuzamos indítását nem lehet kizárni. A közös naplóban egy aktív munka van. Eltérés esetén a másik változat külön megmarad. A havi összesítés másodpercpontos, a sorok egész perceket mutatnak.

## 2. szakasz – Tervezés

- A kezdőlap Ma részén az aznapi nyitott időpontok és a pakolólista látszik. A munkahely „Mit vigyek?” gombjával adhatsz hozzá tételeket. A pipák az adott napra szólnak.
- Az ismétlést a munkahely szerkesztésekor állíthatod be. A „2 naponta” a kezdőnaptól minden második naptári napra ütemez. A „2 naponta + P, Szo, V” megtartja a kétnapos ritmust, és hozzáad minden pénteket, szombatot és vasárnapot. A közös napok csak egyszer számítanak. A kezdőnap a kétnapos sorozat egyik napja legyen. A „Péntek, szombat, vasárnap” mindhárom napra, a „Hétvége” szombatra és vasárnapra tesz egy-egy időpontot a megadott időben, a kezdőnaptól számítva. A Naptárban egyetlen időpontot is áthelyezhetsz vagy lemondhatsz indoklással. A többi alkalom a helyén marad. A havi nézet a teljesített munkákat és Ausztria országos ünnepnapjait is jelzi.
- A Naptárba mentés egyetlen eseményt ad át ICS-fájlként, a megadott időtartammal (ennek hiányában 60 perccel) és 30 perccel korábbi emlékeztetővel. A telefonon jóvá kell hagyni az importálást. Ha később módosítod az időpontot, a telefon naptárát külön frissítsd.
- A heti és havi feladatok az utolsó teljesítés után hét nappal, illetve egy hónappal válnak esedékessé. Hónap végén szükség esetén a rövidebb hónap utolsó napja számít. Az egyszeri feladat az adott alkalomra szól. A „Kimaradt” gombbal a következő látogatásra viheted át.
- A Továbbiak → Munkahelysablonok alatt a Lakás, Ház, Iroda, Lépcsőház, Étterem és Praxis sablonokat szerkesztheted. A változtatás az új munkahelyekre vonatkozik. A helyiség adatlapjáról az állandó feladatokat a helyiséggel együtt másolhatod másik munkahelyre.

### Heti beosztás és szabad idő

- A munkahely szerkesztésénél az Ismétlődés menüben a hét bármely napját kiválaszthatod. A kezdődátum utáni első megfelelő napon indul a sorozat, a kezdőnapot is beleértve. Egyetlen vasárnap kihagyásához a naptárban az adott alkalmat mondd le. A kétnapos ismétlődés a kezdőnaphoz igazodik, így a hétfővel kezdődő hetekben felváltva három és négy alkalmat kapsz.
- A Naptár havi nézetében a színes számokat a naptár alatti névsor azonosítja. A Hét nézetben a nyilakkal lapozhatsz a hétfőtől vasárnapig tartó hetek között. Az áthelyezett eredeti és a lemondott időpont nem foglal helyet.
- A Szabad idő keresése résznél állítsd be a legkorábbi kezdést, a munka hosszát és az utazási időt. A zöld gombok a választott kezdéstől éjfélig a napló alapján szabad idősávokat mutatják. A keresés a megadott utazási időt minden meglévő munka előtt és után kihagyja. A lefoglalt időt az adott alkalom időtartama, ennek hiányában a munkahely tervezett ideje, végül 60 perces becslés adja. A keresés nem olvassa a telefon külső naptárait.
- Zöld időszakra koppintva a kezdést módosíthatod, és meglévő vagy új munkahelyhez is rögzítheted az időpontot. Az egyszeri időtartamot az óradíjas becslés és a naptárexport is figyelembe veszi. Az új sorozat szerkesztésekor az első alkalomnál ellenőrizzük az ütközést. A további átfedések a naptárban látszanak.

## 3. szakasz – Munkahelyi adatok és német kommunikáció

- A munkahelyen az Adatok gombbal módosíthatod a címet, a kapcsolattartót, a hívható számot, a fontos tudnivalókat és a zárási ellenőrzőlistát. A címre koppintva a cím átkerül az Apple Térképekhez. A zárási pipák látogatásonként külön mentődnek.
- A Kulcsok alatt rögzítheted az átvételt és a visszaadást. A Beszerzés alatt felírt tételeket és a nálad lévő kulcsokat a Továbbiak menüben munkahelyenként összesítve látod. A lezárt tételek az előzményekben maradnak.
- A helyiség Fotók gombjánál vagy egy elmentett jegyzet kameraikonjánál választhatsz képet. Az app helyben újrakódolja JPEG-ként, legfeljebb 1280 képpontos hosszabbik oldallal. Az eredeti képet őrizd meg külön. A csatolmányok a saját, sorjogosultsággal védett naplóban vannak, így az offline másolat és a JSON-mentés is tartalmazza őket. A napló minden módosításkor egészben szinkronizálódik. Ezért a kódolt képekhez összesen 4 MB-os keretet használunk. A napló és az export személyes adatokat tartalmazhat. A helyiség vagy jegyzet törlése a hozzá tartozó fotókat is eltávolítja.
- Jegyzethez a Diktálás magyarul gomb vagy a magyar billentyűzet mikrofonja használható. A hangfeldolgozás szolgáltatója a készüléktől függ. A felolvasáshoz német hang szükséges.
- A Mázli és a Továbbiak menüből is eléred a német mondatokat és az üzenetfordítót. Az ismert kifejezések helyben fordíthatók. Ismeretlen német üzenetet csak külön jóváhagyás után kap a MyMemory. A magyar tudnivalók és bevásárlási tételek az alkalmazás meglévő automatikus fordítási beállítását követik. Bizalmas adatot ne írj fordításra szánt mezőbe. A cím, a kapcsolattartó, a telefonszám, a kulcsok és a képek külön mezőit az app nem küldi fordításra.
- A lezárt látogatás összegzésénél készül a német munkalap. A munkahely Helyettesítés gombjával magyar vagy német lapot készíthetsz. Minden megnyitáskor külön kell engedélyezni a telefonszámot és a nálad lévő kulcsokat. Ellenőrizd az előnézetet, mert a szabad szövegben szereplő adatokat az app nem szűri ki, és hiányzó fordításnál az eredeti szöveget használja.

## 4. szakasz – Áttekintés és elszámolás

- A munkahelyen a Díjazás és időterv gombbal választhatsz órabért vagy alkalmankénti fix árat euróban. Percben megadhatod az egész munka és a helyiségek tervezett idejét. A munkahely átlaga a lezárt alkalmak szünetek nélküli idejét, a helyiségeké csak a mért alkalmakat használja.
- A lezárt munka összegzésében a Munka részletei mutatja a tervet és a tényleges időket. Beírható az egyedi összeg, a megtett kilométer és az útidő percben. A Kifizetve pipa az egész alkalomra szól. A mentett díj későbbi árváltozáskor megmarad. A korábbi, díj nélküli munkák az első beállított díjat kapják, ezt egyenként felülírhatod.
- Továbbiak → Havi elszámolás. Az összegek a munkakezdés hónapjához tartoznak. Az óradíjas összeget másodpercpontos nettó időből, alkalmanként egész centre kerekítjük. A várható bevétel az elvégzett, a folyamatban lévő és a mai vagy későbbi tervezett munkák összege a választott hónapban. Az óradíjas becslés alapja a megadott idő vagy a korábbi átlag. Az ár vagy idő hiányában kihagyott munkák darabszámát külön jelezzük. A bevételből a kiadásokat nem vonjuk le. A nyitott munkák listája minden hónapot átfog.
- Az Új kiadás gombbal adj meg megnevezést, dátumot és összeget. Mentés után nyisd meg a tételt, majd válaszd a Számlafotó gombot. A bizonylatok a többi fotóval közös keretet használják. Őrizd meg az eredetit. A pénzügyi mezők és a bizonylatok nem kerülnek a PDF-ekbe. A megosztásra szánt nevekbe és szabad szövegekbe ne írj bizalmas adatot.
- A Továbbiak → Keresés a jegyzetekben és a látogatásokban is keres, az ékezetek elhagyhatók. A Beállítások alatt kapcsolható a sötét mód, a nagy betűméret és külön-külön az egyes funkciók. A kapcsolók a felületet szabályozzák, a mentett tételek, díjak és ismétlődési szabályok megmaradnak.

## Adatmodell

A v1 napló egy verziószámmal védett JSON dokumentum. Az azonosítók a rendezéstől függetlenek. A látogatás saját másolatban őrzi a munkahely nevét, a helyiségeket, teendőket és időszakaszokat. A kézi jelenléti sor is látogatás. Az eltérő szerkesztések külön változatként maradnak meg. A visszatöltés új azonosítóval választja el az előző állapotot.

Az időpontok, sablonok, pakolólisták, kapcsolatok, kulcsok, mellékletek és mondatok a meglévő naplóban vannak. A bevásárlási tételek a settings gyűjteményben saját azonosítót és stock jelölést kapnak. A munkahelyi díjak és tervek a settings, az alkalmankénti elszámolások a payments, a kiadások az expenses gyűjteményben vannak. A frissítéshez nem kell új SQL-parancsot futtatni.

## Fejlesztés

Node 24, npm ci, npm run build, npm test. A böngészőteszt Chromiumot és pdftotextet használ. A CHROME környezeti változóval állítható be a böngésző programfájlja. A teszt ideiglenes szerverrel utánozza az Auth és a REST szolgáltatást. A jogosultsági teszt a setup.sql fájlt helyi PostgreSQL-en, helyettesített auth.uid() függvénnyel futtatja. Az éles hitelesítés, levélküldés és külső fordítás külön ellenőrzést igényel.

### Naptári jelmagyarázat és esti kör

A havi nézetben egy nap kiválasztása megmutatja az időpontokat és a helyszíneket. A jelmagyarázatban a munkahely nevére koppintva módosítható a szín és a heti rugalmas tervezés. A Büro, iroda, Praxis vagy rendelő néven felismert helyek alapból heti egy alkalommal szerepelnek a tervezőben. A javasolt időpont mentésig módosítható. A heti állapot hétfőtől vasárnapig a tényleges látogatásokat követi. A hétvégi figyelmeztetés a naptárban látható.

Az Esti kör 17 órától mutatja a még hátralévő időpontokat. A nyíllal átrendezhető a napi sorrend az időpontok megtartásával. A következő helyszínen külön indítható az időmérés.

### Időszakos feladatok

Egy helyiségben a Feladat hozzáadásánál választható az **1,5–2 havonta** gyakoriság. Az utolsó elvégzés dátuma megadható. Dátum nélkül az első alkalommal már megjelenik. A munkahely adatlapján látható a következő időszak, a feladatlistában pedig a 45. naptól szerepel a feladat. Két naptári hónap után az adatlap jelzi a késést. A számítás a megadott dátum és az adott feladatot kipipálva tartalmazó lezárt munkák közül a legutóbbi napot veszi alapul. A kihagyott feladat továbbra is esedékes marad.

Az **Időszakos tevékenységek** menü minden munkahelyen elérhető. A listából választható minta vagy saját feladat. A munka indításakor az időmérő alatt láthatók az esedékes, lejárt és a hét végéig esedékessé váló teendők. Az értesítés az appon belül jelenik meg. A hét hétfőtől vasárnapig tart.

Az előzetesen kijelölt helyszíneket az alkalmazás helyben, normalizált név alapján ismeri fel. Az ablakpucolást egyszer veszi fel, ha nem talál már létező ilyen feladatot. A beállítás szinkronizálódik. Törlés után a feladat kézzel újra felvehető.
