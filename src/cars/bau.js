// ============================================================
// Baukasten für Fahrzeuge aus einfachen Formen (Vertex-Farben, ein Mesh) – genutzt von Monstertrucks (src/monster/) und LKW (src/truck/).
// ============================================================
(function () {
  const R = window.Rennspiel;
  // ---------- Geometrie-Sammler ----------
  class Bau {
    constructor() { this.p = []; this.n = []; this.c = []; }
    /** Geometrie einfärben, drehen (x,y,z rad), skalieren, verschieben und anhängen. */
    add(geo, farbe, x, y, z, rx, ry, rz, sx, sy, sz) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = new THREE.Matrix4();
      m.compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
      g.applyMatrix4(m);
      const f = new THREE.Color(farbe), n = g.attributes.position.count;
      Array.prototype.push.apply(this.p, g.attributes.position.array); Array.prototype.push.apply(this.n, g.attributes.normal.array);
      for (let i = 0; i < n; i++) this.c.push(f.r, f.g, f.b);
      return this;
    }
    box(f, b, h, l, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(b, h, l), f, x, y, z, rx, ry, rz); }
    kugel(f, r, x, y, z, sx, sy, sz, rx) { return this.add(new THREE.SphereGeometry(r, 14, 10), f, x, y, z, rx || 0, 0, 0, sx, sy, sz); }
    kegel(f, r, h, x, y, z, rx, ry, rz, n) { return this.add(new THREE.ConeGeometry(r, h, n || 8), f, x, y, z, rx, ry, rz); }
    rohr(f, r, h, x, y, z, rx, ry, rz, n) { return this.add(new THREE.CylinderGeometry(r, r, h, n || 12), f, x, y, z, rx, ry, rz); }
    /** Paar links/rechts: fn(seite) mit seite = −1 / +1. */
    paar(fn) { fn(-1); fn(1); return this; }
    /** Flache Platte aus Punkten [[y,z],…] (Seitenansicht), Dicke d, bei x. */
    platte(f, pkt, d, x, rz) {
      const s = new THREE.Shape(); pkt.forEach((q, i) => (i ? s.lineTo(q[1], q[0]) : s.moveTo(q[1], q[0])));
      const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2);      // Form liegt danach in der y-z-Ebene (Formrichtung x → z)
      return this.add(g, f, x || 0, 0, 0, 0, 0, rz || 0);
    }
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.computeBoundingSphere(); return g;
    }
  }
  R.Bau = Bau;
})();
