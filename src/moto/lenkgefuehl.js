// ============================================================
// Lenkgefühl für das Motorrad (24.12.2026). Tasten kennen nur „an“ oder „aus“: Bisher riss jeder Tipp den Lenker sofort voll herum, und nach dem Loslassen fuhr das Motorrad schräg weiter.
// Jetzt sagt die Taste, wie schräg zur Straße man fahren will – das Motorrad legt sich weich dorthin und richtet sich nach dem Loslassen auf geraden Stücken wieder parallel zur Straße aus.
//   Tipp        kleiner Versatz zur Seite; Halten: der Winkel wächst weich bis winkelMax (schnell gefahren kleiner, damit der Seitenversatz je Sekunde ähnlich bleibt)
//   lange       gehalten (ab LANG s) wächst der Winkel weiter: abbiegen, umdrehen, in die Werkstatt fahren
//   Kurven      fährt der Fahrer selbst: Nur mit gedrückter Taste in Kurvenrichtung folgt das Motorrad der Kurve; ohne Taste fährt es geradeaus weiter und kommt von der Straße ab.
//               (Erste Fassung lenkte selbst mit – Rückmeldung 24.12.: „fuhr jede Kurve perfekt selbst“. Selbst mitlenken darf nur noch die Fahrhilfe aus den Einstellungen.)
//   langsam     unter AB m/s, quer zur Straße oder weit neben ihr: einfache weiche Rampe ohne Straße
//   Analoge Eingaben (Neigen am Tablet, 0 < |Lenkung| < 1) bleiben unverändert. Computerfahrer benutzen das Modul nicht.
// Aufruf: main.js (je Physikschritt) und net/online.js (vor dem Kodieren der Eingabe): R.LenkGefuehl.schritt(spiel, fahrzeug, eingabe, dt) → neue Eingabe
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || window.MOTORRAD !== true) return;
  const K = { quer: 4.4, querKurve: 2.5, reinKurve: 3, folgen2: 0.8, winkelMin: 0.14, winkelMax: 0.5, folgen: 2.6, rein: 4.5, raus: 5.5, lang: 0.6, langRate: 2.4, ab: 4, voll: 9, kippWinkel: 0.95, voraus: 0.12, rampe: 5, zurueck: 8 };
  const GERADE = 0.1;      // rad/s: So viel dürfte die Straße drehen, damit das Motorrad sich ohne Taste noch von selbst gerade ausrichtet
  const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
  const neu = () => ({ w: 0, a: 0, k: 0, halt: 0, ziel: 0 });
  /** Einfache Rampe (langsam, neben der Straße): Taste → Ausschlag. */
  const rampe = (alt, ziel, dt) => { const r = (ziel === 0 ? K.zurueck : alt * ziel < 0 ? 2 * K.zurueck : K.rampe) * dt; return Math.abs(ziel - alt) <= r ? ziel : alt + Math.sign(ziel - alt) * r; };
  /** Lenkausschlag relativ zur Straße, oder null (Straße nicht brauchbar). a = gewünschter Winkel zur Straße (rad, + = rechts), weich nachgeführt. */
  function strasse(sp, f, z, taste, dt) {
    const v = f.vehicle, st = sp.strecke; if (!st || !st.spline || v.vLaengs < K.ab || v.drehImpuls) return null;
    const n = st.abfrage(v.x, v.z, f.index); if (Math.abs(n.seitenabstand) > st.breite / 2 + (st.randBreite || 0) + 2) return null;
    const s = n.s + v.vLaengs * K.voraus, p = st.spline.punktBei(s), q = st.spline.punktBei(s + 5), h = R.headingAus(p.tx, p.tz), ist = R.Vehicle.winkelDiff(h, v.heading);      // ist > 0: Motorrad zeigt rechts an der Straße vorbei
    if (Math.abs(ist) > K.kippWinkel) return null;
    const kurve = R.Vehicle.winkelDiff(h, R.headingAus(q.tx, q.tz)) / 5 * v.vLaengs, c = klemme(Math.abs(kurve) / 0.3, 0, 1);      // kurve: rad/s, die die Straße gerade dreht, > 0 = Rechtskurve; c: 1 = enge Kurve, dort greift die Taste kräftiger
    const voll = klemme((K.quer + K.querKurve * c) / v.vLaengs, K.winkelMin * (1 + c), K.winkelMax) + Math.max(0, z.halt - K.lang) * K.langRate * klemme((24 - v.vLaengs) / 12, 0.2, 1), ziel = taste * voll;
    z.a += (ziel - z.a) * (1 - Math.exp(-(taste ? K.rein + K.reinKurve * c : K.raus) * dt));
    z.k += ((taste && kurve * taste > 0 ? kurve : 0) - z.k) * (1 - Math.exp(-(taste ? 14 : 7) * dt));
    const n1 = klemme(1 - (Math.abs(kurve) - GERADE * 0.5) / GERADE, 0, 1), selbst = taste ? 1 : n1;      // ohne Taste nur auf geraden Stücken ausrichten
    return klemme((z.k + (z.a - ist) * (K.folgen + K.folgen2 * c) * selbst) / Math.max(0.25, v.drehrateMax()), -1, 1);
  }
  function schritt(sp, f, s, dt) {
    const roh = (s && s.lenkung) || 0; if (roh !== 0 && Math.abs(roh) < 0.999) { f._lenk = null; return s; }
    const z = f._lenk || (f._lenk = neu()), t = Math.sign(roh), v = f.vehicle.vLaengs; if (t !== z.ziel) { z.ziel = t; z.halt = 0; } z.halt += t ? dt : 0;
    if (f.flug && f.flug.aktiv) { z.a = z.k = 0; z.w = rampe(z.w, t, dt); return Object.assign({}, s, { lenkung: z.w }); }
    z.w = rampe(z.w, t, dt); const l = strasse(sp, f, z, t, dt); if (l === null) z.a = z.k = 0;
    const g = l === null ? 0 : klemme((v - K.ab) / (K.voll - K.ab), 0, 1); z.g = (z.g || 0) + klemme(g - (z.g || 0), -4 * dt, 4 * dt);      // Übergang zwischen beiden Arten weich
    return Object.assign({}, s, { lenkung: klemme(z.w * (1 - z.g) + (l || 0) * z.g, -1, 1) });
  }
  R.LenkGefuehl = { K, GERADE, neu, rampe, strasse, schritt };
})();
