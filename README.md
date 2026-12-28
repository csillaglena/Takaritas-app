# Ragyogó

Magyar és német nyelvű takarítási napló. A GitHub Pages webhely forrása a `docs` könyvtár. A webhely nyilvános, a munkanapló saját Supabase-projektben marad.

## Üzemeltetési feltételek

- Külön, kizárólag ehhez az apphoz létrehozott ingyenes Supabase-projekt szükséges. A nyílt regisztrációt az Authentication beállításaiban ki kell kapcsolni. Egyetlen, a vezérlőpulton létrehozott és megerősített fiók szükséges. A jelszó-visszaállításhoz a webhely pontos URL-jét a Site URL és az engedélyezett átirányítások között kell megadni. A beépített levélküldés korlátozott, a projekt tulajdonosának e-mail-címével érdemes beállítani.
- A `setup.sql` ehhez az egyetlen fiókhoz köti a naplót. A szabályok külön tiltják más fiók hozzáférését. A regisztráció tiltása önálló szerverbeállítás.
- Az első csatlakozáskor az „Adatbázis beállítása” a projekt URL-jét és nyilvános `sb_publishable_` kulcsát kéri az adott böngészőben. Titkos kulcs, adatbázisjelszó vagy személyes adat nem kerülhet a tárolóba. A telepített alkalmazásnak külön böngészőtárhelye lehet.
- A saját eszközt képernyőzárral védd. A tartós bejelentkezés és az offline adatok a böngészőben maradnak. Kijelentkezés előtt szinkronizálj. Az exportált JSON személyes adatokat tartalmazhat, titkosítás nélkül. Ne töltsd fel a GitHubra.
- A helyi szótár működéséhez nem kell hálózat. A választható MyMemory fordítás külső szolgáltatás, az elküldött szöveget tárolhatja. Bizalmas szövegekhez hagyd kikapcsolva és használd a kézi fordítást. A szolgáltató korlátai vagy hálózati hiba esetén a fordítás várakozik.
- A szinkronizálás nyitott appban működik. Két offline eszköz párhuzamos indítását nem lehet kizárni. A közös naplóban egy aktív munka van. Eltérés esetén a másik változat külön megmarad. A havi összesítés másodpercpontos, a sorok egész perceket mutatnak.

## Adatmodell

A v1 napló egy verziószámmal védett JSON dokumentum. Az azonosítók a rendezéstől függetlenek. A látogatás saját másolatban őrzi a munkahely nevét, a helyiségeket, teendőket és időszakaszokat. A kézi jelenléti sor is látogatás. Az eltérő szerkesztések külön változatként maradnak meg. A visszatöltés új azonosítóval választja el az előző állapotot.

A későbbi bővítések számára külön hely van az időpontoknak, sablonoknak, készleteknek, kapcsolatoknak, kulcsoknak, mellékleteknek, mondatoknak, kifizetéseknek, kiadásoknak és beállításoknak. A tervezett fotók külön védett tárhelyre kerülnek, a napló azonosítókat tárol majd. A PDF kizárólag a jelenléti oszlopokat használja.

## Fejlesztés

Node 24, npm ci, npm run build, npm test. A böngészőteszt Chromiumot és pdftotextet használ. A CHROME környezeti változóval állítható be a böngésző programfájlja. A teszt ideiglenes szerverrel utánozza az Auth és a REST szolgáltatást. A jogosultsági teszt a setup.sql fájlt helyi PostgreSQL-en, helyettesített auth.uid() függvénnyel futtatja. Az éles hitelesítés, levélküldés és külső fordítás külön ellenőrzést igényel.
