#!/usr/bin/env python3
"""Ruckelt die Zeitlupe? (23.12.2026) Künstliche Uhr mit 60 oder 120 Bildern/s, gemessen wird im Kamerabild: springt das Fahrzeug von Bild zu Bild?
   Kennzahl = Unruhe (zweite Differenz der Blickrichtung/Entfernung) geteilt durch Bewegung. 0 = völlig glatt.   python3 tests/zeitlupe_glatt.py"""
import os, sys
import numpy as np
from playwright.sync_api import sync_playwright
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); fehl = 0
VOR = """()=>{const S=Rennspiel.spiel,R=Rennspiel;S.laeuft=false;document.getElementById('ui').style.display='none';window._u=performance.now();performance.now=()=>window._u;S.renderer.render=()=>{window._kam=arguments};}"""
START = """(t)=>{const S=Rennspiel.spiel,R=Rennspiel;R.Grafik.stufe='normal';const e=Object.assign({},S.einstellungen,{gegner:1,modus:'solo',spielart:'rennen'});if(t)e.streckeId=t;S.rennenStarten(e);S.uhr.letzte=window._u;const o=S.renderer;o.render=(s,k)=>{if(k&&k.isPerspectiveCamera&&!window._erst)window._erst=k};window.bild=(ms)=>{window._u+=ms;window._erst=null;S._frameRumpf(window._u);return window._erst};for(let i=0;i<60*6;i++)bild(16.667);return S.zustand}"""
LIVE = """(fps)=>{const S=Rennspiel.spiel,f=S.fahrzeuge[0],v=f.vehicle,a=[];if(S.autopilot)S.autopilot(0,true);for(let i=0;i<240;i++)bild(16.667);S.spassGrosserSprung(0);const p=new THREE.Vector3(),q=new THREE.Quaternion();for(let i=0;i<fps*0.95;i++){const k=bild(1000/fps)||S.kameras[0].kamera;f.mesh.updateMatrixWorld(true);k.updateMatrixWorld(true);f.mesh.getWorldPosition(p);const w=p.clone();p.applyMatrix4(k.matrixWorldInverse.copy(k.matrixWorld).invert());a.push([p.x,p.y,p.z,w.x,w.y,w.z,k.position.x,k.position.y,k.position.z])}return a}"""
WDH = """(fps)=>{const S=Rennspiel.spiel,Z=Rennspiel.Zeitlupe;if(S.autopilot)S.autopilot(0,true);let s=7;const z=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let i=0;i<60*8;i++)bild(z()<0.12?34:15+z()*3.4);Z.moment(0,99,'Test');for(let i=0;i<150;i++)bild(z()<0.12?34:15+z()*3.4);if(!Z.starten(S))return null;const a=[],p=new THREE.Vector3(),f=S.fahrzeuge[0];for(let i=0;i<fps*5;i++){const k=bild(1000/fps);if(!Z.stand().V)break;const c=Z.stand().V.k;f.mesh.updateMatrixWorld(true);c.updateMatrixWorld(true);f.mesh.getWorldPosition(p);const w=p.clone();p.applyMatrix4(c.matrixWorldInverse.copy(c.matrixWorld).invert());a.push([p.x,p.y,p.z,w.x,w.y,w.z,c.position.x,c.position.y,c.position.z])}Z.beenden(S);return a}"""
def unruhe(a, sp):
    x = np.array(a)[:, sp]; v = np.linalg.norm(np.diff(x, axis=0), axis=1); d2 = np.linalg.norm(np.diff(x, 2, axis=0), axis=1); return float(np.percentile(d2, 95) / (np.median(v) + 1e-6)), float(np.percentile(d2, 95) * 1000)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for s, t in [x for x in (('Autorennen', 'wiese'), ('Motorrad', 'wiese'), ('LKW', 'wiese'), ('Monster', 'wiese')) if len(sys.argv) < 2 or x[0] in sys.argv[1:]]:
        for art, js in (('live', LIVE), ('Wiederholung', WDH)) if s in ('Autorennen','Motorrad') else (('Wiederholung', WDH),):
            for fps in (60, 120):
                q = b.new_page(viewport={'width': 320, 'height': 200}); q.set_default_timeout(280000); q.on('pageerror', lambda e: print('E', str(e)[:200])); q.goto('file://' + os.path.abspath(os.path.join(W, s + '.html'))); q.wait_for_timeout(1500); q.evaluate(VOR); q.evaluate(START, t); a = q.evaluate(js, fps); q.close()
                if not a or len(a) < 30: print('FEHL', s, art, fps, 'keine Bilder', a and len(a)); fehl += 1; continue
                ka, wo = unruhe(a, slice(0, 3)), unruhe(a, slice(3, 6)); weg = np.linalg.norm(np.diff(np.array(a)[:, 3:6], axis=0), axis=1).sum(); ok = ka[1] < 45 * (60 / fps) ** 2 and (wo[0] < 0.25 or weg < 3); fehl += not ok
                print('OK  ' if ok else 'FEHL', f'{s} {art} {fps} fps: im Kamerabild {ka[1]:.0f} mm Zucken je Bild, Fahrzeugbahn {wo[0]*100:.0f} % ungleichmäßig, {len(a)} Bilder, Weg {np.linalg.norm(np.diff(np.array(a)[:,3:6],axis=0),axis=1).sum():.0f} m')
    b.close()
print('alle OK' if not fehl else f'{fehl} FEHL'); sys.exit(1 if fehl else 0)
