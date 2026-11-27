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

## Spiel

- **Zonen:** Bonbon-Wiese ↔ Mine (alle 450 m), mit Tageslicht, Tunnelstützen, Laternen und Lava
- **Steuerung:** ◀ ▶ Spur · ▲ Springen · ▼ Rutschen (in der Luft: schnell runter) · OK/Zurück = Pause
- **Hindernisse:** Steinmauer, Lavaloch, Rollstein (springen) · Holzbalken, Fledermaus (rutschen) · Turm, Lore, Brummklotz (ausweichen – der Brummklotz hüpft zwischen den Spuren!)
- **2 Leben pro Lauf:** ein Treffer kostet ein ❤️, danach kurz unverwundbar weiter; selten gibt es ein ❤️ zum Einsammeln
- **Extras:** 🧲 Magnet, ×2 Gold, 🎈 Ballon, 🛡️ Schild
- **Musik & Klang:** eigene Chiptune-Stücke für Wiese, Mine und Menü (mit Schlagzeug, Bass und Echo), Soundeffekte mit steigender Tonhöhe bei Gold-Ketten – alles live mit Web Audio erzeugt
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
