// LKW-Kontext des Servers: das, was im Browser src/truck/lkwStart.js an der Physik verdrahtet (ohne Menü, Bild, Ton). Läuft nach main.js und vor ladung.js.
(function () {
  const R = window.Rennspiel, L = R.LKW, K = L.Kern, P = R.Spiel.prototype;
  L.wagen = (sp, i) => sp.fahrzeuge[i];
  P.itemEinsetzen = function () { /* Leertaste ist hier Wasser */ };
  const zurueck = P.zuruecksetzen; P.zuruecksetzen = function (i) { const r = zurueck.apply(this, arguments), k = this.fahrzeuge[i] && this.fahrzeuge[i].vehicle.lkw; if (k) { k.kipp = k.kippV = k.sog = 0; k.hitze *= 0.5; } return r; };
  // Startplätze wie im Browser: LKW sind lang
  R.Strecke.prototype.startpositionen = function (n) { return Array.from({ length: n }, (_, i) => { const links = i % 2 === 1, p = this.spline.punktBei(-(9 + Math.floor(i / 2) * 13 + (links ? 6.5 : 0))), q = links ? -3.2 : 3.2; return { x: p.x + p.nx * q, z: p.z + p.nz * q, heading: Math.atan2(-p.tx, -p.tz) }; }); };
  const schritt = P.physikSchritt; P.physikSchritt = function (dt) {
    if (this.netzLkw) { const los = this.rennen && this.rennen.gasErlaubt; K.umgebung(this, dt, (f, i, k) => !!los && (f.istSpieler ? !!this.netzWasser[f.spielerNr] : K.kiWasser(k))); }
    schritt.apply(this, arguments);
    if (this.netzLkw) this.fahrzeuge.forEach((f, i) => { const k = f.vehicle.lkw; if (!k) return; if (k.ereignis && L.ich(this, i)) this._meldung(i, k.ereignis === 'heiss' ? '🔥 Bremsen heiß! Wasser: Leertaste' : '⚠️ Zu schnell! Er kippt!', 1500); k.ereignis = null; });
  };
  L.sattelStart();
})();
