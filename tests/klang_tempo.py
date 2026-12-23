#!/usr/bin/env python3
"""Ton passt zum Tempo, Fahrzeuge klingen verschieden (23.12.2026): in allen vier Spielen jedes wählbare Fahrzeug von 0 bis Höchsttempo und zurück; Ton-Drehzahl gegen Tacho-Nadel, Klangspektren paarweise."""
import base64, os, sys
import numpy as np
from playwright.sync_api import sync_playwright
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); fehl = 0
def pr(n, ok, d=''):
    global fehl; fehl += not ok; print('OK  ' if ok else 'FEHL', n, d)
JS = """async()=>{const R=Rennspiel,K=R.Klang,Z=R.cockpit,aus=[];const l=R.carCatalog.filter(a=>a.waehlbar!==false||/crossmaschine/.test(a.id));for(const a of l){const A=R.Audio,sr=32000,ctx=new OfflineAudioContext(1,sr*14,sr);Object.assign(A,{_stimmen:new Map(),_slots:[],_kiAktiv:0,_wellen:null,_wetterTon:{}});K.loops={};A._stummMotor=false;A.offlineStarten(ctx);A._master.gain.cancelScheduledValues(0);A._master.gain.value=.7;const p=R.MotorProfile.fuer(a);K.sofort=true;A.motorAnlegen(0,{spieler:true,auto:a});const vM=a.fahrwerte.vMax,sp=[];let mx=0;
for(let i=0;i<14*60;i++){const t=i/60;A._zeitTest=t;const v=vM*(t<9?Math.pow(t/9,.8):1-(t-9)/5*.8);const d={tempo:v,vMax:vM,gas:t<9?1:0,dt:1/60,untergrund:'strasse',tacho:Z.fuerTon(a,v,vM,{})};A.motorUpdate(0,d);const g=Z.getriebe(a,v,vM),m=A.motorInfo(0);if(i%6===0)sp.push([v/vM,g.anteil,m.rpm/(p.rpmMax*.95),g.gang,m.gang])}
const b=await ctx.startRendering(),f=b.getChannelData(0),u=new Uint8Array(f.buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));aus.push({id:a.id,name:p.name,frei:!!(p.k&&p.k.stufenlos),sp,b:btoa(s),probe:Object.keys(K.motoren).length})}return aus}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    for s in ('Autorennen', 'Motorrad', 'LKW', 'Monster'):
        q = b.new_page(viewport={'width': 320, 'height': 200}); q.set_default_timeout(280000); q.goto('file://' + os.path.abspath(os.path.join(W, s + '.html'))); q.wait_for_timeout(2000); q.evaluate("Rennspiel.spiel.laeuft=false"); L = q.evaluate(JS); T = {}
        for a in L:
            m = np.array(a['sp']); hoch = m[:90]; x = np.frombuffer(base64.b64decode(a['b']), '<f4'); X = np.abs(np.fft.rfft(x[32000 * 4:32000 * 9] * np.hanning(160000))) ** 2; F = np.fft.rfftfreq(160000, 1 / 32000); T[a['id']] = np.array([10 * np.log10(X[(F >= f) & (F < f * 1.26)].mean() + 1e-12) for f in 50 * 1.26 ** np.arange(22)]); T[a['id']] -= T[a['id']].mean()
            if a['frei']: ok = np.all(np.diff(hoch[12:, 2]) > -0.01); d = 'stufenlos steigend'
            else: g = (m[:, 0] > 0.12) & (np.abs(np.gradient(m[:, 3])) < 0.1); e = np.abs(m[g, 1] - m[g, 2]); ok = np.median(e) < 0.03 and np.percentile(e, 85) < 0.12; d = 'Abweichung zum Tacho: Mitte %.1f %%, Gänge gleich %.0f %%' % (100 * np.median(e), 100 * (m[:, 3] == m[:, 4]).mean())
            pr(f"{s} {a['id']} ({a['name']})", ok, f"{d}, RMS {20*np.log10(x.std()):.1f} dB")
        D = sorted((float(np.sqrt(((T[i] - T[j]) ** 2).mean())), i, j) for n, i in enumerate(T) for j in list(T)[n + 1:]); pr(s + ': alle klingen verschieden (Terz-Spektrum)', D[0][0] > 1.8, [(round(a, 1), i, j) for a, i, j in D[:3]]); q.close()
    b.close()
print('alle OK' if not fehl else f'{fehl} FEHL'); sys.exit(1 if fehl else 0)
