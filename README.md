# PixelRunner ⛏️

![PixelRunner](docs/banner.png)

Ein eigener 3-Spuren-Runner im Pixel-Block-Look für den Fire TV (three.js) – **ohne Werbung, ohne Abo, ohne Käufe**.
Alle Texturen (16×16 Pixel), Figuren und Gegner sind eigene Entwürfe und werden im Code erzeugt.

- **Zonen:** Bonbon-Wiese ↔ Mine (alle 450 m), mit Tageslicht, Tunnelstützen, Laternen und Lava
- **Steuerung:** ◀ ▶ Spur · ▲ Springen · ▼ Rutschen (in der Luft: schnell runter) · OK/Zurück = Pause
- **Hindernisse:** Steinmauer, Lavaloch, Rollstein (springen) · Holzbalken, Fledermaus (rutschen) · Turm, Lore, Brummklotz (ausweichen – der Brummklotz hüpft zwischen den Spuren!)
- **Extras:** 🧲 Magnet, ×2 Gold, 🎈 Ballon, 🛡️ Schild
- **Shop:** Gold sammeln, Hüte (u. a. Grubenhelm, Krone), Gesichter, Shirts, Hautfarbe kaufen
- 2 Profile mit Rekorden, 18 Abzeichen, Duell-Modus (abwechselnd mit einer Fernbedienung)

APK bauen (ohne Gradle, JDK 17 + Android SDK build-tools 34):

```bash
./build_apk.sh
FIRETV=192.168.x.y:5555 ./build_apk.sh --install
```

Die App behält die interne Kennung `de.noppensprint.tv` (Vorgänger „Noppen-Sprint“), damit Spielstände erhalten bleiben.
Schriften: Pixelify Sans und Fredoka (beide SIL Open Font License 1.1).
