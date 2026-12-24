// ============================================================
// Monster Show (MT1) – Verdrahtung, läuft NACH src/main.js, nur mit window.MONSTER === true. Alles Umhüllungen zur Laufzeit, keine gemeinsame Datei geändert.
//   VOR main.js nötig (steht in vorbereiten.js): Strecke 'monsterarena', Einstellungen, Speicherschlüssel.
//   Spiel.streckeSzeneBauen  Arena statt Strecke zeigen · rennenStarten  Trucks aufstellen, Show-Zustand · physikSchritt  Arena-Physik nach dem Fahrschritt
//   R.dach.frame             Pose (Höhe, Nicken, Wanken, Trick, Federung) · zeichnen  Welt + Anzeige · Ergebniskarte nach 3 Minuten oder wenn jemand raus ist
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.Spiel || !R.Monster || !R.Monster.welt) return;
  const M = R.Monster, A = M.arena, P = R.Spiel.prototype;
  const huelle = (name, fn) => { const alt = P[name]; P[name] = function (...a) { return fn.call(this, (...b) => alt.apply(this, b.length ? b : a), ...a); }; };

  // ---------- Kollision: Wand rechnet arena.js; Trucks, die übereinander fliegen, stoßen nicht zusammen ----------
  const arena = (sp) => !!(sp && sp.strecke && sp.strecke.id === A.id);      // sonst: Rennen auf einer Strecke (strecken.js)
  const bande = R.Kollisionen.bande; R.Kollisionen.bande = function (v, st) { return st && st.id === A.id ? 0 : bande.apply(this, arguments); };
  const GS = M.gefahrSchritt, GF = M.gefahr;
  /** Name eines Teilnehmers: Spieler mit Vornamen, Computer nach seinem Truck. */
  M.fahrerName = (sp, i) => (sp.zustand === 'online' && sp.rennen && sp.rennen.teilnehmer[i] ? sp.rennen.teilnehmer[i].name : i < sp.kameras.length ? sp.einstellungen.fahrer[i] : sp.fahrzeuge[i] && sp.fahrzeuge[i].auto ? sp.fahrzeuge[i].auto.name : 'Truck');

  // ---------- Szene ----------
  { const SP = R.Strecke.prototype, boden = SP._bodenBauen; SP._bodenBauen = function (farbe) { if (this.id !== A.id) return boden.apply(this, arguments); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this._material(undefined, 0)); m.name = 'Boden'; return m; }; }      // die Wiese liegt hier unsichtbar unter der Arena: nicht erst ausrechnen (Startzeit)
  huelle('streckeSzeneBauen', function (alt) {
    const r = alt(), st = this.strecke;
    if (!arena(this)) { M.show = null; if (M.bahnBauen) M.bahnBauen(this); return r; }
    // Das alte Streckenband (Bögen, Deko, Tribünen) ausblenden; Licht/Himmel/Nebel bleiben
    this.szene.children.forEach((o) => { if (!o.isLight) o.visible = false; });
    st.saeulen = []; st.pflanzenKollider = []; st.radBodenPose = undefined; st.abseitsGewicht = undefined;
    const abfrage = st.abfrage.bind(st); st.abfrage = (x, z) => { const n = abfrage(x, z, -1); n.untergrund = 'strasse'; return n; };      // quer durch die Mitte fahren: immer der wirklich nächste Punkt
    st.hoeheAn = () => 0; st.bodenHoehe = undefined;      // kein Gras (läge unter den Rängen)
    const gras = new THREE.Mesh(new THREE.CircleGeometry(700, 40), new THREE.MeshLambertMaterial({ color: 0x5f9a45 })); gras.rotation.x = -Math.PI / 2; gras.position.set(A.mx, -4.5, A.mz); this.szene.add(gras);
    { const a = this.wetter && this.wetter.wetterArt; M.erdWetter.schnee.value = a === 'schnee' ? 0.85 : a === 'hagel' ? 0.35 : 0; M.erdWetter.nass.value = a === 'regen' ? 1 : 0; }
    this.monsterWelt = M.welt.bauen(); this.szene.add(this.monsterWelt.gruppe); if (this.szene.fog) { this.szene.fog.near = 330; this.szene.fog.far = 1300; }
    // Flutlicht statt Abendsonne: hell und fast weiß, der Himmel bleibt abendlich
    this.szene.children.forEach((o) => { if (o.isDirectionalLight) { o.color.setHex(0xfff6e6); o.intensity = 2.3; } else if (o.isHemisphereLight) { o.color.setHex(0xdfe6ff); o.groundColor.setHex(0x9a7a5c); o.intensity = 1.5; } });
    M.show = null;
    return r;
  });
  huelle('szeneAbbauen', function (alt) { M.show = null; M.bahn = null; this.monsterWelt = null; anzeigeWeg(); return alt(); });
  huelle('menueKameraFlug', function (alt, dt) {
    if (!arena(this)) return alt();
    this.menueS = (this.menueS || 0) + dt * 0.12; const w = this.menueS;
    this.menueKamera.position.set(A.mx + Math.sin(w) * 110, 30, A.mz + Math.cos(w) * 175); this.menueKamera.lookAt(A.mx - Math.sin(w) * 20, 5, A.mz - Math.cos(w) * 30);
  });

  // ---------- Start ----------
  function aufstellen(sp) {
    M.show = GS.vorbereiten(M.neueWelt(sp.fahrzeuge.length), sp.kameras.length, 1 + Math.floor(Math.random() * 1e6));
    sp.fahrzeuge.forEach((f, i) => {
      const s = A.start[i] || [i * 9 - 9, 56, 0];
      f.vehicle.setzen(A.mx + s[0], A.mz + s[1], s[2]); f.vehicle.y = 0; f.index = -1; f.nah = null; sp._vorherAngleichen(f);
      const k = M.show.trucks[i]; if (k) Object.assign(k, { alt: { y: 0 } }); if (k && k.ki && f.driver) f.driver.steuerung = (dt) => (M.show ? GS.kiSteuern(M.show, k, f.vehicle, dt || 1 / 60) : { gas: 0, bremse: 1, lenkung: 0 });
    });
    M.tasten = [false, false];
  }
  huelle('rennenStarten', function (alt, einst, opt) {
    M.modus(M.wahl);
    const modus = (einst && einst.modus) || (this.einstellungen && this.einstellungen.modus), r = alt(Object.assign({}, einst || {}, M.einst(M.wahl), M.wahl === A.id ? { gegner: M.gegner ? M.gegner(modus) : modus === 'zwei' ? 2 : 3 } : {}), opt);
    stil(); document.body.classList.toggle('monster', arena(this)); anzeigeBauen(this);
    if (!arena(this)) return r;
    aufstellen(this);
    if (this.rennen) this.rennen.runden = 999;
    this.kameras.forEach((k) => { k._erstesMal = true; });
    return r;
  });
  huelle('_feststeckenPruefen', function (alt, f) { if (!arena(this)) return alt(); f.stehZeit = 0; f.resetHinweis = false; f.falschHerum = false; f.falschZeit = 0; });      // freie Fahrt: kein „Falsch herum!“
  ['zuruecksetzen', 'spielerZuruecksetzen'].forEach((n) => huelle(n, function (alt, i) {
    if (!arena(this)) { const r = alt(); if (M.bahnReset) M.bahnReset(this, i); return r; }
    const f = this.fahrzeuge[i], w = M.show, k = w && w.trucks[i], s = A.start[i]; if (!f || !k || !s) return;
    f.vehicle.setzen(A.mx + s[0], A.mz + s[1], s[2]); Object.assign(k, { y: 0, vy: 0, gH: 0, gA: 0, luft: false, luftT: 0, trick: null, trickW: 0, tricks: 0, sturz: null }); this._vorherAngleichen(f);
  }));

  // ---------- Eingabe: in der Luft keine Bodensteuerung; Trick-Taste rechte Umschalt (Spieler 1) / linke Umschalt (Spieler 2) ----------
  const steuerung = R.Input.prototype.steuerung;
  R.Input.prototype.steuerung = function (nr) {
    const s = steuerung.call(this, nr), w = M.show, k = w && w.trucks[nr], b = M.bahn && M.bahn.trucks[nr];
    if (b && b.luft) return { gas: s.gas, bremse: 0, lenkung: s.lenkung * 0.5 };      // Strecke: in der Luft ein bisschen lenken
    if (!k) return s;
    return R.spiel && R.spiel.zustand === 'online' ? s : GS.steuer(w, k, s);      // online sperrt der Server (und die Vorhersage) selbst
  };
  const TRICK = ['ShiftRight', 'ShiftLeft'];
  window.addEventListener('keydown', (e) => { const i = TRICK.indexOf(e.code); if (i >= 0 && !e.repeat && M.tasten) M.tasten[R.spiel && R.spiel.kameras.length === 1 ? 0 : i] = true; });

  // ---------- Physik ----------
  huelle('physikSchritt', function (alt, dt) {
    const w = M.show;
    if (!w || this.zustand !== 'rennen') return alt();
    w.trucks.forEach((k, i) => { const f = this.fahrzeuge[i]; if (f) f.vehicle.imFlug = (k.luft && k.y > 2.4) || !!k.sturz; });      // hoch genug: über andere hinweg
    alt();
    GS.alle(w, this.fahrzeuge, !!(this.rennen && this.rennen.gasErlaubt), dt, (i, k) => {
      const T = R.config.tasten.spieler[i], ein = this.input, t = M.tasten[i] && T ? { trick: true, hoch: ein.istGedrueckt(T.gas), links: ein.istGedrueckt(T.links), rechts: ein.istGedrueckt(T.rechts) } : null;
      if (t && (k.luft || k.y < 0.05)) M.tasten[i] = false; return t;
    }, (i, k, f) => { this._vorherAngleichen(f); k.alt = null; if (i < this.kameras.length) this.kameras[i]._erstesMal = true; });      // neu abgesetzt: kein Wischen durchs Stadion
    ereignisse(this, w);
  });

  const TRICKNAME = { back: 'Backflip', vor: 'Frontflip', rolleL: 'Fassrolle', rolleR: 'Fassrolle' };
  function ereignisse(sp, w) {
    const ton = R.Audio, W = sp.monsterWelt, liste = w.ereignisse; w.ereignisse = [];
    const krach = (staerke) => { try { if (ton) { ton.kollision(staerke); ton._bereit && ton._bereit() && ton._stoss(0.35, 0.5, 'lowpass', 900, 120, 0.8); } } catch (e) { /* nur Ton */ } };
    for (const e of liste) {
      const ich = e.nr === undefined || e.nr < sp.kameras.length; if (M.gefahrWelt) { try { M.gefahrWelt.ereignis(sp, w, e); } catch (x) { /* nur Optik */ } }
      if (M.fest && ich) { try { M.fest(sp, w, e); } catch (x) { /* nur Optik */ } }
      if (M.effekt) { try { M.effekt(sp, w, e); } catch (x) { /* nur Optik */ } }
      const kam = e.nr !== undefined ? sp.kameras[e.nr] : null;
      if (M.lieferEreignis && w.lief && M.lieferEreignis(sp, w, e, blase, krach)) continue;
      if (gefahrTon(sp, w, e, kam, krach)) continue;
      if (!ich) { if (e.art === 'platt') M.welt.truemmer(W, w.autos[e.auto], w.autos[e.auto].typ === 'bus' ? 20 : 9); continue; }
      if (e.art === 'platt') { krach(e.luft ? 12 : 8); M.welt.truemmer(W, w.autos[e.auto], w.autos[e.auto].typ === 'bus' ? 26 : 12); W.jubel = 1.6; if (kam) kam.wackeln(e.luft ? 9 : 5);
        blase(e.nr, (w.autos[e.auto].typ === 'turm' ? '🛢️ Rumms! ' : e.luft ? '💥 Volltreffer! ' : '💥 Platt! ') + '+' + e.punkte, e.combo); }
      else if (e.art === 'trick') { W.jubel = 2.5; blase(e.nr, '🤸 ' + (e.anzahl > 1 ? e.anzahl + '× ' : '') + TRICKNAME[e.trick] + '! +' + e.punkte, e.combo); try { ton && ton.runde(); } catch (x) { /* nur Ton */ } }
      else if (e.art === 'flug') { W.jubel = 1.5; blase(e.nr, '✈️ ' + e.zeit.toFixed(1).replace('.', ',') + ' s geflogen! +' + e.punkte, e.combo); }
      else if (e.art === 'verpatzt') blase(e.nr, '😵 Fast geschafft!', 1);
      else if (e.art === 'landung') { if (e.stoss > 5) { try { ton && ton.kollision(Math.min(7, e.stoss * 0.5)); } catch (x) { /* nur Ton */ } if (kam) kam.wackeln(Math.min(8, e.stoss * 0.5)); } }
      else if (e.art === 'wand') { try { ton && ton.kollision(Math.min(6, e.stoss * 0.3)); } catch (x) { /* nur Ton */ } }
      else if (e.art === 'ende') { W.jubel = 9; try { ton && ton.ziel(1); } catch (x) { /* nur Ton */ } if (sp.zustand !== 'online') sp._monsterEnde = 4.6;      /* erst das Finale sehen, dann die Karte */ }
    }
  }

  const nahBei = (sp, x, z, d) => sp.kameras.some((q) => q.ziel && Math.hypot(q.ziel.x - x, q.ziel.z - z) < d);
  const WOMIT = { lava: '🔥 In die Lava!', wasser: '🌊 Platsch!', stachel: '🕳️ In den Graben!' }, WODURCH = { feuer: '🔥 Heiß!', birne: '💫 Abrissbirne!', bombe: '☄️ Getroffen!', dino: '🦖🔥 Dino-Feuer!', rammen: '💥 Gerammt!' };
  /** Ereignisse der Gefahren: Ton, Kamera, Text. Liefert true, wenn hier alles erledigt ist. */
  function gefahrTon(sp, w, e, kam, krach) {
    const ton = R.Audio, W = sp.monsterWelt, ich = !!kam, stoss = (...a) => { try { if (ton && ton._bereit && ton._bereit()) { const d = a[0], K = R.Klang, z = 0.9 + Math.random() * 0.2; if (K && (a[2] === 'highpass' ? K.spiel('platsch', { laut: 0.9, rate: 0.75 * z, hall: 0.3 }) : d >= 0.95 && a[3] === 420 ? K.spiel('dino', { laut: 0.8, rate: 0.9 * z, hall: 0.4 }) : K.spiel(d > 1.05 ? 'explosion0' : d >= 0.8 ? 'explosion1' : 'feuer0', { laut: Math.min(1, a[1] * 1.1), rate: z * (d > 1.5 ? 0.7 : 1), hall: 0.35 }))) return; ton._stoss(...a); } } catch (x) { /* nur Ton */ } }, name = (i) => M.fahrerName(sp, i);
    switch (e.art) {
      case 'sturz': if (ich) { blase(e.nr, WOMIT[e.grube], 1); kam.wackeln(5); stoss(0.8, 0.5, e.grube === 'wasser' ? 'highpass' : 'lowpass', e.grube === 'wasser' ? 700 : 500, e.grube === 'wasser' ? 2400 : 80, 0.7); } W.jubel = Math.max(W.jubel, 1.2); return true;
      case 'schaden': if (ich) { rot(e.nr); if (WODURCH[e.von] && e.menge > 4) blase(e.nr, WODURCH[e.von] + ' −' + Math.round(e.menge) + ' Kraft', 1); if (e.menge > 8) { kam.wackeln(6); krach(6); } } return true;
      case 'ko': W.jubel = 2.5; if (ich) { kam.wackeln(9); blase(e.nr, e.leben > 0 ? '💥 K. o.! ' + (e.minus ? '−' + e.minus + ' Punkte · ' : '') + 'noch ' + e.leben + ' Leben' : '💥 K. o.! Kein Leben mehr!', 1); } if (ich || nahBei(sp, sp.fahrzeuge[e.nr].vehicle.x, sp.fahrzeuge[e.nr].vehicle.z, 110)) { krach(12); stoss(1.1, 0.8, 'lowpass', 700, 50, 0.7); } return true;
      case 'raus': sp.kameras.forEach((_, i) => { if (i !== e.nr) blase(i, '🚫 ' + name(e.nr) + ' ist raus!', 1); }); W.jubel = 3; return true;
      case 'sieg': if (ich) { blase(e.nr, '🥊 ' + name(e.gegner) + ' besiegt! +' + e.punkte, 1); W.jubel = 3; } return true;
      case 'neuDa': if (ich) blase(e.nr, '🛠️ Weiter geht’s!', 1); return true;
      case 'birne': krach(ich ? 10 : 2); return true;
      case 'ring': if (ich) { blase(e.nr, '🔥 Durch den Feuerring! +' + e.punkte, 1); W.jubel = 2.5; } return true;
      case 'drauf': if (ich) { blase(e.nr, '🦘 Auf ' + name(e.gegner) + ' gelandet! +' + e.punkte, 1); W.jubel = 2.5; krach(11); } return true;
      case 'rums': if (e.a < sp.kameras.length || e.b < sp.kameras.length) { krach(Math.min(12, e.staerke * 0.6)); [e.a, e.b].forEach((i) => { if (sp.kameras[i]) sp.kameras[i].wackeln(Math.min(8, e.staerke * 0.4)); }); } return true;
      case 'repariert': if (ich) { blase(e.nr, e.voll ? '🩺 Schutzblase! +' + e.punkte : '🩺 Repariert! + Schutzblase', 1); W.jubel = Math.max(W.jubel, 1.2); try { ton && ton.runde(); } catch (x) { /* nur Ton */ } } return true;
      case 'dinoWarn': if (nahBei(sp, A.mx + GF.dino.x, A.mz + GF.dino.z, 95)) stoss(1.0, 0.7, 'lowpass', 420, 110, 0.7); return true;
      case 'dinoTreffer': if (ich) { krach(11); kam.wackeln(7); blase(e.nr, '🥊 Dino getroffen! +' + e.punkte + (e.rest > 0 ? ' · noch ' + e.rest + '×' : ''), 1); W.jubel = 1.5; } return true;
      case 'dinoTot': W.jubel = 6; krach(12); stoss(1.6, 0.9, 'lowpass', 600, 40, 0.7); sp.kameras.forEach((q, i) => { q.wackeln(6); blase(i, i === e.nr ? '🏆 ROBO-DINO BESIEGT! +' + e.punkte : '🦖 ' + name(e.nr) + ' hat den Robo-Dino besiegt!', 1); }); return true;
      case 'dinoNeu': return true;
      case 'vulkan': if (nahBei(sp, A.mx, A.mz, 80)) { stoss(1.3, 0.6, 'lowpass', 300, 60, 0.7); sp.kameras.forEach((q, i) => { if (nahBei(sp, A.mx, A.mz, 60) && Math.hypot(q.ziel.x - A.mx, q.ziel.z - A.mz) < 60) blase(i, '🌋 Achtung, Vulkan!', 1); }); } return true;
      case 'einschlag': if (nahBei(sp, e.x, e.z, 60)) stoss(0.6, 0.5, 'lowpass', 600, 70, 0.7); return true;
      default: return false;
    }
  }

  // ---------- Pose: nach der Mesh-Pose aus main.js, vor den Kameras ----------
  const dachFrame = R.dach && R.dach.frame;
  R.dach = R.dach || {};
  R.dach.frame = function (sp, dt) {
    if (dachFrame) dachFrame.call(R.dach, sp, dt);
    const w = M.show; if (!w) return;
    const al = sp.zustand === 'rennen' && !sp.pausiert ? Math.min(1, sp.uhr.rest / R.config.physik.schritt) : 1, mix = (k, n) => (k.alt && k.alt[n] !== undefined ? k.alt[n] + (k[n] - k.alt[n]) * al : k[n]);
    w.trucks.forEach((k, i) => {
      const f = sp.fahrzeuge[i], m = f && f.mesh, U = m && m.userData; if (!U || !U.monster) return;
      m.position.y = f.anzeige.y - (k.kam || 0) + 0.16; m.rotation.set(0, f.anzeige.heading, 0, 'YXZ');
      let trick = mix(k, 'trickW'); if (!k.trick) trick = 0;
      const art = k.trick && k.trick.art, wa = k.wackel > 0 ? Math.sin(k.wackel * 38) * 0.12 * k.wackel : 0;
      U.kippe.rotation.set(mix(k, 'nick') + (art === 'back' ? trick : art === 'vor' ? -trick : 0), 0, mix(k, 'wank') + (art === 'rolleL' ? trick : art === 'rolleR' ? -trick : 0) + wa + (k.kippe || 0), 'YXZ');
      const v = f.vehicle, schief = k.kraft < 25 ? 0.11 : k.kraft < 50 ? 0.05 : 0; U.aufbau.position.y = mix(k, 'feder'); U.schatten.visible = !k.sturz; U.aufbau.rotation.set(mix(k, 'feder') * 0.12 + (v.letzteSteuerung.gas ? 0.025 : 0) - (v.letzteSteuerung.bremse ? 0.03 : 0), 0, (v.lenkung || 0) * Math.min(1, Math.abs(v.vLaengs) / 14) * 0.07 + schief);
      const b = M.hoeheHuegel(m.position.x, m.position.z), hoch = Math.max(0, k.y - b); U.schatten.position.y = b - k.y + 0.05; const g = Math.max(0.45, 1 - hoch * 0.06); U.schatten.scale.set(g, 1, g);
    });
  };

  // ---------- Anzeige je Bildhälfte ----------
  let el = null;
  const css = `.monster .hud-runde,.monster .hud-platz,.monster .hud-zeiten,.monster .hud-minimap,.monster .hud-muenzen,.monster .hud-wetter,.monster .hud-cockpit,.monster .hud-spiegel,.monster .hud-hinweis,.monster .hud-name,.monster .hud-tacho,.monster .hud-links{display:none!important}
#mo-uhr{position:fixed;left:50%;top:1.4vh;transform:translateX(-50%);z-index:90;font:900 clamp(20px,4.6vh,46px)/1 Arial,sans-serif;color:#fff;background:#1b2036;border:.09em solid #ffc21a;border-radius:.4em;padding:.18em .5em;pointer-events:none}#mo-uhr.knapp{background:#c9261c}
.mo-feld{position:fixed;top:0;bottom:0;z-index:88;pointer-events:none;overflow:hidden;color:#fff;font:900 clamp(13px,2.5vh,26px)/1.15 Arial,sans-serif}
.mo-punkte{position:absolute;top:1.4vh;padding:.3em .7em;background:rgba(20,24,42,.82);border-radius:.6em;border-left:.35em solid var(--f)}.mo-punkte b{display:block;font-size:1.9em;line-height:1;color:#ffd23a}.mo-punkte small{font-size:.8em;font-weight:700}
.mo-kraft{display:block;width:9.5em;height:.62em;margin:.3em 0 .15em;background:#3a415f;border-radius:.3em;overflow:hidden}.mo-kraft i{display:block;height:100%;background:#3ed060;transition:width .2s}.mo-herz{font-size:.95em;letter-spacing:.08em}.mo-rot{position:absolute;inset:0;box-shadow:inset 0 0 14vh 3vh rgba(255,30,10,.75);opacity:0;transition:opacity .5s}.mo-rot.an{opacity:1;transition:none}
#mo-karte2{position:fixed;right:1.2vw;top:1.4vh;z-index:89;pointer-events:none;opacity:.88}
.mo-auf{position:absolute;left:50%;top:10.5vh;transform:translateX(-50%);display:none;white-space:nowrap;padding:.3em .8em;border-radius:.6em;background:rgba(20,24,42,.86);border:.1em solid #ffc21a;font-size:.86em}.mo-auf.zwei{top:auto;bottom:11vh}.mo-auf.ok{border-color:#3ed060;color:#8dffb0}
.mo-combo{position:absolute;bottom:3vh;left:50%;transform:translateX(-50%);padding:.2em .7em;border-radius:.5em;background:#e0411f;font-size:1.25em;opacity:0;transition:opacity .15s}.mo-combo.an{opacity:1}.mo-combo i{display:block;height:.18em;margin-top:.12em;background:#ffd23a;border-radius:.1em}
.mo-blase{position:absolute;left:50%;top:22%;transform:translateX(-50%);white-space:nowrap;font-size:1.75em;text-shadow:0 .07em 0 #111,0 0 .25em #000;animation:mo-hoch 1.3s ease-out both}@keyframes mo-hoch{0%{transform:translate(-50%,40%) scale(.5);opacity:0}15%{transform:translate(-50%,0) scale(1.12);opacity:1}75%{opacity:1}100%{transform:translate(-50%,-130%) scale(1);opacity:0}}
#mo-karte{position:fixed;inset:0;z-index:240;display:flex;align-items:center;justify-content:center;background:rgba(14,16,30,.62);color:#fff;font:800 clamp(15px,2.7vh,28px)/1.3 Arial,sans-serif;text-align:center}#mo-karte>div{background:#1b2036;border:.14em solid #ffc21a;border-radius:1em;padding:1em 1.6em;max-width:92vw}#mo-karte h1{margin:0 0 .5em;font-size:1.8em;color:#ffd23a}
.mo-tab{margin:0 auto;border-collapse:separate;border-spacing:0 .3em;text-align:right}.mo-tab th{font-size:.7em;color:#aab4dc;padding:0 .8em}.mo-tab td{padding:.28em .8em;background:#2a3152}.mo-tab td:nth-child(2){text-align:left}.mo-tab .ich td{background:#a0441a}.mo-tab b{color:#ffd23a;font-size:1.2em}`;
  function stil() { if (document.getElementById('mo-stil')) return; const s = document.createElement('style'); s.id = 'mo-stil'; s.textContent = css + obenCss; document.head.appendChild(s); }
  const obenCss = '#mo-uhr:empty{display:none}body:has(.ergebnis-karte) .mo-feld{visibility:hidden}.mo-feld.bahn .mo-punkte{top:14.5vh}.mo-feld.bahn .mo-blase{top:26%}html.t-rennen .mo-feld .mo-blase{top:36%}';
  function anzeigeWeg() { if (el) { el.alle.forEach((x) => x.remove()); el = null; } const k = document.getElementById('mo-karte'); if (k) k.remove(); }
  function anzeigeBauen(sp) {
    stil(); anzeigeWeg();
    const uhr = document.createElement('div'); uhr.id = 'mo-uhr'; document.body.appendChild(uhr); el = { alle: [uhr], uhr, felder: [] };
    sp.kameras.forEach((_, i) => {
      const t = R.carCatalog.find((a) => a.id === sp.einstellungen.autoIds[i]), zwei = sp.kameras.length === 2, h = sp.halbe(i), d = document.createElement('div');
      d.className = 'mo-feld' + (arena(sp) ? '' : ' bahn'); d.style.left = zwei && h === 1 ? '50%' : '0'; d.style.width = zwei ? '50%' : '100%'; d.style.setProperty('--f', '#' + t.farbe.toString(16).padStart(6, '0'));
      d.innerHTML = `<div class="mo-punkte" style="${zwei && h === 1 && arena(sp) ? 'right:1.2vw' : 'left:1.2vw'}">${t.emoji} ${sp.einstellungen.fahrer[i]}<b>0</b><span class="mo-kraft"><i></i></span><span class="mo-herz"></span><br><small></small></div>${arena(sp) ? '<div class="mo-auf"></div>' : ''}<div class="mo-combo"></div><div class="mo-rot"></div>`;
      document.body.appendChild(d); el.alle.push(d); el.felder.push({ d, p: d.querySelector('b'), k: d.querySelector('small'), c: d.querySelector('.mo-combo'), kr: d.querySelector('.mo-kraft i'), hz: d.querySelector('.mo-herz'), rot: d.querySelector('.mo-rot'), auf: d.querySelector('.mo-auf') });
    });
    if (arena(sp)) { const c = document.createElement('canvas'); c.id = 'mo-karte2'; c.width = 190; c.height = 290; c.style.height = 'clamp(90px,19vh,200px)'; if (sp.kameras.length === 2) Object.assign(c.style, { right: 'auto', left: '50%', top: '9.2vh', transform: 'translateX(-50%)' }); document.body.appendChild(c); el.alle.push(c); el.karte = c.getContext('2d'); }
  }
  function blase(nr, text, combo) {
    const f = el && el.felder[nr]; if (!f) return;
    f.d.querySelectorAll('.mo-blase').forEach((x) => x.remove());
    const b = document.createElement('div'); b.className = 'mo-blase'; b.textContent = text + (combo > 1 ? '  (×' + combo + ')' : ''); if (f.d.clientWidth < 640) b.style.fontSize = '1.25em'; f.d.appendChild(b); setTimeout(() => b.remove(), 1400);
  }
  function rot(nr) { const f = el && el.felder[nr]; if (!f) return; f.rot.classList.add('an'); clearTimeout(f.rt); f.rt = setTimeout(() => f.rot.classList.remove('an'), 160); }
  /** Kleine Übersichtskarte: Gefahren, Kisten, Trucks. */
  function karteMalen(sp, w) {
    const g = el.karte, S = 90 / A.wand, X = (x) => 95 + x * S, Z = (z) => 145 + z * S; g.clearRect(0, 0, 190, 290); g.fillStyle = 'rgba(16,20,40,.78)'; g.strokeStyle = '#ffc21a'; g.lineWidth = 3; g.beginPath(); g.arc(95, Z(A.halb), A.wand * S, 0, Math.PI); g.arc(95, Z(-A.halb), A.wand * S, Math.PI, 2 * Math.PI); g.closePath(); g.fill(); g.stroke();
    A.huegel.forEach((H) => { if (H.typ !== 'rampe') return; const q = H.kopf === 0 || H.kopf === Math.PI; g.fillStyle = '#7d6a4c'; g.fillRect(X(H.x - (q ? H.breite : H.laenge) / 2), Z(H.z - (q ? H.laenge : H.breite) / 2), (q ? H.breite : H.laenge) * S, (q ? H.laenge : H.breite) * S); });
    GF.gruben.forEach((q) => { g.fillStyle = q.art === 'lava' ? '#ff6a1e' : q.art === 'wasser' ? '#3aa8e8' : '#8b93a6'; if (q.r) { g.beginPath(); g.arc(X(q.x), Z(q.z), q.r * S + 1, 0, 7); g.fill(); } else g.fillRect(X(q.x - q.b / 2), Z(q.z - q.l / 2), q.b * S, q.l * S); });
    g.fillStyle = '#ff6a1e'; GF.duesen.forEach((d) => g.fillRect(X(d.x) - 2, Z(d.z) - 2, 4, 4)); g.font = '18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (w.gef.dino.tot <= 0) g.fillText('🦖', X(GF.dino.x), Z(GF.dino.z)); g.font = '12px sans-serif'; GF.kisten.forEach((c, i) => { if (w.gef.kisten[i] <= 0) g.fillText('🩺', X(c[0]), Z(c[1])); });
    const LI = M.lieferung; if (LI && w.lief) { g.fillStyle = '#d9dee8'; w.autos.forEach((a) => { if (a.weg || a.platt || a.typ === 'transport' || a.fall > 3) return; g.fillStyle = a.typ === 'turm' ? '#ff9a2a' : a.lager ? '#7dff8a' : '#c9d2e6'; const q = a.typ === 'bus' ? 3.4 : 2.2; g.fillRect(X(a.x - A.mx) - q / 2, Z(a.z - A.mz) - q / 2, q, q); }); g.fillStyle = '#ff4fa0'; LI.FEDERN.forEach((q) => { g.beginPath(); g.arc(X(q[0]), Z(q[1]), 3, 0, 7); g.fill(); }); g.strokeStyle = '#3ad1ff'; g.lineWidth = 2; LI.TORE.forEach((q) => { const c = Math.cos(q[2]) * 4, s = Math.sin(q[2]) * 4; g.beginPath(); g.moveTo(X(q[0]) - c, Z(q[1]) + s); g.lineTo(X(q[0]) + c, Z(q[1]) - s); g.stroke(); });
      g.font = '15px sans-serif'; w.lief.lkw.forEach((q) => { if (q.ph) { const o = LI.lkwOrt(q); g.fillText('🚛', X(o.x), Z(o.z)); } }); w.lief.heli.forEach((q) => { const a = q.nr >= 0 && w.autos[q.nr]; if (a && q.t < 9) g.fillText('🚁', X(a.x - A.mx), Z(a.z - A.mz)); }); }
    w.trucks.forEach((k, i) => { if (k.raus) return; const f = sp.fahrzeuge[i], ich = i < sp.kameras.length, r = ich ? 8.5 : 5.5; g.save(); g.translate(X(f.vehicle.x - A.mx), Z(f.vehicle.z - A.mz)); g.rotate(-f.vehicle.heading); g.fillStyle = '#' + f.auto.farbe.toString(16).padStart(6, '0'); g.strokeStyle = ich ? '#fff' : '#111'; g.lineWidth = ich ? 2.5 : 1.5; g.beginPath(); g.moveTo(0, -r * 1.3); g.lineTo(r * 0.85, r); g.lineTo(-r * 0.85, r); g.closePath(); g.fill(); g.stroke(); g.restore(); });
  }
  M.TRICKNAME = TRICKNAME;
  const setze = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function anzeige(w) {
    if (!el) return;
    const s = Math.ceil(w.rest); setze(el.uhr, Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); el.uhr.classList.toggle('knapp', s <= 10 && s > 0);
    felder(w); if (el.karte && (el.kt = (el.kt || 0) + 1) % 4 === 0) karteMalen(R.spiel, w);
  }
  function felder(w) {
    el && el.felder.forEach((f, i) => { const k = w.trucks[i]; if (!k) return; setze(f.p, k.punkte.toLocaleString('de-DE')); if (f.auf && M.aufgabenText) { const t = M.aufgabenText(w, i); if (f.at !== t) { f.at = t; f.auf.textContent = t; f.auf.style.display = t ? 'block' : 'none'; f.auf.classList.toggle('zwei', R.spiel.kameras.length > 1); f.auf.classList.toggle('ok', t[0] === '✅'); } } setze(f.k, k.platt + (w.huegel ? ' kaputt' : k.platt === 1 ? ' Auto platt' : ' Autos platt'));
      const heil = k.kraft !== undefined ? k.kraft : k.heil; if (f.kr && heil !== undefined) { const kr = Math.round(heil); if (f.kw !== kr) { f.kw = kr; f.kr.style.width = kr + '%'; f.kr.style.background = kr > 50 ? '#3ed060' : kr > 25 ? '#ffb02a' : '#ff3b2a'; } setze(f.hz, k.leben === undefined ? (k.rep > 0 ? ' 🔧' : ' ' + kr + ' %') : '❤️'.repeat(k.leben) + '🖤'.repeat(Math.max(0, GF.leben - k.leben))); }
      const an = k.combo > 1; f.c.classList.toggle('an', an); if (an) { const breit = Math.round(k.comboT / A.combo * 20) * 5; if (f.cw !== breit || f.cc !== k.combo) { f.cw = breit; f.cc = k.combo; f.c.innerHTML = 'Combo ×' + k.combo + '<i style="width:' + breit + '%"></i>'; } } });
  }
  function ergebnis(sp) {
    const w = M.show; if (!w || document.getElementById('mo-karte')) return;
    const liste = w.trucks.map((k, i) => ({ k, i, n: M.fahrerName(sp, i), t: sp.fahrzeuge[i].auto })).sort((a, b) => (a.k.raus - b.k.raus) || b.k.punkte - a.k.punkte), ich = liste.filter((q) => q.i < w.menschen), best = Math.max(...ich.map((q) => q.k.punkte)), zwei = w.menschen === 2, sieger = liste[0], mensch = sieger.i < w.menschen;
    let rekord = 0; const rk = 'monster.rekord3' + (M.rekordArt ? M.rekordArt(sp) : ''); try { rekord = +localStorage.getItem(rk) || 0; if (best > rekord) localStorage.setItem(rk, best); } catch (e) { /* egal */ }      // krasse Tasten haben eigene Rekorde
    const raus = ich.filter((q) => q.k.raus), titel = w.grund === 'alle' ? '🏆 Alle besiegt! ' + ich[0].n + ' gewinnt!' : w.grund === 'raus' && !zwei ? '💥 ' + ich[0].n + ' ist raus!' : mensch ? '🏆 ' + sieger.n + ' gewinnt!' : '🏁 ' + sieger.n + ' gewinnt!';
    // Goldstücke für die Werkstatt: je 400 Punkte eins (höchstens 60), für jeden besiegten Gegner 5
    const gold = ich.map((q) => { const n = Math.min(60, Math.round(q.k.punkte / 400)) + q.k.siege * 5; if (n > 0 && R.Garage) try { R.Garage.gutschreiben(q.n, n); } catch (e) { /* egal */ } return n > 0 ? q.n + ' +' + n + ' 🪙' : ''; }).filter(Boolean).join(' · ');
    const d = document.createElement('div'); d.id = 'mo-karte';
    d.innerHTML = '<div><h1>' + titel + '</h1>' + (zwei && raus.length ? '<p>' + raus.map((q) => q.n).join(' und ') + (raus.length > 1 ? ' haben' : ' hat') + ' kein Leben mehr.</p>' : '') + '<table class="mo-tab"><tr><th></th><th></th><th>Punkte</th><th>platt</th><th>K. o. verteilt</th><th>Aufgaben</th><th>Leben</th></tr>' +
      liste.map((q, p) => `<tr class="${q.i < w.menschen ? 'ich' : ''}"><td>${p + 1}.</td><td>${q.t.emoji} ${q.n}</td><td><b>${q.k.punkte.toLocaleString('de-DE')}</b></td><td>${q.k.platt}</td><td>${q.k.siege}</td><td>${q.k.aufgaben || 0}</td><td>${q.k.raus ? 'raus' : '❤️'.repeat(q.k.leben)}</td></tr>`).join('') +
      `</table>${gold ? '<p>Für die Werkstatt: ' + gold + '</p>' : ''}<p>${best > rekord && best > 0 ? '🎉 Neuer Rekord: ' : 'Rekord: '}${Math.max(best, rekord).toLocaleString('de-DE')}</p><div class="mo-knoepfe"><button data-m="nochmal">Nochmal (Enter)</button><button data-m="menue">Menü (Esc)</button></div></div>`;
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) wahl(sp, b.dataset.m); }); document.body.appendChild(d);
  }
  function wahl(sp, was) { if (was === 'nochmal') sp.rennenStarten(); else sp.zumMenue(true); }
  window.addEventListener('keydown', (e) => { if (!document.getElementById('mo-karte')) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (e.code === 'Enter' || e.code === 'Space') wahl(R.spiel, 'nochmal'); else if (e.code === 'Escape') wahl(R.spiel, 'menue'); }, true);

  M.ui = { blase, felder, css: () => el, ereignisse, anzeigeBauen, anzeigeWeg, stil };
  let letzt = 0;
  huelle('zeichnen', function (alt) {
    const j = performance.now(), dt = this.pausiert ? 0 : Math.min(0.05, Math.max(0, (j - letzt) / 1000)); letzt = j;
    if (this.monsterWelt) M.welt.bild(this.monsterWelt, M.show, dt);
    if (M.show) { anzeige(M.show); if (this._monsterEnde > 0) { this._monsterEnde -= dt; if (this._monsterEnde <= 0) ergebnis(this); } }
    return alt();
  });
})();
