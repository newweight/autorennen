// ============================================================
// Motorrad (22.12.): Schilderpfosten von Wegweisern und Stunt-Tafeln sind fest wie im Autorennen (vorher fuhr man hindurch). Nur offline (online rechnet der Server ohne sie).
//   Die Pfosten von Werkstatt und Krankenstation bleiben frei, dort soll man einfach hineinfahren können.
// ============================================================
(function () {
  const R = window.Rennspiel; if (window.MOTORRAD !== true || !R || !R.Spiel) return;
  const alt = R.Spiel.prototype.rennenStarten, B = typeof THREE !== 'undefined' ? new THREE.Box3() : null;
  R.Spiel.prototype.rennenStarten = function () {
    const r = alt.apply(this, arguments), st = this.strecke; if (!st || !B || this.zustand !== 'rennen') return r;
    try {
      this.szene.updateMatrixWorld(true);
      this.szene.traverse((g) => { if (g.name !== 'Wegweiser' && g.name !== 'MotoS8') return; g.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh) return; B.setFromObject(o); const b = Math.max(B.max.x - B.min.x, B.max.z - B.min.z), h = B.max.y - B.min.y; if (b > 0.4 || h < 1) return;
        const x = (B.min.x + B.max.x) / 2, z = (B.min.z + B.max.z) / 2; if (B.min.y - st.hoeheAn(x, z) < 0.6) st.saeulen = (st.saeulen || []).concat({ x, z, r: 0.18, art: 'pfosten' }); }); });
    } catch (e) { console.error('Motorrad-Pfosten:', e); }
    return r;
  };
})();
