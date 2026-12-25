# Umzug Mini → M2 Max (25.12.2026)
- Rennspiele laufen auf dem M2 Max: `https://m2-max-beta1.tail39c1c2.ts.net:10000/` (Raketenrennen :10001, Portal :10002, Mastermind :10003), Benutzer `autorennen`, /Users/autorennen.
- Spielstände im Browser: `werkzeuge/umzug/spiele_umzug.py` – `sender` am Mini (LaunchAgent, 8481–8484) nimmt localStorage mit und leitet weiter, `empfaenger` am M2 Max (8480, Pfad /mitnahme). Je Gerät und Browser einmal: `https://mac-mini-von-sebastian.tail39c1c2.ts.net:10000/mitnehmen`.
- Einspielen: Werkbank-Vorlage `cowork/spiel_update_vorlage.txt` (kopiert nach /Users/Shared/spiel-neu, dann `sudo -n -u autorennen /usr/local/sbin/spiel-update`).
- Zurück zum Mini: `sudo bash ~/umzug/mini_spiele_aus.sh zurueck` und am Mini `tailscale serve --bg --https=10000 http://127.0.0.1:8444` (10001→8446, 10002→8447, 10003→8471).
- Stand 25.12.2026, 10:45: fertig. Alte Dienste am Mini aus, Raketenrennen v8 und Denkschule 1.6.1 auf dem M2 Max, deren Update-Programme umgestellt. Weiterleitung am Mini bleibt an.
