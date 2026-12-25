#!/bin/bash
# Auf dem Mini, mit sudo. Haelt die alten Spiele-Server an und loescht nichts. Zurueck: sudo bash ~/umzug/mini_spiele_aus.sh zurueck
PATH=/usr/bin:/bin:/usr/sbin:/sbin; [ "$(id -u)" = 0 ] || { echo "Bitte mit sudo starten"; exit 1; }
W="$(dscl . -read "/Users/$SUDO_USER" NFSHomeDirectory | awk '{print $2}')/umzug"; D="autorennen.schalter autorennen raketenrennen spieleportal mastermind"
if [ "${1:-}" = zurueck ]; then for l in $D; do launchctl enable system/de.newweight.$l; launchctl bootstrap system /Library/LaunchDaemons/de.newweight.$l.plist; done; echo "ALTE SPIELE LAUFEN WIEDER"; exit 0; fi
for l in $D; do launchctl bootout system/de.newweight.$l 2>/dev/null; launchctl disable system/de.newweight.$l; done
# Was nach dem Einpacken noch gespeichert wurde, gesondert ablegen (wird vom Chat verglichen)
if [ -f "$W/spiele.tgz" ]; then cd /Users/autorennen && find spiel spieleportal raketenrennen -type f -newer "$W/spiele.tgz" ! -name '*.log' ! -name '*.pyc' ! -name '.DS_Store' > "$W/nachzuegler.txt"
  N=$(wc -l < "$W/nachzuegler.txt" | tr -d ' '); echo "Nach dem Umzug noch geaendert: $N Dateien"; head -20 "$W/nachzuegler.txt"
  [ "$N" -gt 0 ] && (umask 077; tar -czf "$W/nachzuegler.tgz" -T "$W/nachzuegler.txt"); chown "$SUDO_USER" "$W"/nachzuegler.*; fi
for p in 8444 8446 8447 8471; do nc -z 127.0.0.1 $p 2>/dev/null && echo "Port $p laeuft noch"; done; echo "ALTE SPIELE SIND AUS"
