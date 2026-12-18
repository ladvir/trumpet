# Trubka

Česká aplikace pro výuku hry na trubku. Vyzkoušejte 99 cvičení s hodnocením, přehrajte si vlastní noty z MuseScore Studia nebo MusicXML a procvičujte intonaci i rytmus s ladičkou a metronomem. Pod notami najdete prstoklady, červená čára ukazuje, kde právě hrajete.

## Instalace

- **Android 7.0 a novější (ARM64):** [Stáhnout poslední APK pro Android](https://github.com/ladvir/trumpet/releases/latest/download/Trumpet-arm64.apk). Jde o testovací sestavení mimo Google Play. Otevřete soubor v telefonu a povolte instalaci z daného zdroje jen na dobu instalace. Při aktualizaci nainstalujte stejně podepsanou verzi přes původní aplikaci, aby se zachovala místní data.
- **iPhone a web:** po nasazení otevřete v Safari `https://trumpeta.flotr.cz/app/` a zvolte **Sdílet → Přidat na plochu**. Poprvé aplikaci spusťte online, potom ji můžete používat i offline. Nejde o instalaci z App Storu.

Mikrofon je potřeba pro ladění a hodnocené pokusy, nikoli pro přehrávání. Hodnocení je orientační a funguje jen u vestavěných úloh. Noty se zobrazují v transpozici pro B trubku. Profily a knihovna zůstávají v dané instalaci nebo prohlížeči, mezi zařízeními se nesynchronizují.

## Použití

1. Karta **Ladička** začne poslouchat automaticky. Při prvním otevření povolte mikrofon a zahrajte jeden souvislý tón. Po zamítnutí lze přístup změnit v nastavení telefonu.
2. Aplikace ukazuje psaný tón pro **B trubku**, o dva půltóny výš než zní. Například 233,08 Hz (české B3) je psané C4. H znamená anglické B natural. Čísla oktáv odpovídají mezinárodnímu značení, C4 je prostřední c.
3. Ručička ukazuje rozdíl od cílové frekvence při ladění A4 = 440 Hz. Na pevné stupnici −45 až +45 Hz je zvýrazněná výseč −5 až +5 Hz. Záporné hodnoty znamenají odchylku pod cílem, kladné nad ním. Při hře je pod stupnicí jen název tónu s oktávou a osnova. Čtečka obrazovky může navíc přečíst odchylku v centech a frekvenci. Detekce YIN je určená pro jediný tón zhruba 110 až 1 400 Hz, ne pro akordy či doprovod.
4. Na kartě **Cvičení** otevřete **Knihovna → Otevřít soubor**. Pro první zkoušku zkopírujte do telefonu [ukázku pro B trubku](examples/Trubka.musicxml). Při 80 BPM zazní během šesti sekund psané C4, E4, G4, pomlka a C5. Před přehráváním lze procházet všechny takty. Při přehrávání se zvýrazní aktuální noty a tenká červená čára postupuje podle zvuku i přes pomlky a dlouhé tóny. Na konci řádku se vrátí vlevo na další osnovu. Po pozastavení můžete pokračovat, vrátit se na začátek nebo otevřít jiný soubor.
5. Pod notou je psaný název a jeden běžný prstoklad. **0** znamená otevřené ventily, **12** stisk prvního a druhého ventilu současně. „mimo“ označuje noty mimo tabulku F♯3 až C6. Alternativní prstoklady se neuvádějí.
6. **Klepnutím na notu** uslyšíte jen ji (0,25 až 2 sekundy podle její délky). Skladba se přitom pozastaví a uchová si svou pozici. Posuvníkem pod partiturou se přesunete dopředu i zpět. Při přehrávání zvuk pokračuje z nového místa, v pauze zůstane cílová nota podtržená. Taktové čáry vycházejí z hranic taktů v souboru, nikoli z počtu not na řádku. Delší takt může pokračovat na dalším řádku bez vložené taktové čáry.

**Citlivost** (výchozí 65 %) upravuje reakci na malé změny výšky, nikoli zesílení mikrofonu. Nižší hodnota zklidní ručičku, 100 % ukazuje nevyhlazené měření. Při skoku alespoň o polovinu půltónu se vyhlazení neuplatní. Volba se ukládá v zařízení.

**Displej** zůstává v popředí zapnutý i v přehrávači. Ruční zamknutí funguje normálně. V pozadí se obnoví systémový časový limit. Webový náhled vyžaduje podporu a povolení Screen Wake Lock v prohlížeči.

Mikrofon se používá jen v popředí při ladění a během hodnoceného pokusu včetně odpočtu. Po návratu na ladičku se poslech automaticky obnoví. „Poslouchám…“ znamená, že už přicházejí vzorky, ale zatím není rozpoznán tón. Pokud na telefonu pět sekund nepřijdou žádná data nebo jen samé nuly, ladění se zastaví s upozorněním. Na Androidu zkontrolujte kromě oprávnění aplikace také systémový přepínač přístupu k mikrofonu v rychlém nastavení. Při přepnutí karty a odchodu do pozadí se zvuk zastaví. Aplikace neukládá záznam ani neposílá zvuk nebo partituru na server. Systémový výběr může vytvořit lokální kopii v mezipaměti. Soubory od cloudového poskytovatele může nejprve stáhnout systém.

## Cvičení

Na kartě **Cvičení** zvolte **Profily** a zadejte jméno nebo přezdívku. Aktivní profil je první v seznamu, lze ho přepnout, přejmenovat nebo po potvrzení odstranit s celou historií. Bez účtů a synchronizace. Všichni na jednom zařízení mohou přepínat profily, nejde o zabezpečené účty. Jména, známky, rady a doporučení jsou v místním úložišti aplikace (na webu v daném prohlížeči). Smazáním dat o ně přijdete.

Klepnutím na název vyberte jednu z 99 úloh nebo vlastní skladbu. Šipky přecházejí mezi úlohami a zastaví případný poslech. Pod názvem je poslední platná známka daného hráče s datem, nikoli osobní rekord. Klepnutím na známku zobrazíte podrobnosti. Původních 39 položek si zachovává své pořadí a historii.

V **Profily → Odehraná cvičení a výsledky** uvidíte počet různých cvičení i všech hodnocených pokusů aktivního hráče. Cvičení jsou řazená podle posledního hraní. Rozbalte název a klepněte na konkrétní pokus pro podrobné hodnocení a doporučení.

**Přehrát vzor** funguje i bez profilu. Stejná osnova, časový posuvník a metronom slouží i pro vlastní skladby. Hodnocení je dostupné u vestavěných úloh.

Po klepnutí na **Začít pokus** se přehrávání zastaví. Jakmile je mikrofon připravený, máte pět sekund na přípravu bez ohledu na tempo. Při výzvě **Hrajte** sledujte červenou čáru a zvýrazněné noty. Vzor nezazní. Po poslední notě nebo pomlce se mikrofon uvolní a aplikace pokus automaticky vyhodnotí. Tlačítko **Zrušit pokus**, změna karty nebo odchod do pozadí ukončí odpočet i rozehraný pokus bez známky.

**Úlohy 1 až 39:** 32 původních cvičení a 7 jednohlasých úprav pro B trubku. Postup od základních studií přes stupnice a intervaly k frázování vychází z členění historické školy J. B. Arbana [Grande méthode complète de cornet à pistons](https://imslp.org/wiki/Grande_m%C3%A9thode_compl%C3%A8te_de_cornet_%C3%A0_pistons_(Arban%2C_Jean-Baptiste)), poprvé vydané roku 1864. Písničky: **Skákal pes** a **Ovčáci, čtveráci** (krátké úvodní motivy českých lidových písní), **Bratře Kubo**, **Třpyť se, hvězdičko**, **Mary měla jehňátko**, **Londýnský most** a Beethovenova **Óda na radost** (úvod tématu).

### Zdroje převzatých cvičení 40 až 99

Název každé úlohy uvádí autora a původní číslo. Číslování v obou řadách je souvislé, bez vynechávek.

| Úloha v aplikaci | Původní číslo | Autor, vydání a práva k přepisu |
| --- | --- | --- |
| 40 až 89 | 1 až 50 (číslo úlohy minus 39) | Jean-Baptiste Arban (1825–1889), *Method for the Cornet. First Studies*, Carl Fischer, 1893. Volné dílo, přepis Michael Firbank pro [Mutopia č. 1842](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1842), výslovně [Public Domain](https://www.mutopiaproject.org/ftp/ArbanJB/Arban_first/Arban_first.ly). [Edice Segno a licence](https://github.com/davidfig/segno-library/blob/c23ca884de07c12ccf2b165ed500615172c88712/versions/v-5qfpwc/version.json). |
| 90 až 99 | 1 až 10 (číslo úlohy minus 89) | Herbert L. Clarke (1867–1945), *Technical Studies for the Cornet*, First Study, L. B. Clarke, 1912. [Historické vydání](https://hdl.handle.net/1802/28663), volné dílo. [Přepis Segno](https://github.com/davidfig/segno-library/blob/c23ca884de07c12ccf2b165ed500615172c88712/sources/clarke-technical-studies/clarke-technical-studies.ly) pod [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), [údaje o edici](https://github.com/davidfig/segno-library/blob/c23ca884de07c12ccf2b165ed500615172c88712/versions/v-64r83n/version.json). |

Převod zachovává psané výšky, délky, pomlky, předtaktí a hranice taktů. U Clarka jsou první čtyři takty podle repetice zahrány dvakrát před závěrem. Výchozích 60 BPM je cvičné tempo aplikace. Dynamiku, frázování, fermaty ani původní sazbu přehrávač nereprodukuje, používá vlastní prstoklady a sjednocené názvy tónů.

Pro reprodukci stáhněte [Arbana](https://raw.githubusercontent.com/davidfig/segno-library/c23ca884de07c12ccf2b165ed500615172c88712/versions/v-5qfpwc/score.mxl) jako `v-5qfpwc.mxl` a [Clarka](https://raw.githubusercontent.com/davidfig/segno-library/c23ca884de07c12ccf2b165ed500615172c88712/versions/v-64r83n/score.mxl) jako `v-64r83n.mxl` do jedné složky. Po `npm ci` spusťte `node scripts/studies.mjs C:\cesta\ke\slozce`. Vygenerovaný `src/studies.ts` je už součástí projektu. Aplikace žádné noty ze sítě nestahuje.

### Hodnocení

Vyhodnocení pracuje pouze s dočasnými měřeními výšky a času, nikoli s nahrávkou. Psané noty pro B trubku se porovnávají se zvukem o dva půltóny níž. Hodnotí se podíl délky každé noty ve správném půltónu, odchylka v centech, kolísání, přesnost nástupů a ticho v pomlkách. Odpočet se do hodnocení nezapočítává. Dlouhé tóny kladou větší důraz na stabilitu, rytmická cvičení na časování. Výsledek je orientační (1 nejlepší, 5 nejslabší), nehodnotí barvu tónu ani techniku nátisku. Hrajte bez doprovodu. Při nedostatku tónů se známka neuloží. Historie obsahuje také doporučení, po návratu se obnoví poslední zvolená úloha nebo skladba.

## Metronom

Metronom zní jako krátké klepnutí na dřevěný špalík, s vyšším a silnějším úderem na první dobu. Posuvník **Hlasitost metronomu** mění jen údery, i za běhu. Při 0 % zůstává viditelné počítání dob. Nastavení je společné pro ladičku a přehrávač a uchovává se po restartu na daném zařízení (v náhledu v místním úložišti prohlížeče).

Přepínač v záhlaví zapíná a vypíná údery. Vlevo před ikonou metronomu se zvýrazňuje aktuální doba i při nulové hlasitosti. Klepnutím na ikonu otevřete nastavení. **Vyzkoušet zvuk** přehraje krátkou ukázku i při vypnutém metronomu. Běžné klikání se na dobu ukázky ztlumí, skladba pokračuje. Zavření dialogu ukázku ukončí.

Na ladičce lze metronom spustit samostatně nebo při poslechu mikrofonu. Tlačítka mění tempo po 1 nebo 10 BPM (30 až 300), takt lze nastavit na 2/4, 3/4, 4/4 nebo 6/8. BPM vždy počítá čtvrťové noty, v 6/8 tedy znějí dvě osminy na čtvrtku. Pokud reproduktor přehlušuje trubku, snižte hlasitost nebo použijte sluchátka.

V přehrávači se tempo a takt přebírají z partitury. Zapnuté údery zazní při přehrávání skladby. Pauza, posun i obnovení ovládají noty a metronom společně. Změnou BPM upravíte rychlost i při vypnutých úderech, beze změny výšky tónů. Změny tempa ve skladbě se zachovají poměrně (přibližně 25 až 300 % původní rychlosti). Ruční volba taktu změní jen rozložení kliků od začátku, ne notový zápis. **Podle skladby** obnoví původní rychlost i takty. Samostatný poslech vybrané noty je bez kliků.

## Knihovna a MuseScore.com

Po úspěšném importu se do místní knihovny uloží kopie souboru. Každý import vytvoří vlastní položku. V přehrávači zvolte ikonu knihovny: klepnutím na název otevřete skladbu, tužkou změníte její zobrazovaný název a košem ji po potvrzení odeberete. Původní soubor to nezmění. Při příštím otevření přehrávače se načte naposledy otevřená skladba od začátku. V telefonu je knihovna v SQLite v datech aplikace, v náhledu v IndexedDB daného prohlížeče a adresy. Nejsou propojené. Vymazáním dat nebo odinstalací přijdete o místní kopie.

Ve veřejné dokumentaci jsem neověřil dostupné API pro vyhledávání a stahování z katalogu MuseScore.com do jiné aplikace. [Najděte skladbu na webu](https://help.musescore.com/en/articles/8535929-how-to-find-scores), pokud to účet a práva dovolují, [stáhněte MSCZ nebo MusicXML](https://help.musescore.com/en/articles/8535931-download) a v knihovně zvolte **Otevřít soubor**. Aplikace nepoužívá neveřejná rozhraní. [API pro zásuvné moduly](https://musescore.github.io/MuseScore_PluginAPI_Docs/plugins/html/) je určené pro editor, nikoli pro webový katalog.

## Rozsah přehrávače

- MusicXML `score-partwise` v UTF-8 (`.musicxml`, `.xml`, archiv `.mxl`): výška, chromatické posuvky, transpozice včetně oktáv, délky podle `divisions`, pomlky, souzvuky, `backup` a `forward`. Pro `score-timewise` nejprve exportujte partwise.
- MuseScore Studio (`.mscx`, `.mscz`): hlavní partitura se strukturou `Score/Staff/Measure/voice`, znějící MIDI `pitch`, běžné délky, tečky, akordy, hlasy a pomlky. Archiv se čte přímo, MuseScore v telefonu není nutný. Pokud nativní zápis nesedí, exportujte MusicXML.
- Všechny party hrají společně jednoduchým syntetickým zvukem v původní výšce. Jde o cvičný přepis celé načtené hudby do houslového klíče pro B trubku, nikoli kopii původní sazby. Souběžné hlasy a tóny akordů jsou pod sebou (číslo partu a hlasu), sloupce označují současné nástupy. Extrémní polohy mají značku posunu oktávy. Enharmonické názvy jsou sjednocené. Kratší pomlky než šestnáctinová sdílejí její značku.
- Časování respektuje skokové změny tempa (`sound tempo`, číselné `metronome` s jednotkou a tečkami, MuseScore `Tempo/tempo` ve čtvrtích za sekundu). Takt a hranice pro kliky se berou z prvního partu, včetně předtaktí. Bez zadání platí 120 BPM a 4/4. Zápis se hraje lineárně bez rozvinutí repetic a skoků. Plynulé změny tempa, složená označení typu 3+2/8, dynamika, artikulace, bicí, ozdoby, spojování ligatur, složité posuny hlasů a nativní trioly MuseScore nejsou věrně interpretovány. Vázané tóny se mohou znovu rozeznít.
- Limit souboru i hlavního XML je 4 MiB, 20 000 not a pomlk a hodina hudby. Používejte vlastní důvěryhodné soubory; načtení rozsáhlé partitury může na telefonu chvíli trvat.

## Vývoj

Projekt používá React Native, Expo SDK 55 a TypeScript. Nativní verze používá `react-native-audio-api`, instalovatelná webová verze Web Audio. Nativní projekty vzniknou z `app.json` při sestavení, do Gitu patří zdroje včetně `package-lock.json`, ne `android`, `ios` ani `node_modules`.

Použijte Node.js 24 LTS s npm. V kořeni projektu:

```sh
npm ci
npm run check
npm test
npx expo-doctor
```

**Expo Go nestačí**, neobsahuje tento nativní zvukový modul.

- Android: Android Studio, **JDK 17** (plugin React Native vyžaduje přímo tuto verzi, samotné JDK 21 nestačí), Android SDK Platform 36, Build Tools 36, platform-tools a potřebné NDK a CMake podle Gradlu. Nastavte `ANDROID_HOME`, `JAVA_HOME`, přijměte licence SDK. Na telefonu povolte ladění USB, ověřte `adb devices`, spusťte `npm run android -- --device`. Na Windows používejte krátkou cestu k projektu kvůli CMake.
- iOS: na Macu nainstalujte aktuální Xcode, příkazové nástroje, CocoaPods a přihlaste Apple ID. Připojte iPhone v režimu vývojáře a spusťte `npm run ios -- --device`. V případě potřeby nastavte v Xcode pro cíl aplikace svůj Team a automatické podepisování.
- Pro další běh již instalované vývojové sestavy použijte `npm start`. Po změně nativních modulů nebo pluginů vytvořte nativní projekt znovu v čisté pracovní kopii. `npx expo export --platform all` ověří JS balíčky, nevytváří APK, AAB ani IPA. `npx expo start --web` je pouze doplňkový náhled s Web Audio na localhostu nebo HTTPS.

V náhledu zvolte v dialogu prohlížeče **Povolit**. Pokud prohlížeč vyžaduje klepnutí pro zvuk, použijte **Zkusit znovu**. Pokud se dialog nezobrazí, otevřete stejnou místní adresu přímo v Edge nebo Chromu na stejném počítači. Čekání lze zrušit tlačítkem **Zrušit čekání**; po 12 sekundách bez odpovědi skončí automaticky. Prohlížeč může svůj dialog ponechat otevřený, ale případný opožděný souhlas už ladění nespustí.

## Web na FORPSI: trumpeta.flotr.cz

Statický web nepotřebuje na hostingu Node.js ani databázi. `/` je úvod bez mikrofonu, `/app/` je vlastní aplikace. Nasazujte vždy **obsah** `site-build` do kořene samostatné subdomény, ne do podsložky hlavního webu. Expo používá absolutní cesty `/_expo/` a `/assets/` včetně veřejného souboru písma v `assets/node_modules/`.

1. V administraci FORPSI otevřete Webhosting, vyberte službu a web `flotr.cz`, v sekci [Subdomény](https://support.forpsi.com/kb/a4695/) připravte `trumpeta`. Ověřte DNS podle údajů hostingu. Aktivujte platný certifikát pokrývající **trumpeta.flotr.cz** a přesměrování HTTP na HTTPS. Bez HTTPS mimo localhost nefungují mikrofon a offline režim.
2. V sekci FTP zjistěte **jméno FTP serveru** z administrace (musí odpovídat certifikátu), jméno a heslo účtu s nejmenším nutným rozsahem. Ve WebFTP ověřte prázdný cílový adresář od přihlášení. Na [linuxovém multihostingu](https://support.forpsi.com/kb/a4692/) to bývá `subdoms/trumpeta` pro účet webu, `flotr.cz/subdoms/trumpeta` pro hlavní účet. Jiné tarify se mohou lišit. Existující stejnojmenné soubory se přepíší, jiné se nemažou. Zálohujte původní obsah mimo hosting. Pokud má výchozí `index.php` přednost, vyřešte ho před nasazením.
3. Vložte projekt včetně `.github/workflows/forpsi.yml` a `web/icons` do kořene GitHub repozitáře na výchozí větvi. V **Settings → Secrets and variables → Actions → Secrets** vytvořte tři repository secrets: `FORPSI_FTP_HOST` (jen název serveru, bez protokolu nebo portu), `FORPSI_FTP_USER`, `FORPSI_FTP_PASSWORD`. V **Variables** přidejte `FORPSI_FTP_DIR` s ověřenou relativní cestou bez úvodního a koncového lomítka. Heslo nepatří do souborů ani do příkazové řádky.
4. V **Actions → Trumpet na FORPSI → Run workflow** zvolte výchozí větev. Poprvé nechte nahrání nezaškrtnuté. Po úspěšné kontrole spusťte znovu se zaškrtnutým nahráním. Upload proběhne jen z výchozí větve. Používá explicitní FTPS na portu 21 s povinným TLS 1.2 nebo novějším, ověřením certifikátu a šifrovaným přenosem dat. Nepřepínejte na prosté FTP. Při [omezení přístupu podle IP](https://support.forpsi.com/kb/a4434/) nemusí být dynamická adresa GitHub Actions povolena. Použijte v takovém případě ruční nahrání ověřeným FTPS z povoleného počítače.
5. Ověřte `https://trumpeta.flotr.cz/` a odkaz do `/app/`. Server musí vrátit `app/sw.js` jako JavaScript a `app/manifest.webmanifest` jako JSON (ideálně `application/manifest+json`), bez přepisu na HTML. Nenastavujte dlouhou cache pro HTML, manifest nebo `sw.js`. Po dokončení první návštěvy zavřete všechny karty aplikace a znovu otevřete `/app/` bez sítě. Nová verze se aktivuje po stažení úplné sady souborů a zavření otevřených oken aplikace; při neúplné aktualizaci zůstává předchozí sada. Úvodní stránka není součástí offline režimu.

Lokálně po `npm ci` spusťte `npm run build:web`, `node scripts/forpsi.mjs` (kontrola bez sítě) a `node scripts/preview.mjs`. Otevřete `http://127.0.0.1:8175/`. Pro ruční nasazení rozbalte veřejný ZIP a přeneste soubory i podsložky v binárním režimu, nejdříve prostředky, potom `app/index.html`, `app/sw.js` a nakonec `index.html`. Nenahrávejte zdrojový ZIP ani APK.

Na iPhonu otevřete v Safari přímo `/app/`, zvolte **Sdílet → Přidat na plochu**, případně zapněte **Otevřít jako webovou aplikaci**. Z ikony spusťte aplikaci poprvé online. Není třeba Apple Developer účet. Prohlížeč může úložiště vymazat; instalovaná aplikace nemusí sdílet data s kartou Safari.

## Samostatné zkušební APK pro Android

Pro telefon s Androidem 7.0 nebo novějším a 64bitovým ARM lze sestavit lokální APK s vloženým kódem bez serveru Metro. Na Windows po `npm ci` s nastaveným JDK 17, SDK 36, NDK 27.1.12297006 a CMake:

```powershell
npx expo prebuild --platform android
Set-Location android
$env:NODE_ENV = 'production'
.\gradlew.bat :app:assembleRelease '-PreactNativeArchitectures=arm64-v8a'
```

Výsledek je `android\app\build\outputs\apk\release\app-release.apk`. Výchozí lokální projekt Expo pro tento postup používá testovací podpis. Neslouží k publikaci v obchodě. Přeneste APK do telefonu, otevřete ho v aplikaci Soubory a případné oprávnění k instalaci z tohoto zdroje povolte jen na dobu instalace. Alternativně použijte `adb install -r app-release.apk` ze složky s APK. Po prvním spuštění povolte mikrofon až při zahájení ladění. Pro Google Play použijte vlastní podpis podle následující kapitoly.

## Sestavení pro obchody

1. V `app.json` před prvním vydáním nahraďte ukázkové `cz.trumpet.ladicka` u `android.package` a `ios.bundleIdentifier` vlastními volnými identifikátory. Při aktualizacích zachovejte identifikátory a zvyšujte `version`, `android.versionCode` a `ios.buildNumber`. Čísla verzí řídí lokální konfigurace.
2. Pro cloudové sestavení [EAS Build](https://docs.expo.dev/build/introduction/) potřebujete účet Expo. Tyto příkazy nahrají zdrojový projekt službě Expo, nikoli do obchodu. Spusťte je až po vlastním rozhodnutí. EAS umí sestavit iOS i z Windows na vzdáleném Macu.

```sh
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile preview
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
```

3. **Google Play:** `preview` vytvoří instalační APK. `production` sestaví AAB. V průvodci EAS vytvořte nebo použijte vlastní upload keystore, bezpečně jej zálohujte mimo Git včetně hesel. Založte aplikaci ve svém ověřeném vývojářském účtu Play Console, nastavte Play App Signing a AAB nejprve nahrajte do interního testování.
4. **App Store:** potřebujete členství v Apple Developer Program, registrované App ID a aplikaci v App Store Connect. Pro interní ad hoc sestavení nejprve registrujte iPhone příkazem `npx eas-cli@latest device:create`. Pro produkční IPA nechte EAS vytvořit nebo vyberte odpovídající distribuční certifikát a provisioning profile. Sestavení pro obchod ověřte přes TestFlight, například po nahrání pomocí Transporteru na Macu. Produkční IPA se neinstaluje jako běžné APK.
5. Před vydáním ověřte aktuální požadavky obchodů na SDK, vyplňte popis, snímky z telefonů, věkové hodnocení, zásady soukromí, Data safety a App Privacy podle skutečného chování aplikace i knihoven. Přihlašovací údaje, podpisové klíče a certifikáty nikdy nedávejte do repozitáře. Projekt nic automaticky nepublikuje.

## Co ověřit na obou telefonech

Vyzkoušejte zamítnutí i povolení mikrofonu, skutečnou trubku proti referenční ladičce napříč rejstříky, ticho, změnu orientace, větší písmo, VoiceOver/TalkBack a přechod do pozadí. Zkontrolujte návrat z hovoru, reproduktor i sluchátka, přechod mezi poslechem a přehráváním a své soubory z MuseScore Studia proti originálu. Automatické testy používají syntetické tóny a malé vzorové partitury, neověřují ovladače mikrofonu ani podpis aplikace.
