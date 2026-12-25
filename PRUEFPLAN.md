# Prüfplan der Spiele (24.12.2026)

Grundsatz: Jeder gemeldete Fehler wird zu einer **Regel**, die für alle Strecken und Fahrzeuge gilt. Eine Regel gilt erst, wenn sie am alten, fehlerhaften Stand anschlägt.

| Regel | Test | Stand |
|---|---|---|
| Kein Fahrzeug kommt durch einen sichtbaren Zaun | `waechter_test.py zaun` | da |
| Kein Fahrzeug fährt durch ein anderes, auch nicht in Reparatur oder in der Magnet-Röhre | `waechter_test.py fest` | da |
| Kein Schild, Mast oder Pfahl steht auf der Fahrbahn | `waechter_test.py pfosten` | da |
| Über jeder Schlucht öffnet der Schirm, auch mitten im Sprung | `waechter_test.py schirm` | da |
| Der Glastunnel unter Wasser ist fest | `waechter_test.py glas` | da |
| Im Tunnel springt die Ansicht ins Fahrzeug und danach zurück | `waechter_test.py tunnel` | da |
| Der Looping ist nur über die linke Einfahrt befahrbar | `waechter_test.py looping` | da |
| Das Werkstatt-Auto ist das Auto im Rennen | `waechter_test.py werkstatt` | da |
| Die Zeitlupe zeigt die Ladung von damals und fährt im Looping mit | `waechter_test.py film` | da |
| Unfug wie Kinder ihn machen (quer, rückwärts, bremsen): niemand hängt, steckt oder steht kopfüber | `kinder_test.py` | da |
| Monstertrucks: Feuer, Netz, Öl treffen nur andere; Schaden, Reparatur, Werkzeugkisten; niemand bleibt liegen | `monster_waffen_test.py` | da |
| Monster-Waffen online: beide sehen dasselbe, Sperrzeit hält gegen Schummeln | `monster_waffen_online_test.py` | da |
| Online sieht jeder das getunte Fahrzeug der anderen | `online_look_test.py` | da |
| Jedes Tuning-Teil wirkt so, wie es dransteht | `tuning_wirkung_test.py` | da |
| Motorrad-Cockpit: Zustand immer zu sehen, Hände zeigen Gas und Bremse, beim Sturz kein altes Cockpit | `waechter_test.py cockpit` | da |

Ein Test muss prüfen, dass wirklich die gewünschte Strecke läuft (`strecke.id`). `kinder_test.py stuntpark` lief bis 24.12. still auf der Wiese.
Vor jedem Einspielen: Node-Tests, betroffene Regeln, danach auf dem Mini viermal „200“.
