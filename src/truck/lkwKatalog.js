// ============================================================
// Jonas LKW-Rennen (L1) – läuft VOR main.js, nur mit window.LKW === true: Katalog (4 LKW statt Autos), Strecken ohne Schanzen/Loopings, Kamera, Speicher, Klang.
//   Muster: src/moto/motoKatalog.js und src/monster/vorbereiten.js. Keine gemeinsame Datei wird verändert.
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.LKW !== true || !R || !R.carCatalog) return;
  const L = R.LKW, C = R.config, kat = R.carCatalog;
  const eintrag = (t) => ({ id: t.id, name: t.name, marke: 'LKW', modell: t.name, generischerName: t.name, farbe: t.farbe, farbe2: t.farbe2, farbeName: t.farbeName, karosserie: 'lkw', sonderbau: 'lkw', emoji: t.emoji,
    abmessungen: { laenge: 8.4, breite: 2.5, hoehe: 3.5, radstand: 4.6, ueberhangVorn: 1.3, radRadius: 0.5, radBreite: 0.32, felgeZoll: 22 }, optionen: {}, fahrwerte: Object.assign({}, L.FAHRWERTE, t.f), beschreibung: t.text, waehlbar: true });
  kat.forEach((a) => { a.waehlbar = false; }); kat.unshift.apply(kat, L.WAGEN.map(eintrag));
  const FARBEN = [0xd3302f, 0x7a3cc8, 0x12a3a8, 0xe2611c, 0x34495e, 0xe04b93, 0x8fb52a];
  /** Computer-LKW: alle vier Arten, eigene Farben. */
  kat.gegnerAutos = (n, o) => { const alle = kat.filter((a) => a.sonderbau === 'lkw'), sp = (o && o.spielerIds) || [], r = alle.filter((a) => !sp.includes(a.id)).concat(alle.filter((a) => sp.includes(a.id)));
    return Array.from({ length: n }, (_, i) => Object.assign({}, r[i % r.length], { optionen: { farbe: FARBEN[i % FARBEN.length] } })); };
  kat.nurRennautos = () => false; kat.formelFeld = (o) => ({ spieler: (o && o.spieler) || [], gegner: [] });
  // ---------- Strecken: gleiche Straßen, aber nichts zum Springen; Äste weg ----------
  const ERLAUBT = ['wiese', 'wald', 'wueste', 'alpen', 'dino'], AUS = { hindernisse: true, wracks: false, strohballen: false, spuren: false, schanzen: false, baelle: false, wasserstrahlen: false, boost: false, schild: false, loopings: false, kleber: false, dinos: false };
  L.STRECKEN = ERLAUBT;
  for (let i = R.trackCatalog.length - 1; i >= 0; i--) if (!ERLAUBT.includes(R.trackCatalog[i].id)) R.trackCatalog.splice(i, 1);
  R.trackCatalog.forEach((d) => { d.weltStandard = 'lkw'; d.welten = { lkw: AUS }; d.hindernisse = (d.hindernisse || []).filter((h) => h.typ !== 'ast' && h.typ !== 'lava'); if (d.varianten) delete d.varianten; });
  // ---------- Kamera, Speicher, Titel ----------
  Object.assign(C.kamera.verfolger, { abstand: 11.5, abstandSchnell: 14, hoehe: 5.2, hoeheSchnell: 5.8, vorausblick: 7, vorausblickSchnell: 13 });
  Object.assign(C.kamera.weit, { abstand: 20, abstandSchnell: 23, hoehe: 9.5, hoeheSchnell: 10.5 });
  Object.assign(C.kamera.cockpit, { hoehe: 2.55, vor: 3.95 });
  [C.ui, C.garage, C.pokal].forEach((c) => { if (c && typeof c.speicherSchluessel === 'string') c.speicherSchluessel += '.lkw'; });
  C.titel = 'Jonas LKW-Rennen'; C.untertitel = 'Dicke Brummer, heiße Bremsen';
  if (C.tempoKlassen) Object.keys(C.tempoKlassen).forEach((k) => { C.tempoKlassen[k] = Object.assign({}, C.tempoKlassen[k], k === 'schnell' ? { vMax: 1.08, beschleunigung: 1.08, bremsen: 1 } : { vMax: 1, beschleunigung: 1, bremsen: 1 }); });
  // ---------- Klang: der vorhandene Diesel-LKW, je Wagen etwas anders ----------
  const EIGEN = {      // 23.12.: eigener Motor je LKW
    'lkw-kipper': { bauart: 'Reihen-6 Diesel, rau', zyl: 6, hubraum: 10800, leerlauf: 600, rpmMax: 2700, klopf: 4.2, k: { hz: 190, hell: 1150, db: 7 } },
    'lkw-koffer': { bauart: 'Reihen-4 Diesel, leicht', zyl: 4, hubraum: 5100, leerlauf: 700, rpmMax: 3300, klopf: 3, k: { hz: 330, hell: 1300, db: 5 } },
    'lkw-tank': { bauart: 'Reihen-6 Diesel, leise', zyl: 6, hubraum: 7700, leerlauf: 620, rpmMax: 2900, klopf: 2.2, k: { hz: 260, hell: 900, db: 5 } },
    'lkw-holz': { bauart: 'V8 Diesel', zyl: 8, hubraum: 16400, leerlauf: 550, rpmMax: 2600, klopf: 2.6, k: { hz: 150, hell: 1400, db: 9 } },
    'lkw-sattel': { bauart: 'Reihen-6 Diesel, groß', zyl: 6, hubraum: 12800, leerlauf: 540, rpmMax: 2400, klopf: 3, k: { hz: 140, hell: 1050, db: 8 } },
  };
  if (R.MotorProfile && R.MotorProfile.profile) { const P = R.MotorProfile.profile, b = P.abschleppwagen; if (b) L.WAGEN.forEach((t, i) => { P[t.id] = Object.assign({}, b, { id: t.id, name: 'LKW ' + t.name, startRpm: 1450 + i * 60, sub: 0.85, turbo: 0.6, lp: [300 + i * 15, 1500 + i * 90] }, EIGEN[t.id]); }); }
  // Armaturen: großer Diesel-Tacho wie bei den Autos
  if (R.cockpit && R.cockpit.AUTO_MOTOR && C.cockpit && C.cockpit.stile) L.WAGEN.forEach((t) => { R.cockpit.AUTO_MOTOR[t.id] = 'diesel7'; C.cockpit.stile[t.id] = 'vw'; });
  if (C.rennen) C.rennen.rundenStandard = 2;
  L.einhaengen();
})();
