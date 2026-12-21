# Terra Imperium 2.2

Ein deutschsprachiges Echtzeit-Strategiespiel für Windows x64. Wähle dein Startland, entwickle dein Reich und bewege Armeen und Flotten über einen drehbaren Globus mit 197 Gebieten. Die Kampagne läuft offline.

## Spielen

Lade das [Windows-Paket](downloads/Terra-Imperium-2.2-Windows-x64.zip) herunter, entpacke es vollständig und starte **Terra Imperium.exe**. Du brauchst die Microsoft Edge WebView2 Runtime. Mit **B** öffnest du die Verbände. Ziehe einen Verband auf sein Ziel oder klicke erst seine Markierung und dann das Ziel an. Die Leertaste pausiert die Simulation. Unter **Weltlage** stehen Angebote und Berichte. Die [Spielanleitung](Liesmich.md) enthält Steuerung, Regeln und Quellen.

## Nachschub und Staatsziele

- **Z** öffnet neun Staatsziele für Aufbau, Zusammenarbeit und Sicherheit.
- **B** öffnet das Oberkommando. Teile und vereine Armeen, wähle ihre Haltung und verfolge Verluste in den Gefechtsberichten.
- **L** zeigt die Nachschubverbindungen. Schütze entfernte Armeen mit Stützpunkten, Geleitflotten und Luftbrücken.

![Oberkommando und Frontverlauf im Spiel](docs/oberkommando.png)

## In Codex Cloud weiterentwickeln

Das Repository enthält alle vorbereiteten Karten, Ortsdaten und Grafiken. Mit Node.js 20 oder neuer kannst du die Simulation und den Bau der eingebetteten Spieloberfläche ohne zusätzliche Pakete prüfen.

```sh
node build.cjs
node front-test.cjs
node simulation.cjs
```

- `src/navigation.js` berechnet Routen und Frontgeometrie auf dem Raster aus `data/routes.js`. Mit `node terrain.cjs` lässt es sich bei geänderten Grenzen neu erstellen.
- `src/operations.js` verwaltet Verbände, Gefechte und Rückzug. `src/tactical.js` zeichnet die Fronten und verarbeitet Befehle auf dem Globus.
- `src/logistics.js` berechnet die Versorgung, `src/programs.js` verwaltet Staatsziele und `src/command.js` enthält die Befehlsansicht.
- `src/time.js` steuert die Echtzeitsimulation. `src/world.js` enthält die KI für andere Reiche. Die Dateien in `src` werden von `build.cjs` in definierter Reihenfolge eingebunden.
- `node test.cjs`, `node campaign-test.cjs`, `node command-test.cjs` und `node orders-test.cjs` sind optionale Oberflächentests mit Playwright und Edge unter Windows.

## Windows-App bauen

Führe unter Windows x64 mit Node.js und dem .NET-Framework-Compiler im Projektordner `./desktop/build.ps1` aus. Das Skript bezieht das WebView2-SDK bei Bedarf von NuGet und legt die App in `Windows` ab. Der Windows-Host bindet die Spieldaten als Ressource ein. Mit `--selftest` prüft die EXE Start, Zeitsteuerung und Speichern in einem isolierten Profil.

Lokale Spielstände, Testprofile und installierte Laufzeiten gehören nicht ins Repository. Die Windows-App speichert in `%LOCALAPPDATA%\TerraImperium`. Die Lizenz für die Flaggen liegt unter [data/package/LICENSE](data/package/LICENSE).

