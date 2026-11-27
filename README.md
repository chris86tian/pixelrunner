# Noppen-Sprint 🏃

![Noppen-Sprint](docs/banner.png)

Ein eigener 3-Spuren-Runner für den Fire TV im Klötzchen-Look (three.js) – **ohne Werbung, ohne Abo, ohne Käufe**.

- ◀ ▶ Spur wechseln · ▲ Springen · ▼ Rutschen (in der Luft: schnell runter) · OK/Zurück = Pause
- Hindernisse: Mauer (springen), Schranke (rutschen), Klotz (ausweichen)
- Extras: 🧲 Magnet, ×2 Taler, 🎈 Ballon, 🛡️ Schild
- Taler sparen und im Shop Hüte, Gesichter, Shirts und Hautfarbe kaufen
- 2 Profile mit eigenem Rekord, 14 Abzeichen, Duell-Modus (abwechselnd mit einer Fernbedienung)

APK bauen (ohne Gradle, JDK 17 + Android SDK build-tools 34):

```bash
./build_apk.sh
FIRETV=192.168.x.y:5555 ./build_apk.sh --install
```

Zum Testen im Browser: `python3 -m http.server 8091 --directory game` → http://localhost:8091
Schrift: Fredoka (SIL Open Font License 1.1).
