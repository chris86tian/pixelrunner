# PixelRunner ⛏️

![PixelRunner](docs/banner.png)

Ein eigener 3-Spuren-Runner im Pixel-Block-Look für den Fire TV (three.js) – **ohne Werbung, ohne Abo, ohne Käufe**.
Alle Texturen (16×16 Pixel), Figuren und Gegner sind eigene Entwürfe und werden im Code erzeugt.

## Installieren

APK herunterladen: **[PixelRunner-FireTV.apk](https://github.com/chris86tian/pixelrunner/releases/latest/download/PixelRunner-FireTV.apk)** und per *Downloader*-App oder `adb install` auf den Fire TV / Android TV spielen.

## Screenshots

| Titel | Bonbon-Wiese | Mine |
|---|---|---|
| ![Titel](docs/title.jpg) | ![Wiese](docs/wiese.jpg) | ![Mine](docs/mine.jpg) |

| Neverland | Drachenschlucht |
|---|---|
| ![Neverland](docs/neverland.jpg) | ![Schlucht](docs/schlucht.jpg) |

## Spiel

- **Die große Reise:** 🌳 Bonbon-Wiese → ⛏️ Mine → 🌙 Neverland (Nebelwald) → 🐉 Drachenschlucht – und wieder von vorn. Jede Zone ist 450 m lang, an jeder Grenze läuft man durch ein leuchtendes Portal-Tor. Himmel, Licht, Bahn und Kulissen gehen fließend ineinander über
  - In der Drachenschlucht fliegt ein eigener Drache (türkis, goldener Bauch, orange Flügel, rosa Stirn-Edelstein) voraus und spuckt Feuerkugeln in die Spuren – drüberspringen!
  - Reise-Leiste im HUD zeigt, wo man gerade ist. Jede geschaffte Runde bringt +50 Gold pro Runde und etwas mehr Tempo
- **Musik je Zone:** jede der vier Zonen hat ihren eigenen Song – als 🎵 Chiptune oder 🔊 Phonk (alles eigene Stücke)
- **Steuerung:** ◀ ▶ Spur · ▲ Springen · ▼ Rutschen (in der Luft: schnell runter) · OK/Zurück = Pause
- **Hindernisse:** Steinmauer, Lavaloch, Rollstein (springen) · Holzbalken, Fledermaus (rutschen) · Turm, Lore, Brummklotz (ausweichen – der Brummklotz hüpft zwischen den Spuren!)
- **3 Leben pro Lauf:** ein Treffer kostet ein ❤️, danach kurz unverwundbar weiter; selten gibt es ein ❤️ zum Einsammeln
- **Extras:** 🧲 Magnet, ×2 Gold, 🎈 Ballon (mit Gold-Spur in der Luft, die man sicher einsammelt), 🛡️ Schild
- **Musik & Klang:** wählbar zwischen 🎵 Chiptune und 🔊 Phonk (eigene Stücke: Kuhglocken-Riff, angezerrter 808-Bass mit Gleiten, Claps und Hi-Hat-Wirbel; dunklere Variante in der Drachenschlucht). Soundeffekte inkl. Drachenbrüllen – alles live mit Web Audio erzeugt
- **Shop:** Gold sammeln, Hüte (u. a. Grubenhelm, Krone), Gesichter, Shirts, Hautfarbe kaufen
- 2 Profile mit Rekorden, 18 Abzeichen, Duell-Modus (abwechselnd mit einer Fernbedienung)

APK bauen (ohne Gradle, JDK 17 + Android SDK build-tools 34):

```bash
./build_apk.sh
FIRETV=192.168.x.y:5555 ./build_apk.sh --install
```

Läuft auf dem Fire TV Stick mit stabil 60 fps. Messmodus: `adb shell am start -n de.noppensprint.tv/.MainActivity --ez bench true`, dann `adb logcat -s PixelRunner` (PERF-Zeilen alle 5 s).

Die App behält die interne Kennung `de.noppensprint.tv` (Vorgänger „Noppen-Sprint“), damit Spielstände erhalten bleiben.
Schriften: Pixelify Sans und Fredoka (beide SIL Open Font License 1.1).
