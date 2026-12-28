const basic = {
  fürdőszoba: "Badezimmer",
  konyha: "Küche",
  wc: "WC",
  hálószoba: "Schlafzimmer",
  nappali: "Wohnzimmer",
  folyosó: "Flur",
  előszoba: "Vorzimmer",
  lépcsőház: "Treppenhaus",
  iroda: "Büro",
  erkély: "Balkon",
  gyerekszoba: "Kinderzimmer",
  ablakmosás: "Fenster putzen",
  portörlés: "Staub wischen",
  porszívózás: "Staubsaugen",
  felmosás: "Boden wischen",
  tükör: "Spiegel",
  mosdó: "Waschbecken",
  "szemetes ürítése": "Mülleimer leeren",
  ágyneműcsere: "Bettwäsche wechseln",
  takarítás: "Reinigung",
  vízkőoldás: "Entkalken",
  fertőtlenítés: "Desinfektion",
  seprés: "Kehren",
  mosogatás: "Geschirr spülen",
  szivacs: "Schwamm",
  tisztítószer: "Reinigungsmittel",
  ablaktisztítás: "Fenster reinigen",
};
// Each line groups Hungarian alternatives for a single Austrian German translation.
const entries = `
# Areas and rooms
első rész|elülső rész|elöl|első terület=Vorderer Bereich
hátsó rész|hátul|hátsó terület=Hinterer Bereich
középső rész=Mittlerer Bereich
bal oldal|bal oldali rész=Linke Seite
jobb oldal|jobb oldali rész=Rechte Seite
alsó rész=Unterer Bereich
felső rész=Oberer Bereich
külső rész|kültér=Außenbereich
belső rész|beltér=Innenbereich
női wc|női mosdó|női vécé|női toalett|női illemhely=Damen-WC
férfi wc|férfi mosdó|férfi vécé|férfi toalett|férfi illemhely=Herren-WC
akadálymentes wc|mozgássérült wc=Barrierefreies WC
személyzeti wc|dolgozói wc=Personal-WC
vendég wc|vendégmosdó|vendég vécé=Gäste-WC
gyerek wc=Kinder-WC
wc-k|mellékhelyiségek|mosdók=Toiletten
vécé|toalett|illemhely|mellékhelyiség=WC
mosdóhelyiség=Waschraum
pelenkázó=Wickelraum
női öltöző=Damenumkleide
férfi öltöző=Herrenumkleide
öltöző=Umkleideraum
ruhatár=Garderobe
zuhanyzó|tusoló=Dusche
zuhanyzók=Duschen
fürdő|fürdő szoba=Badezimmer
nagyszoba=Großes Zimmer
kisszoba|kis szoba=Kleines Zimmer
szoba=Zimmer
háló|háló szoba=Schlafzimmer
vendégszoba=Gästezimmer
gyermekszoba|gyerek szoba=Kinderzimmer
dolgozószoba=Arbeitszimmer
gardrób|gardróbszoba=Schrankraum
étkező=Esszimmer
kamra|éléskamra=Speis
mosókonyha|mosóhelyiség=Waschküche
háztartási helyiség=Hauswirtschaftsraum
tároló|tárolóhelyiség=Abstellraum
téli kert|télikert=Wintergarten
terasz=Terrasse
kert=Garten
kertkapu=Gartentor
udvar=Hof
belső udvar=Innenhof
garázs=Garage
mélygarázs=Tiefgarage
parkoló=Parkplatz
szeméttároló|kukatároló=Müllraum
pince=Keller
padlás=Dachboden
tetőtér=Dachgeschoß
alagsor=Untergeschoß
földszint=Erdgeschoß
emelet=Stockwerk
első emelet|1. emelet=1. Stock
második emelet|2. emelet=2. Stock
harmadik emelet|3. emelet=3. Stock
emeleti folyosó=Gang im Obergeschoß
lépcső|lépcsősor=Stiege
lépcsőforduló=Stiegenabsatz
bejárat=Eingang
főbejárat=Haupteingang
hátsó bejárat=Hintereingang
oldalsó bejárat=Seiteneingang
bejárati rész|bejárati terület=Eingangsbereich
kijárat=Ausgang
vészkijárat=Notausgang
előtér|előcsarnok=Vorraum
közlekedő|gang=Gang
lift|felvonó=Lift
liftajtó=Lifttür
közös helyiség=Gemeinschaftsraum
közös területek=Gemeinschaftsflächen
lakás=Wohnung
apartman=Appartement
vendégház=Gästehaus
szállodai szoba=Hotelzimmer
recepció=Rezeption
váró|váróterem=Wartezimmer
rendelő=Ordination
kezelő|kezelőhelyiség=Behandlungsraum
irodák=Büros
tárgyaló|tárgyalóterem=Besprechungsraum
oktatóterem=Schulungsraum
pihenő|pihenőhelyiség=Pausenraum
személyzeti helyiség=Personalraum
teakonyha|kis konyha=Teeküche
üzlet|bolt=Geschäft
eladótér=Verkaufsraum
próbafülke=Umkleidekabine
kirakat=Schaufenster
raktár|raktárhelyiség=Lagerraum
műhely=Werkstatt
takarítószertár|takarítóhelyiség=Putzkammer
étterem=Restaurant
vendégtér|vendég rész=Gastraum
étterem első része=Vorderer Gastraum
étterem hátsó része=Hinterer Gastraum
különterem=Extrazimmer
nagyterem=Großer Saal
kisterem=Kleiner Saal
kerthelyiség=Gastgarten
pult|bárpult|söntés=Schank
pult mögött=Hinter der Schank
pult előtt=Vor der Schank
bár=Bar
kávézó=Café
reggeliző|reggelizőhelyiség=Frühstücksraum
ipari konyha|nagykonyha=Großküche
mosogatóhelyiség|mosogató rész=Spülküche
hűtőkamra=Kühlraum
áruátvétel=Warenannahme
edzőterem=Fitnessraum
szauna=Sauna
medence=Schwimmbecken
# Surfaces, fixtures and equipment
padló|padozat=Boden
járólap|padlólap=Bodenfliese
csempe|csempék=Fliesen
fuga|fugák=Fugen
parketta=Parkett
laminált padló=Laminatboden
fapadló=Holzboden
kőpadló=Steinboden
szőnyeg=Teppich
szőnyegpadló=Teppichboden
lábtörlő=Fußmatte
szegélyléc|szegélylécek=Sesselleisten
fal=Wand
mennyezet|plafon=Decke
sarok|sarkok=Ecken
ajtó=Tür
bejárati ajtó=Eingangstür
üvegajtó=Glastür
ajtókeret|ajtótok=Türrahmen
kilincs|ajtókilincs=Türgriff
ablak=Fenster
ablakpárkány|párkány=Fensterbank
ablakkeret=Fensterrahmen
redőny=Rollladen
reluxa|zsalu=Jalousie
üvegfelület=Glasfläche
villanykapcsoló|kapcsoló=Lichtschalter
konnektor=Steckdose
lámpa=Lampe
radiátor|fűtőtest=Heizkörper
korlát|lépcsőkorlát=Geländer
kapaszkodó=Handlauf
kaputelefon=Gegensprechanlage
postaláda=Postkasten
asztal=Tisch
íróasztal=Schreibtisch
éjjeliszekrény=Nachtkästchen
asztallap=Tischplatte
asztalláb=Tischbein
szék=Sessel
fotel=Fauteuil
pad=Sitzbank
kanapé|szófa=Sofa
kárpit=Polsterung
polc=Regal
szekrény=Kasten
szekrényajtó=Kastentür
fiók=Lade
ágy=Bett
matrac=Matratze
ágynemű=Bettwäsche
lepedő=Leintuch
párna=Polster
párnahuzat=Polsterbezug
paplan=Bettdecke
paplanhuzat=Bettdeckenbezug
takaró=Wolldecke
függöny=Vorhang
törölköző=Handtuch
fürdőlepedő=Badetuch
fürdőszobaszőnyeg=Badematte
konyharuha=Geschirrtuch
terítő|asztalterítő=Tischtuch
mosdókagyló|kézmosó=Waschbecken
mosogató|mosogatótálca=Abwasch
csap|csaptelep=Wasserhahn
lefolyó=Abfluss
zuhanykabin=Duschkabine
zuhanyfej=Duschkopf
zuhanytálca=Duschtasse
zuhanyfal|zuhanyüveg=Duschwand
kád|fürdőkád=Badewanne
wc csésze|vécécsésze=WC-Schüssel
wc ülőke|vécéülőke=WC-Sitz
wc tető=WC-Deckel
öblítőgomb=Spültaste
piszoár|vizelde=Urinal
wc kefe=WC-Bürste
szappanadagoló=Seifenspender
papírtörlő adagoló=Papierhandtuchspender
kézszárító=Händetrockner
munkalap|konyhapult=Arbeitsplatte
hűtő|hűtőszekrény=Kühlschrank
fagyasztó|mélyhűtő=Gefrierschrank
sütő=Backrohr
tűzhely=Herd
főzőlap=Kochfeld
mikró|mikrohullámú sütő=Mikrowelle
páraelszívó|elszívó=Dunstabzug
kávéfőző|kávégép=Kaffeemaschine
vízforraló=Wasserkocher
mosogatógép=Geschirrspüler
mosógép=Waschmaschine
szárítógép=Wäschetrockner
szűrő=Filter
hamutartó=Aschenbecher
szemetes|kuka|szemetesvödör=Mistkübel
papírkosár=Papierkorb
# Supplies
wc papír|vécépapír|toalettpapír=Toilettenpapier
papírtörlő|kéztörlő papír=Papierhandtücher
konyhai papírtörlő=Küchenrolle
szalvéta=Serviette
folyékony szappan=Flüssigseife
szappan=Seife
kézfertőtlenítő=Händedesinfektionsmittel
fertőtlenítőszer=Desinfektionsmittel
felületfertőtlenítő=Flächendesinfektionsmittel
vízkőoldó=Kalklöser
zsíroldó|hideg zsíroldó=Fettlöser
ablaktisztító|üvegtisztító=Glasreiniger
általános tisztítószer=Allzweckreiniger
padlótisztító|felmosószer=Bodenreiniger
parkettatisztító=Parkettreiniger
szőnyegtisztító=Teppichreiniger
fürdőszobai tisztítószer=Badreiniger
wc tisztító=WC-Reiniger
súrolószer=Scheuermittel
mosogatószer=Geschirrspülmittel
mosogatógép tabletta=Geschirrspültabs
mosószer=Waschmittel
öblítő=Weichspüler
ecet=Essig
citromsav=Zitronensäure
légfrissítő=Lufterfrischer
gumikesztyű=Gummihandschuhe
kesztyű=Handschuhe
eldobható kesztyű=Einweghandschuhe
szemeteszsák|szemetes zsák|kukazsák=Müllsack
kis szemeteszsák=Kleiner Müllsack
nagy szemeteszsák=Großer Müllsack
rongy|törlőrongy=Putztuch
mikroszálas kendő=Mikrofasertuch
portörlő=Staubtuch
felmosórongy=Bodentuch
felmosó|mop=Wischmopp
felmosófej=Moppbezug
vödör|vödör felmosáshoz=Kübel
seprű=Besen
lapát|szemétlapát=Kehrschaufel
kefe=Bürste
súrolókefe=Scheuerbürste
ablaklehúzó=Fensterabzieher
porszívó=Staubsauger
porzsák=Staubsaugerbeutel
létra=Leiter
takarítókocsi=Reinigungswagen
kulcs=Schlüssel
riasztó=Alarmanlage
`;
const jobs = `
# Tasks and short notes
általános takarítás=Allgemeine Reinigung
napi takarítás=Tägliche Reinigung
heti takarítás=Wöchentliche Reinigung
havi takarítás=Monatliche Reinigung
nagytakarítás|alapos takarítás=Grundreinigung
tavaszi nagytakarítás=Frühjahrsputz
ablakpucolás|ablakok tisztítása|ablakot mosni=Fenster putzen
ablakok kívül és belül=Fenster innen und außen
ablakok belülről=Fenster innen
ablakok kívülről=Fenster außen
ablakok bezárása|ablakokat bezárni=Fenster schließen
ajtók bezárása|ajtó bezárása=Türen zusperren
kulcs visszaadása=Schlüssel zurückgeben
kulcsot vinni|kulcsot hozni=Schlüssel mitnehmen
villany lekapcsolása|lámpák lekapcsolása=Licht ausschalten
riasztó bekapcsolása|riasztó élesítése=Alarmanlage scharf stellen
riasztó kikapcsolása=Alarmanlage deaktivieren
szellőztetés|szellőztetni=Lüften
portalanítás|por törlés|port törölni=Staub wischen
pókhálózás|pókhálók eltávolítása|pókháló eltávolítása=Spinnweben entfernen
porszívózni|porszívózás mindenhol|felporszívózni=Staubsaugen
felmosni|felmosás mindenhol|padló felmosása=Boden wischen
felsöprés|felsöpörni|padló seprése=Boden kehren
szárazra törlés=Trocken wischen
nedves törlés=Feucht abwischen
foltok eltávolítása=Flecken entfernen
ujjlenyomatok eltávolítása=Fingerabdrücke entfernen
vízkő eltávolítása|vízkőtelenítés=Kalk entfernen
zsírtalanítás=Entfetten
szemétszedés=Müll einsammeln
szemét kivitele|kuka kivitele|szemetet kivinni=Müll hinausbringen
szemét szétválogatása|szelektív hulladékgyűjtés=Müll trennen
szemetesek ürítése|kukák ürítése|kuka ürítése=Mistkübel ausleeren
wc fertőtlenítése=WC desinfizieren
wc takarítás és fertőtlenítés=WC reinigen und desinfizieren
fürdőszoba takarítása=Badezimmer reinigen
konyha takarítása=Küche reinigen
étterem takarítása=Restaurant reinigen
iroda takarítása=Büro reinigen
folyosó felmosása=Gang wischen
konyha felmosása=Küchenboden wischen
szőnyegek porszívózása=Teppiche saugen
ablakok tisztítása kívülről=Fenster außen reinigen
zsákcsere|szemeteszsák cseréje|szemeteszsák csere=Müllsack wechseln
porzsák cseréje|porzsákcsere=Staubsaugerbeutel wechseln
hamutartók ürítése=Aschenbecher ausleeren
papírkosarak ürítése=Papierkörbe leeren
lábtörlők kirázása|lábtörlő kirázása=Fußmatten ausschütteln
szőnyegek kirázása=Teppiche ausschütteln
lépcső felmosása|lépcsőház felmosása=Stiegen wischen
lépcső seprése=Stiegen kehren
terasz felsöprése|terasz seprése=Terrasse kehren
székek felrakása=Stühle auf die Tische stellen
székek lerakása=Stühle von den Tischen nehmen
székek visszarakása=Sessel zurückstellen
asztalok alatt=Unter den Tischen
székek alatt=Unter den Sesseln
ágy alatt=Unter dem Bett
ágyak alatt=Unter den Betten
bútorok alatt=Unter den Möbeln
asztalok alatti porszívózás=Unter den Tischen staubsaugen
ágy alatti porszívózás=Unter dem Bett staubsaugen
asztalok alatti felmosás=Unter den Tischen wischen
mosogatógép bepakolása=Geschirrspüler einräumen
mosogatógép kipakolása|mosogatógép kiürítése=Geschirrspüler ausräumen
mosogatógép indítása|mosogatógép elindítása=Geschirrspüler einschalten
edények elpakolása=Geschirr wegräumen
mosás=Wäsche waschen
teregetés=Wäsche aufhängen
vasalás=Bügeln
ruhák hajtogatása=Wäsche zusammenlegen
szennyes összeszedése=Schmutzwäsche einsammeln
ágynemű csere|ágynemű cseréje|ágyneműt cserélni=Bettwäsche wechseln
ágyazás|ágyak bevetése|ágy bevetése=Betten machen
ágy áthúzása=Bett frisch beziehen
törölközőcsere|törölközők cseréje=Handtücher wechseln
lepedőcsere=Leintuch wechseln
terítőcsere=Tischtuch wechseln
tiszta törölközők kihelyezése=Frische Handtücher auflegen
wc takarítás|wc takarítása|wc pucolás|wc tisztítás=WC reinigen
wc lehúzása=WC spülen
mosdók takarítása=Toiletten reinigen
wc papír pótlása|wc papír feltöltése|wc papír utántöltése|wc papír csere=Toilettenpapier nachfüllen
szappan pótlása|szappan feltöltése|szappan utántöltése=Seife nachfüllen
szappanadagoló feltöltése=Seifenspender auffüllen
papírtörlő pótlása|papírtörlő feltöltése|papírtörlő utántöltése=Papierhandtücher nachfüllen
kézfertőtlenítő feltöltése=Händedesinfektionsmittel nachfüllen
lefolyó ellenőrzése=Abfluss kontrollieren
lefolyó eldugult|eldugult a lefolyó=Der Abfluss ist verstopft
csöpög a csap|csöpög a vízcsap=Der Wasserhahn tropft
folyik a wc=Die WC-Spülung läuft nach
nem működik a porszívó=Der Staubsauger funktioniert nicht
nincs meleg víz=Kein Warmwasser
nedves padló|vigyázat csúszik=Vorsicht, Rutschgefahr
csak vízzel=Nur mit Wasser
csak kevés vízzel|kevés vízzel=Nur mit wenig Wasser
a parkettára csak kevés víz|parketta kevés vízzel=Parkett nur nebelfeucht wischen
ne használj vegyszert|vegyszer nélkül=Keine chemischen Reinigungsmittel verwenden
ne használj ecetet=Keinen Essig verwenden
ne mosd fel|nem kell felmosni=Nicht wischen
csak porszívózás|csak porszívózni=Nur staubsaugen
csak felmosás|csak felmosni=Nur wischen
nem kell takarítani=Keine Reinigung nötig
nem szabad bemenni=Zutritt verboten
ne nyúlj hozzá=Nicht anfassen
virágok locsolása|viráglocsolás=Blumen gießen
ma elmarad=Entfällt heute
legközelebb|következő alkalommal=Beim nächsten Mal
minden alkalommal=Bei jedem Besuch
minden nap|naponta=Täglich
hetente egyszer|hetente=Einmal pro Woche
kéthetente=Alle zwei Wochen
havonta egyszer|havonta=Einmal im Monat
kész|elvégezve=Erledigt
kimaradt|elmaradt=Ausgelassen
még nincs kész=Noch nicht fertig
minden kész=Alles erledigt
végeztem, mindent bezártam=Ich bin fertig und habe alles zugesperrt
`;
function normalize(s) {
  return s
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase("hu")
    .replace(/[‐‑–—-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\bw\s*\.?\s*c\.?/g, "wc")
    .replace(/\bwc *(papír|ülőke|csésze|tető|kefe|tisztító)/g, "wc $1");
}
const words = new Map();
function add(hu, de) {
  const key = normalize(hu);
  if (words.has(key) && words.get(key) !== de) throw Error("Duplicate: " + key);
  words.set(key, de);
}
for (const [hu, de] of Object.entries(basic)) add(hu, de);
for (const line of (entries + jobs).split("\n")) {
  if (!line || line.startsWith("#")) continue;
  const [aliases, de] = line.split("=");
  for (const hu of aliases.split("|")) add(hu, de);
}
// Hungarian singular and plural task descriptions with their German objects.
const surfaces = `
asztal|asztalok=Tische
szék|székek=Sessel
polc|polcok=Regale
ablakpárkány|ablakpárkányok=Fensterbänke
ablakkeret|ablakkeretek=Fensterrahmen
ajtó|ajtók=Türen
ajtókeret|ajtókeretek=Türrahmen
kilincs|kilincsek=Türgriffe
kapcsoló|kapcsolók=Lichtschalter
villanykapcsoló|villanykapcsolók=Lichtschalter
tükör|tükrök=Spiegel
radiátor|radiátorok=Heizkörper
korlát|korlátok=Geländer
konyhapult=Arbeitsplatte
munkalap|munkalapok=Arbeitsplatten
pult=Schank
hűtő=Kühlschrank
mikró=Mikrowelle
tűzhely=Herd
főzőlap=Kochfeld
mosogató=Abwasch
mosdókagyló|mosdó=Waschbecken
csaptelep|csaptelepek=Armaturen
wc ülőke=WC-Sitz
wc tető=WC-Deckel
csempe|csempék=Fliesen
zuhanykabin=Duschkabine
kád=Badewanne
üvegajtó|üvegajtók=Glastüren
íróasztal|íróasztalok=Schreibtische
bútor|bútorok=Möbel
szekrény|szekrények=Kästen
szegélyléc|szegélylécek=Sesselleisten
asztalláb|asztallábak=Tischbeine
`;
for (const line of surfaces.trim().split("\n")) {
  const [aliases, de] = line.split("=");
  for (const hu of aliases.split("|")) {
    const target = words.get(normalize(hu)) || de;
    for (const [suffix, verb] of Object.entries({
      tisztítása: "reinigen",
      törlése: "abwischen",
      áttörlése: "abwischen",
      letörlése: "abwischen",
      fertőtlenítése: "desinfizieren",
    }))
      add(hu + " " + suffix, target + " " + verb);
  }
}
for (const hu of [
  "wc",
  "zuhanyfej",
  "zuhanykabin",
  "csaptelep",
  "vízforraló",
  "kávéfőző",
  "mosdókagyló",
  "zuhanyfal",
  "csap",
  "mosogató",
])
  add(hu + " vízkőtelenítése", words.get(hu) + " entkalken");
for (const hu of [
  "szőnyeg",
  "szőnyegpadló",
  "lábtörlő",
  "kanapé",
  "matrac",
  "lépcső",
  "folyosó",
  "előszoba",
  "nappali",
  "hálószoba",
  "iroda",
  "szoba",
  "padló",
  "ágy",
])
  add(hu + " porszívózása", words.get(hu) + " saugen");
const supplies = `
wc papír|vécépapír=Toilettenpapier
szappan=Seife
papírtörlő=Papierhandtücher
szemeteszsák|kukazsák=Müllsäcke
tisztítószer=Reinigungsmittel
szivacs=Schwämme
gumikesztyű=Gummihandschuhe
kesztyű=Handschuhe
ablaktisztító=Glasreiniger
felmosószer=Bodenreiniger
mosogatószer=Geschirrspülmittel
vízkőoldó=Kalklöser
fertőtlenítőszer=Desinfektionsmittel
porzsák=Staubsaugerbeutel
`;
for (const line of supplies.trim().split("\n")) {
  const [aliases, de] = line.split("=");
  for (const hu of aliases.split("|")) {
    const article = /^[aáeéiíoóöőuúüű]/.test(hu) ? "az " : "a ";
    add("elfogyott " + article + hu, de + " aufgebraucht");
    add("fogyóban van " + article + hu, de + " fast aufgebraucht");
    add(hu + " kell", de + " benötigt");
    add(hu + " beszerzése", de + " besorgen");
  }
}
const packing = `
wc papírt=Toilettenpapier
szappant=Seife
papírtörlőt=Papierhandtücher
szemeteszsákot=Müllsäcke
tisztítószert=Reinigungsmittel
szivacsot=Schwämme
gumikesztyűt=Gummihandschuhe
kesztyűt=Handschuhe
ablaktisztítót=Glasreiniger
felmosószert=Bodenreiniger
mosogatószert=Geschirrspülmittel
vízkőoldót=Kalklöser
fertőtlenítőszert=Desinfektionsmittel
porzsákot=Staubsaugerbeutel
porszívót=Staubsauger
felmosót=Wischmopp
rongyot=Putztuch
tiszta rongyot=Sauberes Putztuch
létrát=Leiter
vödröt=Kübel
`;
for (const line of packing.trim().split("\n")) {
  const [hu, de] = line.split("=");
  for (const verb of ["vinni", "hozni", "hozni kell", "vinni kell"])
    add(hu + " " + verb, de + " mitnehmen");
}
export const dict = Object.freeze(Object.fromEntries(words));
function single(input) {
  const direct = words.get(input);
  if (direct) return direct;
  const numbered = input.match(/^(.+?)\s+(\d+)\.?$/);
  if (numbered && words.has(numbered[1]))
    return words.get(numbered[1]) + " " + numbered[2];
  const [, phrase, end] = input.match(/^(.*?)([.!?]*)$/);
  return words.has(phrase) ? words.get(phrase) + end : "";
}
export function lookup(hu) {
  if (typeof hu !== "string" || !hu.trim()) return "";
  const direct = single(normalize(hu));
  if (direct) return direct;
  // Only translate complete lists. Unknown free text stays available for manual translation.
  const pieces = hu.trim().split(/(\s*[,;\n]\s*|\s+és\s+)/iu);
  if (pieces.length === 1) return "";
  for (let i = 0; i < pieces.length; i += 2) {
    pieces[i] = single(normalize(pieces[i]));
    if (!pieces[i]) return "";
    if (i && pieces[i - 1].trim().toLowerCase() === "és")
      pieces[i - 1] = " und ";
  }
  return pieces.join("");
}
