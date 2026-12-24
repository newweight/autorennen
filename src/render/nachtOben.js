// ============================================================
// Ansicht „von oben“ bei Nacht (24.12.2026): Fahrzeuge – vor allem Motorräder – waren kaum zu sehen.
//   Lichtfleck  weicher heller Fleck mit farbigem Rand unter jedem Fahrzeug, nur für Kameras in der Ansicht „oben“ (eigene Ebene 13)
//   Mondlicht   heller, wenn alle Ansichten von oben sind (nur Stärke, kein neues Licht)
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || typeof THREE === 'undefined' || !R.dach || typeof R.dach.frame !== 'function') return;
  const EBENE = 13; let tex = null, geo = null;
  const textur = () => { if (tex) return tex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 4, 64, 64, 63); v.addColorStop(0, 'rgba(255,255,255,.75)'); v.addColorStop(0.55, 'rgba(255,255,255,.4)'); v.addColorStop(0.8, 'rgba(255,255,255,.75)'); v.addColorStop(0.88, 'rgba(255,255,255,.7)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); return (tex = new THREE.CanvasTexture(c)); };
  function fleck(f) {
    if (!geo) { geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2); }
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textur(), color: new THREE.Color(f.auto && f.auto.farbe !== undefined ? f.auto.farbe : 0xffffff).lerp(new THREE.Color(0xffffff), 0.45), transparent: true, opacity: 0.75, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.name = 'nachtOben'; m.layers.set(EBENE); m.renderOrder = 3; return m;
  }
  const df = R.dach.frame;
  R.dach.frame = function (sp) {
    const r = df.apply(this, arguments);
    try {
      const nacht = !!(sp.tageszeitDaten && sp.tageszeitDaten.echteScheinwerfer) && sp.zustand !== 'menue', K = sp.kameras || [], an = nacht && K.some((k) => k.modus === 'oben');
      K.forEach((k) => { if (nacht && k.modus === 'oben') k.kamera.layers.enable(EBENE); else k.kamera.layers.disable(EBENE); }); sp._nachtOben = an && K.every((k) => k.modus === 'oben') ? 2.6 : 1;
      if (an) sp.fahrzeuge.forEach((f) => { if (!f.mesh) return; let m = f._nachtFleck; if (!m || m.parent !== sp.szene) { m = f._nachtFleck = fleck(f); sp.szene.add(m); (sp._nachtFlecken = sp._nachtFlecken || []).push(m); } const v = f.vehicle, D = v.daten || {}, l = (D.laenge || 2.2) + 2.2; m.scale.set(Math.max(l * 0.75, (D.breite || 1) + 2), 1, l); m.position.set(f.mesh.position.x, f.mesh.position.y + 0.09, f.mesh.position.z); m.rotation.copy(f.mesh.rotation); m.visible = !f.ausgeschieden && f.mesh.visible; });
      else if (sp._nachtFlecken) weg(sp);
    } catch (e) { if (!R._nachtObenFehler) { R._nachtObenFehler = 1; console.error('Nacht von oben:', e); } }
    return r;
  };
  function weg(sp) { (sp._nachtFlecken || []).forEach((m) => { if (m.parent) m.parent.remove(m); m.material.dispose(); }); sp._nachtFlecken = null; }
  const ab = R.Spiel.prototype.szeneAbbauen; if (ab) R.Spiel.prototype.szeneAbbauen = function () { weg(this); this._nachtOben = 1; return ab.apply(this, arguments); };
})();
