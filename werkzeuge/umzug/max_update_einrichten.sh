#!/bin/bash
# Auf dem M2 Max, einmal mit sudo. Erlaubt das Einspielen der Rennspiele ohne Passwort – nur als Spiele-Benutzer "autorennen", nie als Administrator.
# Zurueck: sudo rm /etc/sudoers.d/spiel-update /usr/local/sbin/spiel-update
set -e; PATH=/usr/bin:/bin:/usr/sbin:/sbin; umask 022
[ "$(id -u)" = 0 ] || { echo "Bitte mit sudo starten"; exit 1; }
WER="$SUDO_USER"; [[ "$WER" =~ ^[a-z][a-z0-9_-]+$ ]] && [ "$WER" != root ] || { echo "Benutzer unklar"; exit 1; }
id autorennen >/dev/null 2>&1 && [ -f /Users/autorennen/spiel/server/server.js ] || { echo "Die Spiele sind hier nicht eingerichtet"; exit 1; }
mkdir -p /usr/local/sbin; P=/usr/local/sbin/spiel-update; T=$(mktemp); S=$(mktemp)
cat > "$T" <<'P'
#!/bin/bash
# Rennspiele aus /Users/Shared/spiel-neu einspielen, alten Stand sichern, Server neu starten. Laeuft als Benutzer autorennen.
set -e; PATH=/usr/bin:/bin:/usr/sbin:/sbin; cd /
Q=/Users/Shared/spiel-neu; Z=/Users/autorennen/spiel; V=/Users/autorennen/spiel_vorher
[ "$(id -un)" = autorennen ] || { echo "nur als autorennen"; exit 1; }
{ [ -d "$Q" ] && [ ! -L "$Q" ] && [ "$(stat -f %Su "$Q")" = "WER_IST_ES" ] && [ -f "$Q/server/server.js" ] && [ -f "$Q/Autorennen.html" ]; } || { echo "Kein vollstaendiger neuer Stand in $Q"; exit 1; }
rm -rf "$V.neu"; cp -Rp "$Z" "$V.neu"; rm -rf "$V"; mv "$V.neu" "$V"
rsync -rlt --exclude server/bin "$Q/" "$Z/"; touch "$Z/motorrad.an"
pkill -u autorennen -f 'server/server.js --port 8444' || true
for i in $(seq 1 30); do sleep 1; [ "$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://127.0.0.1:8444/Autorennen.html)" = 200 ] && { echo FERTIG; exit 0; }; done
echo "Server kommt nicht hoch, alter Stand kommt zurueck"; rsync -rlt --delete "$V/" "$Z/"; pkill -u autorennen -f 'server/server.js --port 8444' || true; exit 1
P
sed -i '' "s/WER_IST_ES/$WER/" "$T"; bash -n "$T"
echo "$WER ALL=(autorennen) NOPASSWD: $P \"\"" > "$S"; visudo -cf "$S" >/dev/null || { echo "Regel fehlerhaft, nichts geaendert"; exit 1; }
install -o root -g wheel -m 755 "$T" "$P"; install -o root -g wheel -m 440 "$S" /etc/sudoers.d/spiel-update
visudo -c >/dev/null 2>&1 || { rm -f /etc/sudoers.d/spiel-update; echo "Regel vertraegt sich nicht, wieder entfernt"; exit 1; }
rm -f "$T" "$S"; echo "UPDATE-WEG FERTIG"
