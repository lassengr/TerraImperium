# Terra Imperium 3.3

Ein deutschsprachiges Echtzeit-Strategiespiel für Windows x64. Wähle dein Startland, entwickle dein Reich und bewege Armeen und Flotten über einen drehbaren Globus mit 197 Gebieten. Die Kampagne läuft offline.

## Spielen

Lade das [Windows-Paket](downloads/Terra-Imperium-3.3-Windows-x64.zip) herunter, entpacke es vollständig und starte **Terra Imperium.exe**. Du brauchst die Microsoft Edge WebView2 Runtime. Mit **N** öffnest du die gemeinsame Flottenansicht, mit **B** gibst du Bewegungsbefehle auf dem Globus. Ziehe einen Verband auf sein Ziel oder klicke erst seine Markierung und dann das Ziel an. Die Leertaste pausiert die Simulation. Unter **Weltlage** stehen Angebote und Berichte. Die [Spielanleitung](Liesmich.md) enthält Steuerung, Regeln und Quellen.

![Weltkarte und Strategiezentrale](docs/weltkarte.png)

## Kampfverbände

Drücke **K** oder öffne **Flotten → Kampfverbände**. Die Liste schlägt alle verfügbaren Einheiten vor. Wähle Armeen, Seeverbände und Staffeln, gib der Gruppe einen Namen und bestimme den Oberbefehl. **Verband aufstellen** speichert deine Auswahl. Über **Neu** kannst du weitere Gruppen für unabhängige Einsätze anlegen.

![Ein gemeinsamer Auftrag mit Ankunftszeiten und Rückzugsgrenze](docs/kampfverband.png)

Wähle ein Gebiet über **Karte** oder die Länderliste. Der Zeitplan zeigt, wann Heer, Marine und Luftwaffe eintreffen. General Adler koordiniert ihre Ankunft. Admiralin Falk schickt die Marine voraus. Unter General Wolf rücken alle sofort aus.

- Sichere eigene Gebiete für sieben oder dreißig Tage oder bis zum Widerruf. Die Frist beginnt nach der geplanten Ankunft.
- Ein Angriff benötigt eine Armee und einen bestehenden Krieg. Für den Rückzug kannst du eine Moralgrenze von 20 oder 40 Prozent festlegen.
- Schicke während des Einsatzes einen Nachschubkonvoi. Ein Fahrzeug aus dem Industrielager versorgt die Armeen zehn Tage lang.
- Die Einsatzkarte rechts auf dem Globus öffnet den laufenden Auftrag. Unter **Einsätze** findest du die letzten 24 Abschlüsse.

![Laufendes Gefecht und direkter Zugriff auf den Kampfverband](docs/einsatz.png)

## Alle Verbände unter Flotten

**N** öffnet die gemeinsame Liste von Heer, Marine und Luftwaffe. Wähle eine Armee, um ihre Haltung zu ändern, schicke eine Flotte zum Handelsgeleit oder starte eine Staffel. Unter **Sammelbefehle** kannst du allen Armeen dieselbe Haltung zuweisen, den Auftrag aller verfügbaren Flotten wechseln oder alle Staffeln zurückrufen.

![Armeen, Schiffe und Staffeln unter Flotten](docs/flotten.png)

Die **Marine** hat eine eigene Werft zum Schiffbau und zur Überholung. Unter **Umgruppieren** wechselst du einzelne Schiffe zwischen Flotten. **V** öffnet die Luftwaffe. Wähle eine Staffel und einen Auftrag. Mit **Auf Karte wählen** prüfst du die Reichweite auf dem Globus. Erst **Starten** erteilt den Flugauftrag.

![Luftwaffe mit Heimatstaffel und Transportstaffel](docs/luftwaffe.png)

## Fenster, Forschung und Finanzen

- Ein Klick in die Seitenleiste oder Kopfzeile wechselt das offene Fenster. Mit **Alt+←** und **Alt+→** blätterst du zurück und vor. **Strg+K** findet unter anderem Länder, Produkte und Technologien.
- Unter **Forschung** kannst du eine Technologie als Ziel setzen. Der Forschungsplan startet fehlende Vorstufen, sobald genügend Punkte und ein Projektplatz frei sind.
- Die **Staatskasse** zeigt Monatsabschlüsse, Förderprogramme und die Kosten einer Staatsanleihe.

## Industrie und Handel

Drücke **I**, um die Industriezentrale zu öffnen. Der Produktionsplan **Konsum** belegt die vier Startlinien mit Stahl, Kunststoff und Konsumgütern. Versorge damit deine Bevölkerung oder verkaufe den Überschuss. Handelspartner vergeben monatliche Lieferaufträge. Die Bilanz zeigt die Erlöse und Zukäufe der letzten zwölf Monate.

![Fertigung und Produktionspläne](docs/industrie.png)

Auf der Industriekarte siehst du die Entwicklung deiner Nachbarn. Spezialisierte Standorte erhöhen das Fertigungstempo. Ein Chemiepark bringt beispielsweise in einem Gebiet mit Erdöl doppelt so viel Tempo wie an einem Standort ohne Ölvorkommen.

## Schlachtplan auf dem Globus

1. **G** öffnet die Planansicht. Wähle die beteiligten Armeen links aus.
2. **Q** aktiviert die Frontlinie. Ziehe sie bei gedrückter linker Maustaste über eigenes oder verbündetes Gelände.
3. **E** aktiviert den Angriffspfeil. Ziehe ihn von der Front zum Ziel. Ohne Pfeil besetzen die Armeen ihre Abschnitte und halten die Stellung.
4. **Eingabe** startet den Plan. Bei Bedarf setzt die **Leertaste** die Simulationszeit fort. Die Armeen marschieren und kämpfen selbstständig. Ein neutraler Staat stoppt den Angriff, bis du selbst Krieg erklärst oder ein Bündnis schließt.

Die rechte Maustaste dreht den Globus während der Planung. Mit **Strg+Z** nimmst du den letzten Strich zurück. Ein Klick auf **Anhalten** unterbricht einen Plan und zieht seine Armeen aus dem Gefecht zurück.

![Angriffspfeil und laufendes Gefecht](docs/schlachtplan.png)

## Nachschub und Staatsziele

- **Z** öffnet neun Staatsziele für Aufbau, Zusammenarbeit und Sicherheit.
- **B** öffnet das Oberkommando. Teile und vereine Armeen, wähle ihre Haltung und verfolge Verluste in den Gefechtsberichten.
- **L** zeigt die Nachschubverbindungen. Schütze entfernte Armeen mit Stützpunkten, Geleitflotten und Luftbrücken.

![Oberkommando und Frontverlauf im Spiel](docs/oberkommando.png)

## In Codex Cloud weiterentwickeln

Das Repository enthält alle vorbereiteten Karten, Ortsdaten und Grafiken. Mit Node.js 20 oder neuer kannst du die Simulation und den Bau der eingebetteten Spieloberfläche ohne zusätzliche Pakete prüfen.

```sh
node build.cjs
node industry-test.cjs
node air-test.cjs
node force-test.cjs
node navy-test.cjs
node treasury-test.cjs
node front-test.cjs
node plans-simulation.cjs
node simulation.cjs
```

- `src/taskforces.js` koordiniert die Teilstreitkräfte und rechnet Aufträge ab. `src/forceview.js` und `src/forceview.css` enthalten die Einsatzplanung und die Anzeigen auf der Weltkarte.
- `src/admiralty.js` enthält die gemeinsame Befehlsansicht und die Marine. `src/navy.js` prüft Schiffsübergaben und Überholungen. `src/air.js` simuliert Staffeln, `src/airview.js` zeigt sie auf dem Globus und in der Luftwaffe.
- `src/workspace.js` steuert den Fensterwechsel, die Suche und die Forschungsansicht. `src/treasury.js` verwaltet Haushalt, Programme und Anleihen.
- `src/industry.js` berechnet Fertigung, Strom, Standorte und Warenhandel. `src/workshop.js` und `src/industry.css` gestalten die Industriezentrale.
- `src/navigation.js` berechnet Routen und Frontgeometrie auf dem Raster aus `data/routes.js`. Mit `node terrain.cjs` lässt es sich bei geänderten Grenzen neu erstellen.
- `src/plans.js` koordiniert Armeen und Marschziele, `src/planner.js` verbindet die Zeichnungen mit dem Globus. `src/interface.js` und `src/interface.css` gestalten die Strategiezentrale.
- `src/operations.js` verwaltet Verbände, Gefechte und Rückzug. `src/tactical.js` zeichnet die Fronten und verarbeitet Befehle auf dem Globus.
- `src/logistics.js` berechnet die Versorgung, `src/programs.js` verwaltet Staatsziele und `src/command.js` enthält die Befehlsansicht.
- `src/time.js` steuert die Echtzeitsimulation. `src/world.js` enthält die KI für andere Reiche. Die Dateien in `src` werden von `build.cjs` in definierter Reihenfolge eingebunden.
- `node force-ui-test.cjs`, `node workspace-test.cjs`, `node industry-ui-test.cjs`, `node test.cjs`, `node campaign-test.cjs`, `node command-test.cjs`, `node planner-test.cjs` und `node orders-test.cjs` sind optionale Oberflächentests mit Playwright und Edge unter Windows.

## Windows-App bauen

Führe unter Windows x64 mit Node.js und dem .NET-Framework-Compiler im Projektordner `./desktop/build.ps1` aus. Das Skript bezieht das WebView2-SDK bei Bedarf von NuGet und legt die App in `Windows` ab. Der Windows-Host bindet die Spieldaten als Ressource ein. Mit `--selftest` prüft die EXE Start, Zeitsteuerung und Speichern in einem isolierten Profil.

Lokale Spielstände, Testprofile und installierte Laufzeiten gehören nicht ins Repository. Die Windows-App speichert in `%LOCALAPPDATA%\TerraImperium`. Die Lizenz für die Flaggen liegt unter [data/package/LICENSE](data/package/LICENSE).

