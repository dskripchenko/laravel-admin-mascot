---
title: Datenschutz und Sicherheit
audience: developer
status: stable
locale: de
translated_from: en/privacy.md
translated_at: 2026-12-31
---

# Datenschutz und Sicherheit

Das Maskottchen beobachtet Ereignisse, keine Daten.

## Was es empfängt

Nur den Typ eines Ereignisses und einige Attribute, die nicht geheim sind: „eine Anfrage hat begonnen“, „die
Bestätigung einer destruktiven Aktion wurde geöffnet“, „ein geheimes Feld hat den Fokus bekommen“. Es erhält nie den
Text, der in ein Feld getippt wurde, eine Suchanfrage, den Inhalt eines Datensatzes oder den Text eines Toasts. Die
Ereignisse sind in der Frontend-Erweiterungs-API von `laravel-admin` typisiert, und keines hat ein solches Feld. Die
Ereignisse der Signale anderer Pakete tragen eine Zahl und eine Stufe (eine neue Benachrichtigung) oder einen Schlüssel
und einen Status (ein Indikator der oberen Leiste), nie einen Titel, einen Text, eine Beschriftung oder eine Adresse. Die
Tests des Pakets füttern das Maskottchen nur mit diesen Ereignissen.

## Das Brummen liest keine Daten

Das Brummen der Figur (1.1) nutzt nur drei Dinge, alle innerhalb der Seite: wie lange eine Anfrage läuft, wie lange die
Person weg war und wie oft sie auf das Maskottchen klickt. Es liest keinen Wert, sendet nichts und speichert nichts.
Die Zeilen sind feste Phrasen des Pakets, kein Text der Person steckt darin. Siehe
[Konzepte](concepts.md#charakter).

## Geschlossene Augen sind Dekoration

Das Maskottchen schließt die Augen bei einem Passwortfeld als Dekoration, nicht als Schutz. Es verbirgt nichts vor einer
Person, die auf den Bildschirm schaut, oder vor Software, die ihn aufzeichnet. Behandeln Sie den Bildschirm mit derselben
Sorgfalt wie vorher.

## Was den Browser verlässt

Nichts außer den Anfragen an die eigene API des Pakets: `mascot_prefs` (die persönlichen Einstellungen) und, wenn eine
Person „Hinweis zu dieser Seite“ wählt, `mascot_help` (die Karte eines Hinweises, mit dem Schlüssel der Seite und, seit 1.5, die Frage, die eine Person sendet) und, seit 1.7, `mascot_notes` (die Notizen, die eine Person schreibt, und die
Zeiten ihrer Erinnerungen). Es gibt keine
Telemetrie, keine Anfrage an Dritte und keine Auswertung dessen, was Personen tun.

## Was gespeichert wird

- **Persönliche Einstellungen** in der Tabelle `admin_mascot_preferences`, für jede Person und jedes Panel: an oder aus,
  Ruhemodus, Pause, die Zeit von „Nicht stören“, die Ecke, die Größe, das Charakterprofil (die Spalte `personality`), die
  abgeschalteten Reaktionen und die einmaligen Hinweise, die bereits gezeigt wurden. Nichts darüber, was die Person
  getan hat.
- **Globale Einstellungen** in `admin_settings`, in der Gruppe `mascot`.
- **Persönliche Notizen (1.7)** in der Tabelle `admin_mascot_notes`, für jede Person und jedes Panel: der Text der Notiz,
  mit dem Schlüssel der Anwendung verschlüsselt, die Zeit der Erinnerung und ob sie übergeben wurde. Siehe
  [Persönliche Notizen](#persönliche-notizen-17).
- **Der Speicher des Browsers** (zwei Schlüssel, siehe [Konfiguration](configuration.md#was-der-browser-speichert)): die
  Zeit der letzten Begrüßung, damit das Maskottchen nicht innerhalb von acht Stunden erneut begrüßt, und die
  Entscheidungen, die der Server nicht speichern konnte. Nichts darüber, was die Person getan hat.

Nach einer Abmeldung verwirft das Skript die Einstellungen und die Menüeinträge der Person, die gegangen ist, damit sie
nicht zur nächsten gelangen.

## Strikte Content Security Policy

Das Maskottchen braucht kein `unsafe-eval`, kein `wasm-unsafe-eval` und keine Inline-Skripte. Der Loader ist das einzige
Skript, das die Shell ausgibt, und er lädt die Runtime vom selben Origin mit einem dynamischen `import()`, was
`script-src 'self'` erlaubt. Siehe [Konfiguration](configuration.md#content-security-policy).

## Autorisierung auf dem Server

Die Einstellungsseite und die persönliche API prüfen die Berechtigungen auf dem Server. Persönliche Einstellungen
gehören ihrer Besitzerin oder ihrem Besitzer. Die Anfragen an die API sind mit dem Schlüssel `throttle` ratenbegrenzt.

## Projekteinträge im Menü

Die Einträge, die Ihr Projekt dem Menü hinzufügt, reisen im Quelltext der Seite, enthalten also eine Beschriftung, eine
Adresse und eine ID, nichts Geheimes. Wer nicht angemeldet ist, erhält sie nicht. Wenn eine Person einen Eintrag wählt,
der ein Ereignis ist, sendet das Maskottchen nur die ID des Eintrags an die Seite und sonst nichts. Siehe
[Projekteinträge im Menü](project-menu.md).

## Audit

Eine Änderung der Einstellungen des Panels wird in das Audit-Log des Panels geschrieben, mit der Angabe, wer sie
vorgenommen hat, und den Werten davor und danach (das Ereignis `mascot.settings.updated`).

## Figuren-Packs

Ein Pack ist eine Zeichnung und ein Stylesheet, und es kann keinen Code ausführen. Das Pack wählt der Administrator aus.
Über das Panel lässt sich kein Pack hochladen.

- **Das Manifest hat kein Feld für Code.** `php artisan mascot:validate` und der Server führen dieselben Prüfungen aus:
  das Manifest und die Limits, das SVG gegen eine Liste erlaubter Tags und Attribute (kein `script`, `foreignObject`,
  `image`, keine Ereignis-Handler und keine externen Adressen) und das CSS gegen eine Liste erlaubter Eigenschaften
  (kein `@import`, kein `url()` auf eine andere Adresse, kein `!important`). Ein Pack, das eine Regel verletzt, wird
  nicht geladen, stattdessen wird der eingebaute „Ball“ gezeigt. Eine Zeichnung wird nie hinter Ihrem Rücken verändert.
- **Der Browser prüft das Pack noch einmal,** bevor er es zeichnet.
- **Die Stile eines Packs wirken nur innerhalb des Shadow Root** des Maskottchens, und Phrasen werden als Text
  angezeigt, nie als HTML.
- **Ein Pack kommt von Ihrem eigenen Server,** von einer Adresse mit einem Hash der Dateien, ohne Sitzung und ohne
  Cookies. Es richtet keine Anfrage an Dritte.
- **Ein Pack sieht die Seite nicht.** Es wird innerhalb eines Shadow Root gezeichnet und erhält nur den Namen des
  Zustands, sonst nichts.
- **Andere Renderer (1.6).** Ein Pack eines anderen Renderers, etwa für Lottie, besteht weiterhin nur aus Daten. Der
  Code, der es zeichnet, kommt mit einem Adapter-Paket, das, wer das Projekt entwickelt, über Composer installiert wie
  jedes Paket. Die Adresse seines Moduls kommt von der Seite und nicht aus dem Pack, und der Browser nimmt sie nur als
  Pfad Ihrer eigenen Website an. Das Modul wird aus derselben Quelle ausgeliefert wie die Runtime und muss unter einer
  strengen Content-Security-Policy laufen: ohne `eval`, ohne WASM. Der Adapter prüft die Dateien seiner Packs auf dem
  Server und lehnt ab, was Code ausführen oder nach außen greifen kann, und das Modul prüft sie im Browser noch einmal.
  Lädt das Modul nicht, erscheint der eingebaute Ball.

## Hilfe

- **Der Schlüssel der Seite.** „Hinweis zu dieser Seite“ sendet den Schlüssel der Seite, etwa `r/clients`, an die eigene
  API des Pakets, und nur, wenn die Person den Eintrag wählt. Der Schlüssel stammt aus der Adresse ohne die ID eines
  Datensatzes und ohne den Query-String. Die Seite trägt die Liste der Schlüssel, für die es eine Karte gibt, nie einen
  Text.
- **Zugriff.** Die Karte wird bei jeder Anfrage auf dem Server gebaut, und die Regel des Hinweises (das Recht, die
  Closure, der Bereich und die Einschränkungen einer Wiki-Seite) wird dann geprüft. Eine Karte, die fehlt, und eine Karte,
  die die Person nicht sehen darf, bekommen dieselbe Antwort, 404.
- **Nur Text.** Der Text einer Karte wird als Text gesetzt, nie als HTML. Ihr Link ist ein Pfad der Site oder eine
  `http(s)`-Adresse, und das Element, auf das sie zeigt, wird durch sein `data-testid` benannt und durch nichts sonst.
- **Suche.** Sie öffnet die Befehlspalette des Panels. Das Maskottchen sieht die Anfrage nicht und erhält die Ergebnisse
  nicht.
- **Support.** Ein Link oder eine E-Mail-Adresse, die Sie festlegen. Über einen Server des Pakets geht nichts. Ein Fenster
  zeigt die Seite, die Sprache und die Version des Panels, bevor sie in die Adresse eingesetzt werden, und nur die Wahl
  „Anhängen und weiter“ setzt sie ein. Siehe [Hilfe](help.md).

## Fragen an ein Sprachmodell (1.5)

Es ist aus, bis Sie es einschalten (`help.ask`), und nur Personen mit `admin.mascot.ask` können es nutzen. Die
Einrichtung steht in [Hilfe](help.md#frage-stellen).

- **Was gesendet wird.** Nur bei einer ausdrücklichen Frage: die Anweisung des Pakets, die Frage, die die Person getippt
  hat, Auszüge der Dokumentation, die die Quellen des Maskottchens für diese Person geliefert haben, der Schlüssel der
  Seite und die Sprache. Nie die Daten von Datensätzen, die Werte von Feldern, der Query-String oder Name, Mail, ID oder
  Rechte der Person. Die Frage und die Auszüge sind als nicht vertrauenswürdige Daten gekennzeichnet, und das Modell hat
  keine Werkzeuge.
- **Wohin es geht.** An das Modell, zu dem `laravel-llm` das Szenario `mascot.help` leitet. Die Cloud ist durch
  `laravel-llm` geschlossen, bis dessen Administrator einen Cloud-Anbieter aktiviert. Ist einer aktiviert, gehen die
  Fragen und die Auszüge in diese Cloud.
- **Was gespeichert wird.** Das Maskottchen speichert nichts. Die Frage lebt im Feld der Karte, bis sie gesendet ist, und
  die Antwort wird angezeigt und verworfen. Beides gelangt weder auf den Event-Bus noch in `localStorage`, ein Attribut
  der Seite oder eine Tabelle des Pakets. `laravel-llm` speichert die Inhalte seiner Aufrufe 30 Tage lang (keine mit
  `LLM_LOG_BODIES=false`), die Frage und die Antwort stehen also in seinem Log.
- **Zugriff.** Jede Quelle prüft bei jeder Frage, was die Person lesen darf, und die Auszüge werden nicht
  zwischengespeichert. Ein ausgeschaltetes `help.ask`, eine Person ohne `admin.mascot.ask` und ein fehlendes
  `laravel-llm` bekommen alle dasselbe 404.
- **Die Antwort.** Nur Text, auf 2000 Zeichen gekürzt. Die Links stammen aus den Quellen, nicht vom Modell. Ein Modell
  kann sich trotzdem irren, deshalb bittet die Karte, die Antwort anhand der Quelle zu prüfen.
- **Fehler.** Eine Antwort, „Antworten ist gerade nicht möglich.“, gleich aus welchem Grund. Die Ursache wird ohne die
  Frage ins Log der Anwendung gemeldet.

## Bemerkungen zur Geschwindigkeit (1.5)

Die Linse liest Zahlen, die der Server schon im Header `Server-Timing` gesendet hat: die Zeit der Anfrage, die Zeit der
Datenbank, die Zahl der Abfragen und die Zeit ausgehender Aufrufe. Der Kern gibt sie in `request:end` als vier Zahlen
weiter (`total`, `db`, `dbCount` und `http`), nie eine Adresse, den Namen einer Metrik oder den Text einer Abfrage, und
das Maskottchen sagt nur diese Zahlen. Es sendet nichts und speichert nichts. Siehe
[Konzepte](concepts.md#bemerkungen-zur-geschwindigkeit-die-linse).

## Saisonale Looks und Bemerkungen an Feiertagen (1.6)

Das Maskottchen liest das Datum von der Uhr des Browsers, nur um einen Look und eine Bemerkung zu wählen, und sendet es
nirgendwohin. Es liest nichts, was eine Person eintippt, und nichts vom Inhalt der Seite: Die festlichen Bemerkungen
hängen nur vom Datum und von Klicks auf das Maskottchen selbst ab. Es speichert nichts Neues, es gibt also keine
Zähler, keine Erfolge und keine Aufzeichnung dessen, was eine Person gesehen hat. Die Reaktion `seasons` schaltet beides
ab. Siehe [Konzepte](concepts.md#saisonale-looks-und-bemerkungen-an-feiertagen).

## Persönliche Notizen (1.7)

Die Notizen sind nach der Frage an ein Sprachmodell der zweite Ort, an dem eine Person Text in die Karte des
Maskottchens selbst tippt. Die Reaktionen des Maskottchens lesen weiterhin nichts aus dem Panel: Was eine Person in eine
Notiz schreibt, wird in die Karte des Maskottchens getippt und nirgendwo sonst. Siehe
[Persönliche Notizen](notes.md).

- **Wer sie sieht.** Nur die Autorin oder der Autor, und nur in dem Panel, in dem die Notiz geschrieben wurde. Es gibt
  keinen Bildschirm für Administratoren, keinen Export und kein Recht, die Notizen anderer zu lesen. Die Notiz einer
  anderen Person und eine nicht vorhandene Notiz bekommen dieselbe Antwort, 404.
- **Wo der Text liegt.** Im Feld der Karte, im Rumpf der Anfragen an `mascot_notes` und ihrer Antworten und in der
  Tabelle `admin_mascot_notes`, verschlüsselt mit dem Schlüssel der Anwendung (`APP_KEY`). Er steht nicht in den
  Ereignissen des Maskottchens, in `localStorage`, `sessionStorage`, einem Cookie, einem Attribut der Seite, der
  Konfiguration der Seite (sie enthält nur die Adresse der API und ob eine Erinnerung wartet), dem Protokoll oder dem
  Audit der Anwendung, einer Anfrage an ein Sprachmodell oder der Suche des Panels.
- **Was nicht verschlüsselt ist.** Der Besitzer, die Zeit einer Erinnerung und ob sie übergeben wurde, weil der Server
  Erinnerungen nach der Zeit auswählt. Der Titel einer Notiz erreicht den Browser mit ihrer Erinnerung, und verpasste
  Erinnerungen werden nur als Zahl genannt.
- **Der Schlüssel.** Ein geänderter `APP_KEY` ohne `APP_PREVIOUS_KEYS` macht die Notizen unlesbar, und sie gehen
  verloren.
- **Ihre Protokolle.** Das Paket schreibt keinen Text. Ein Proxy, ein APM oder ein Log-Versender Ihres Projekts kann die
  Rümpfe von Anfragen aufzeichnen: Schließen Sie `mascot_notes` davon aus.
- **Passwörter.** Die Karte bittet darum, keine Passwörter zu speichern. Die Verschlüsselung schützt einen Dump der
  Datenbank, nicht eine Person mit Zugriff auf die Anwendung.
- **Erinnerungen.** Ein Timer im Browser, solange das Panel geöffnet ist, keine periodische Aufgabe, keine Mail, kein
  Push und keine Anfrage an Dritte.
- **Die Demo** liest nur: Schreiben antwortet 403.

## Eine Schwachstelle melden

Bitte melden Sie Schwachstellen vertraulich, siehe [SECURITY.md](../../SECURITY.md).

## Siehe auch

- [Konzepte](concepts.md)
- [Konfiguration](configuration.md)
- [Warum Ereignisse keine Werte tragen, auf Russisch](../adr/ADR-004-events-without-values.md)
