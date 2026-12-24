# 24.12.2026 KINDER-PRÜFUNG: Die anderen Tests fahren mit dem Autopiloten – der bremst nie falsch und lenkt sauber. Hier fährt ein „Kind“: Das Fahrzeug wird auf jeder Strecke
# überall hingesetzt (alle 110 m und vor JEDES Sonderteil: Looping, Röhre, Schlucht, Geländer, Wand, Halfpipe, Schanze, Kanone, Trampolin …), dann 5 s Unfug
# (nichts · Vollbremsung · rückwärts · hart links · hart rechts · Zickzack), danach will es weiterfahren. Regeln, die IMMER gelten:
#   hängt        nach dem Unfug kommt man in 35 s nicht 30 m weiter (Gas, zur Straße lenken, rückwärts, Hindernis umfahren, zuletzt Taste R)
#   gefangen     ein Sonderteil lässt einen länger als 20 s nicht los            daneben   ein Sonderteil lädt einen neben der Fahrbahn ab
#   kopfüber     länger als 14 s am Stück auf dem Kopf                         sprung    das Fahrzeug springt ohne Zurücksetzen mehr als 8 m in einem Bild
#   kaputt       Position/Tempo ist keine Zahl                                      Fehler    die Seite meldet einen Programmfehler
# Aufruf: python3 tests/kinder_test.py [Spiel|alle] [Strecke,Strecke|alle]
import os, sys, time
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(W + '/tests/stunttasten_test.py').read(); HILFE = src.split('HILFE = """')[1].split('"""')[0]
spiele = ['Autorennen', 'Motorrad', 'LKW', 'Monster'] if len(sys.argv) < 2 or sys.argv[1] == 'alle' else sys.argv[1].split(','); wahl = None if len(sys.argv) < 3 or sys.argv[2] == 'alle' else sys.argv[2].split(',')
AUTO = ['wiese', 'wald', 'wueste', 'alpen', 'fantasie', 'dino', 'formel1', 'mega', 'mond', 'unterwasser', 'regenbogenland']
KIND = """()=>{const S=Rennspiel.spiel,R=Rennspiel,UNFUG=['nichts','bremse','rueck','links','rechts','zickzack'];
 const drueck=(l)=>{const alt=T.an||[];alt.forEach(c=>l.indexOf(c)<0&&window.dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c,bubbles:true})));l.forEach(c=>alt.indexOf(c)<0&&window.dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c,bubbles:true})));T.an=l.slice()};
 const G='ArrowUp',B='ArrowDown',L='ArrowLeft',Re='ArrowRight';
 T.kindStart=(ort)=>{if(window.MONSTER)R.Monster.wahl=ort;S._s4Modus=ort==='autoarena'?{art:'arena'}:null;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:ort,stuntpark:ort==='stuntpark',runden:99,wetter:'klar',tageszeit:'tag',jahreszeit:'sommer',spass:true,zauber:true,schaden:false,loopings:'klassisch'}));if(S.strecke.id!==ort)throw new Error('falsche Strecke: '+S.strecke.id+' statt '+ort);T.bild(260);
  const st=S.strecke,sp=st.spline,E=[],an=(n,s)=>{if(typeof s==='number'&&isFinite(s))E.push([n,s])};const za=st.spass&&st.spass.zauber;
  (st.loopings||[]).forEach(l=>an('Looping',l.s));(st.schanzen||[]).forEach(l=>an('Schanze',l.s!==undefined?l.s:l.s0));if(za){za.magnet.forEach(m=>an('Röhre',m.s0));za.schluchten.forEach(m=>an('Schlucht',m.sT));za.schienen.forEach(m=>an(m.art,m.s0));if(za.pipe)an('Halfpipe',za.pipe.s0)}
  (st.spass&&st.spass.liste||[]).forEach(m=>an(m.art,m.s0));(st.kreuzungen||[]).forEach(m=>an('Kreuzung',m.s!==undefined?m.s:m.s0));
  const P=[];E.forEach(([n,s])=>UNFUG.forEach(u=>[['nah',14],['anlauf',70]].forEach(([w,d],j)=>{if(j===0||u==='nichts'||u==='bremse')P.push([n+' '+w,sp.wrapS(s-d),u,n==='Schanze'||n==='Looping'?32:26])})));
  let k=0;for(let s=60;s<st.laenge-20;s+=110){P.push(['Strecke',s,UNFUG[k%6],24]);P.push(['Strecke',s,UNFUG[(k+3)%6],24]);k++}
  if(R.Spass&&!T.gehoert){T.gehoert=true;const m=R.Spass.melden;R.Spass.melden=function(fz,e){T.erg=e;if(e==='teleport'||e==='gleitDaneben'||e==='gleitStart')T.erlaubt=true;return m.apply(this,arguments)}}
  T.P=P;return [P.length,E.map(e=>e[0]).join(',')]};
 T.kind=(von,bis)=>{const st=S.strecke,sp=st.spline,f=S.fahrzeuge[0],v=f.vehicle,aus=[],up=new THREE.Vector3(),halb=st.breite/2;
  const teil=()=>{const F=f.flug||{},z=F.z||{};return z.mag?'Röhre':f.looping&&(f.looping.aktiv||f.looping.fallen)?'Looping':F.gleit?'Schlucht':F.grind?'Geländer':F.pipe?'Halfpipe':F.aktiv?'Luft':''};
  for(let p=von;p<Math.min(bis,T.P.length);p++){const [n,s,u,v0]=T.P[p],mel=(art,x)=>aus.push([art,n,Math.round(s),u,x||'']);drueck([]);
   for(let j=0;j<900&&teil();j++)T.bild(1);S.zuruecksetzen(0);T.bild(1);const q=sp.punktBei(s);v.x=q.x;v.z=q.z;v.heading=R.headingAus(q.tx,q.tz);v.vLaengs=v0;v.vQuer=0;v.lenkung=0;if(S.rennen.verfolgungSetzen)S.rennen.verfolgungSetzen(0,q.x,q.z,s);
   let tN='',tZeit=0,kopf=0,ax=v.x,az=v.z,neu=false,schlecht=false;const zs=S.zuruecksetzen;S.zuruecksetzen=function(i){neu=true;return zs.apply(this,arguments)};
   const pruef=()=>{if(!isFinite(v.x+v.z+v.vLaengs+f.mesh.position.y)){mel('kaputt');return false}const t=teil();
     if(t){if(t===tN)tZeit++;else{tN=t;tZeit=1}if(tZeit===1200&&t!=='Halfpipe'){mel('gefangen',t);return false}}
     else{if(tN&&tN!=='Luft'&&!neu&&tZeit>20){const nq=sp.naechster(v.x,v.z,f.nah?f.nah.index:undefined).seitenabstand;if(Math.abs(nq)>halb+1)mel('daneben',tN+' → '+nq.toFixed(1)+' m')}tN='';tZeit=0}
     up.set(0,1,0).applyQuaternion(f.mesh.quaternion);if(up.y<-0.3)kopf++;else kopf=0;if(kopf===840){mel('kopfüber',t);return false}
     const d=Math.hypot(v.x-ax,v.z-az);if(d>8&&!neu&&!T.erlaubt)mel('sprung',d.toFixed(0)+' m '+(t||tN)+' q vorher '+sp.naechster(ax,az).seitenabstand.toFixed(1)+' s '+sp.naechster(ax,az).s.toFixed(0)+' → '+sp.naechster(v.x,v.z).s.toFixed(0)+' '+(T.erg||''));ax=v.x;az=v.z;neu=false;T.erlaubt=false;return true};
   for(let j=0;j<300;j++){drueck(u==='nichts'?[]:u==='bremse'?(v.vLaengs>0.5?[B]:[]):u==='rueck'?[B]:u==='links'?[G,L]:u==='rechts'?[G,Re]:[G,(j/25|0)%2?L:Re]);T.bild(1);if(!pruef()){schlecht=true;break}}
   if(!schlecht&&teil()&&teil()!=='Halfpipe'){drueck([]);let j=0;for(;j<900&&teil();j++){T.bild(1);if(!pruef()){schlecht=true;break}}if(!schlecht&&teil()){mel('gefangen','ohne Tasten: '+teil());schlecht=true}}
   if(!schlecht){let versuch=0,weg=0,steht=0,rueck=0,mx=v.x,mz=v.z,ok=false;for(let j=0;j<2100;j++){const nn=sp.naechster(v.x,v.z,f.nah?f.nah.index:undefined),zi=sp.punktBei(nn.s+14+Math.abs(v.vLaengs)*0.5),zq=[0,0.6,-0.6][versuch%3]*halb;let w=R.headingAus(zi.x+zi.nx*zq-v.x,zi.z+zi.nz*zq-v.z)-v.heading;w=Math.atan2(Math.sin(w),Math.cos(w));
      if(rueck>0){rueck--;drueck([B,w>0?L:Re])}else{const tst=[G];if(Math.abs(w)>0.06)tst.push(w>0?T.pl:T.mi);if(Math.abs(w)>0.9&&v.vLaengs>9)tst[0]=B;drueck(tst);if(Math.abs(v.vLaengs)<1&&!teil()){if(++steht>70){steht=0;rueck=95;versuch++;if(versuch===5)S.zuruecksetzen(0)}}else steht=0}
      const vx=v.x,vz=v.z;T.bild(1);if(!pruef()){schlecht=true;break}const dd=Math.hypot(v.x-vx,v.z-vz);if(dd<8)weg+=v.vLaengs>0?dd:0;if(weg>30&&Math.hypot(v.x-mx,v.z-mz)>12&&!teil()){ok=true;break}}
     if(!schlecht&&ok&&versuch>=5)T.nurR=(T.nurR||0)+1;
     if(!schlecht&&!ok){const nn=sp.naechster(v.x,v.z);mel('hängt','q '+nn.seitenabstand.toFixed(1)+' s '+nn.s.toFixed(0)+' v '+v.vLaengs.toFixed(1)+' '+teil())}}
   S.zuruecksetzen=zs}
  drueck([]);return aus};
 // Welche Taste dreht heading nach plus? (einmal ausprobieren)
 T.richtung=()=>{const v=S.fahrzeuge[0].vehicle;T.bild(1);v.vLaengs=15;const h=v.heading;drueck([G,L]);T.bild(25);let d=v.heading-h;d=Math.atan2(Math.sin(d),Math.cos(d));drueck([]);T.pl=d>0?L:Re;T.mi=d>0?Re:L;return d}}"""
gesamt = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    for n in spiele:
        q = b.new_page(viewport={'width': 640, 'height': 400}); q.set_default_timeout(900000); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200])); q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1200)
        q.evaluate("()=>Rennspiel.Grafik.waehlen('normal')"); q.evaluate(HILFE); q.evaluate(KIND)
        orte = wahl or {'Autorennen': AUTO + ['autoarena'], 'Motorrad': [o for o in AUTO if o != 'fantasie'] + ['stuntpark'], 'LKW': ['wiese', 'wald', 'wueste', 'alpen', 'dino'], 'Monster': ['monsterarena'] + AUTO}[n]
        for ort in orte:
            t = time.time(); F.clear(); a = q.evaluate("(o)=>T.kindStart(o)", ort); q.evaluate("()=>T.richtung()"); erg = []
            for v in range(0, a[0], 12): erg += q.evaluate("([a,b])=>T.kind(a,b)", [v, v + 12])
            gesamt += len(erg) + len(F); print(f'{"ok  " if not erg and not F else "FEHL"} {n} {ort}: {a[0]} Versuche, {len(erg)} Befunde, {time.time()-t:.0f} s  [{a[1][:120]}]', flush=True)
            for e in erg: print('      ', *e, flush=True)
            for e in set(F): print('       Fehler', e, flush=True)
        q.close()
    b.close()
print('ALLES GUT' if not gesamt else f'{gesamt} BEFUNDE'); raise SystemExit(1 if gesamt else 0)
