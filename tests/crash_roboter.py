#!/usr/bin/env python3
# Crash-Roboter (22.12.): fährt in allen Spielen gegen ALLES, was neben und auf der Strecke steht, und meldet Fehler.
#   A  Sichtbares ohne Kollision (steht im Fahrbereich, aber man fährt durch)   B  Aufprall auf jede Art Gegenstand: steckt das Auto drin? kommt man wieder weg?
#   C  Zäune in drei Winkeln   D  Tiere   E  wilde Fahrt mit Gegnern: Hänger, Überlappung, außerhalb des Zauns, Zahlenfehler
# Aufruf: python3 tests/crash_roboter.py [Spiel ...] [--strecke wiese,wald]     (braucht playwright)
import sys, json, os
from playwright.sync_api import sync_playwright
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
JS=r"""([spiel,st,auto])=>{
const S=Rennspiel.spiel,R=Rennspiel,D=1/60,T={spiel,st,auto,fehler:[],zahlen:{}};S.laeuft=false;S.renderer.render=()=>{};S.renderer.compile=()=>{};if(R.Grafik)R.Grafik.stufe='normal';
const F=(art,t)=>{T.fehler.push([art,t])};let z=12345;const rnd=()=>(z=(z*16807)%2147483647)/2147483647;
const start=(g,opt)=>{if(spiel==='Monster')R.Monster.wahl=st;S.rennenStarten(Object.assign({streckeId:st,gegner:g,modus:'solo',spielart:'rennen',schaden:false,zufall:false,polizei:false,tiere:false,wetter:'klar',jahreszeit:'sommer',windStaerke:0,runden:5,fahrhilfe:['aus','aus']},auto?{autoIds:[auto,auto]}:{},opt||{}));let n=0;while(!S.rennen.gasErlaubt&&n++<1500)S.physikSchritt(D)};
let ein={gas:0,bremse:0,lenkung:0};S.input.steuerung=()=>Object.assign({},ein);
start(0,{tageszeit:'nacht'});const s=S.strecke,f=S.fahrzeuge[0],v=f.vehicle,hl=v.daten.laenge/2,hb=v.daten.breite/2;
const stell=(x,zz,h,t)=>{v.setzen(x,zz,h);v.vLaengs=t;v._buschSperre=0;v.imFlug=false;v.imLooping=false;if(f.flug&&R.Schanzen)f.flug=R.Schanzen.zustand();if(f.looping&&R.Looping)f.looping=R.Looping.zustand();f.index=-1;f.nah=null;f.stehZeit=0;if(v.schalt)v.schalt=null;for(const k of ['looping','flug','kleber','anlauf'])if(f[k]&&f[k].aktiv!==undefined)f[k].aktiv=false;S._vorherAngleichen(f)};
const NA=(x,zz)=>S.strecke.abfrage?S.strecke.abfrage(x,zz,-1):S.strecke.spline.naechster(x,zz);const abst=(x,zz)=>{const r=v.richtung(),q=v.rechts(),a=(x-v.x)*r.x+(zz-v.z)*r.z,b=(x-v.x)*q.x+(zz-v.z)*q.z;const cx=Math.max(-hl,Math.min(hl,a)),cq=Math.max(-hb,Math.min(hb,b));return Math.abs(a)<hl&&Math.abs(b)<hb?-Math.min(hl-Math.abs(a),hb-Math.abs(b)):Math.hypot(a-cx,b-cq)};      // innen: negativ

const nan=()=>![v.x,v.z,v.y,v.heading,v.vLaengs,v.vQuer].every(isFinite);
// wieder wegkommen wie ein Kind: rückwärts mit Lenken, dann Gas mit Gegenlenken – vier Versuche
const weg=()=>{const x=v.x,zz=v.z;let m=0;for(let k=0;k<3;k++){const l=k%2?1:-1;for(const e of [{gas:0,bremse:1,lenkung:l},{gas:1,bremse:0,lenkung:-l}]){ein=e;for(let i=0;i<200;i++){S.physikSchritt(D);m=Math.max(m,Math.hypot(v.x-x,v.z-zz));if(m>4)return true}}}T.letzt=[v.x,v.z,v.heading,v.vLaengs].map(q=>+q.toFixed(2)).concat(+m.toFixed(1),v.untergrund);return false};
// ---- B Aufprall
const ziele=[];(s.pflanzenKollider||[]).forEach(k=>{if(k.art==='fest')ziele.push(['Baum/Fels '+k.name,k.x,k.z,k.r])});(s.saeulen||[]).forEach(k=>ziele.push(['Säule '+(k.art||'?'),k.x,k.z,k.r]));
const jeArt={};ziele.forEach(q=>(jeArt[q[0]]=jeArt[q[0]]||[]).push(q));let proben=0;
for(const art in jeArt){const l=jeArt[art],n=Math.min(l.length,/Baum/.test(art)?14:6);for(let j=0;j<n;j++){const q=l[Math.floor(j*l.length/n)];
  for(const modus of ['vorn','seite']){const a=rnd()*6.283,d=modus==='vorn'?hl+q[3]+9:hb+q[3]+0.25;const x=q[1]+Math.sin(a)*d,zz=q[2]+Math.cos(a)*d,nn=NA(x,zz);if(Math.abs(nn.seitenabstand)>s.grenzeBei(nn.s)-hb-0.6||ziele.some(k=>k!==q&&Math.hypot(k[1]-x,k[2]-zz)<k[3]+hl))continue;proben++;
    stell(x,zz,modus==='vorn'?a:a+Math.PI/2,modus==='vorn'?20:2);if(modus==='seite')v.vQuer=(((q[1]-x)*v.rechts().x+(q[2]-zz)*v.rechts().z)>0?1:-1)*9;let min=9,drin=0;ein={gas:modus==='vorn'?1:0,bremse:0,lenkung:0};for(let i=0;i<100;i++){S.physikSchritt(D);const ab=abst(q[1],q[2])-q[3];if(ab<min)min=ab;if(ab<-0.35)drin++}
    if(nan()){F('Zahlenfehler',art);break}if(drin>3)F('steckt drin',art+' '+modus+' tief '+(-min).toFixed(2)+' m');if(!weg()&&Math.hypot(v.x-q[1],v.z-q[2])<hl+q[3]+3)F('hängt fest',art+' '+modus+' bei '+Math.round(q[1])+','+Math.round(q[2])+' '+T.letzt)}}}
T.zahlen.proben=proben;T.zahlen.arten=Object.keys(jeArt).map(k=>k+'×'+jeArt[k].length);
// ---- C Zäune
let zaun=0;for(let k=0;k<24;k++){const ss=(k+0.5)/24*s.spline.laenge,p=s.spline.punktBei(ss);if((s.loopings||[]).some(l=>Math.abs(s.spline.differenzS(l.s,ss))<45)||(s.gabelungen||[]).some(g=>ss>g.s0-25&&ss<g.s1+25))continue;for(const sg of [-1,1])for(const w of [0.35,0.9,1.5]){const h=Math.atan2(-p.tx,-p.tz)-sg*w,g=s.grenzeBei(ss);const q=sg*Math.max(0,g-7);stell(p.x+p.nx*q,p.z+p.nz*q,h,24);zaun++;ein={gas:1,bremse:0,lenkung:0};let aus=0;for(let i=0;i<110;i++){S.physikSchritt(D);const n=NA(v.x,v.z);aus=Math.max(aus,Math.abs(n.seitenabstand)+Math.min(hl,hb)-s.grenzeBei(n.s))}
  if(nan()){F('Zahlenfehler','Zaun');continue}if(aus>0.8)F('durch den Zaun',Math.round(ss)+' m Seite '+sg+' Winkel '+w+' um '+aus.toFixed(1)+' m');if(!weg())F('hängt fest','Zaun bei '+Math.round(ss)+' m Seite '+sg+' Winkel '+w+' '+T.letzt)}}
T.zahlen.zaun=zaun;
// ---- A Sichtbares ohne Kollision
{const kol=ziele.map(q=>[q[1],q[2],q[3]]);(s.pflanzenKollider||[]).forEach(k=>kol.push([k.x,k.z,k.r]));(s.hindernisse||[]).forEach(h=>{if(h.x!==undefined)kol.push([h.x,h.z,(h.radius||h.laenge||3)+1]);const p=s.spline.punktBei(h.s||0);kol.push([p.x+p.nx*(h.seitenabstand||0),p.z+p.nz*(h.seitenabstand||0),(h.halbbreite||1)+3])});
 const M=new THREE.Matrix4(),B=new THREE.Box3(),P=new THREE.Vector3(),ohne={};const egal=/Boden|Strasse|Mittel|Rand|Wolke|Himmel|Wetter|Gras|gras|Blume|blume|Zaun|zaun|Leitplanke|schatten|Schatten|Bruecke|Senke|StartZiel|Muenz|Muenze|Wasser|Feuerwerk|Licht|Pfeil|Fahne|Zauberkristall|^Reh|^Baer|^Schrott-|^Monster_|MotoStunts|^Werkstatt$|^Krankenstation$|BusReihe|^Kisten/;
 const pr=(name,box,anz)=>{const x=(box.min.x+box.max.x)/2,zz=(box.min.z+box.max.z)/2,r=Math.max(box.max.x-box.min.x,box.max.z-box.min.z)/2;if(r>9)return;const y=s.hoeheAn(x,zz);if(box.max.y-y<0.5||box.min.y-y>0.9||box.max.y-box.min.y<0.45)return;const n=NA(x,zz);if(Math.abs(n.seitenabstand)>s.grenzeBei(n.s)-0.5)return;if(kol.some(k=>Math.hypot(k[0]-x,k[1]-zz)<k[2]+r+0.4))return;const o=ohne[name]=ohne[name]||[0,Math.round(x),Math.round(zz),+r.toFixed(1),Math.round(n.seitenabstand)];o[0]++};
 const auto=new Set(S.fahrzeuge.map(q=>q.mesh));const geh=(o,pfad)=>{if(!o.visible||auto.has(o)||o.isLight||o.isSprite||o.isPoints)return;const na=(o.name||pfad||'?');if(o.isInstancedMesh){if(!egal.test(na)){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const n=Math.min(o.count,4000);for(let i=0;i<n;i++){o.getMatrixAt(i,M);M.premultiply(o.matrixWorld);B.copy(o.geometry.boundingBox).applyMatrix4(M);pr(na,B)}}}else if(o.isMesh&&!egal.test(na)){B.setFromObject(o);if(!B.isEmpty())pr(na,B)}o.children.forEach(c=>geh(c,na))};S.szene.updateMatrixWorld(true);S.szene.children.forEach(o=>geh(o,''));
 const eigen=new Set(spiel==='Monster'?Object.keys((R.Monster.bahn&&R.Monster.bahn.netze)||{}):[]);for(const k in ohne)if(!eigen.has(k))F('sichtbar ohne Kollision',k+' ×'+ohne[k][0]+' z. B. bei '+ohne[k].slice(1,3)+' Radius '+ohne[k][3]+' Abstand Mitte '+ohne[k][4])}
// ---- D Tiere: jedes auftauchende Tier gezielt anfahren
if(R.Tiere){start(0,{tiere:true});const ti=S.tiere;let n=0,durch=0,stoss=0,arten={};if(ti){const f2=S.fahrzeuge[0],v2=f2.vehicle,hl2=v2.daten.laenge/2,hb2=v2.daten.breite/2;let ziel=null,drin=0,t0=0;S.autopilot(0,true);for(let i=0;i<60*200&&n<12;i++){
  if(!ziel){const t=ti.tiere.find(q=>{const l=ti.slots[q.slot];return l&&l.aktiv&&q.zustand!=='flieht'&&!q._da});if(t){S.autopilot(0,false);t._da=1;ziel=t;drin=0;t0=0;n++;arten[t.art]=1;const l=ti.slots[t.slot],p=s.spline.punktBei(t.s);const h=Math.atan2(-p.tx,-p.tz);v2.setzen(l.x+Math.sin(h)*14,l.z+Math.cos(h)*14,h);v2.vLaengs=20;f2.index=-1;f2.nah=null;S._vorherAngleichen(f2)}}
  if(ziel){const l=ti.slots[ziel.slot];if(!l||!l.aktiv||l.tier!==ziel||t0>2.5){if(drin>20)durch++;ziel=null;S.autopilot(0,true)}else{t0+=D;const w=Math.atan2(-(l.x-v2.x),-(l.z-v2.z)),dh=R.Vehicle.winkelDiff(w,v2.heading);ein={gas:1,bremse:0,lenkung:Math.max(-1,Math.min(1,-dh*4))};const r=v2.richtung(),q=v2.rechts(),a=(l.x-v2.x)*r.x+(l.z-v2.z)*r.z,b=(l.x-v2.x)*q.x+(l.z-v2.z)*q.z;if(Math.abs(a)<hl2-0.2&&Math.abs(b)<hb2-0.2)drin++;if(ziel.zustand==='flieht'&&!ziel._st){ziel._st=1;stoss++}}}
  S.physikSchritt(D)}if(durch)F('Tier im Auto',durch+' von '+n+' länger als 0,3 s')}T.zahlen.tiere=[n,stoss,Object.keys(arten).join()];S.autopilot(0,false)}
// ---- F Hindernisse auf der Straße
{start(0,{hindernisMenge:'viel'});const s2=S.strecke,f2=S.fahrzeuge[0],v2=f2.vehicle,je={};(s2.hindernisse||[]).forEach(h=>(je[h.typ]=je[h.typ]||[]).push(h));for(const t in je)je[t].slice(0,5).forEach(h=>{const g=(h.s0!==undefined?h.s0:h.s)-16,p=s2.spline.punktBei(g),q=h.seitenabstand||0;v2.setzen(p.x+p.nx*q,p.z+p.nz*q,Math.atan2(-p.tx,-p.tz));v2.vLaengs=22;f2.index=-1;f2.nah=null;S._vorherAngleichen(f2);let steht=0,la=0;for(let i=0;i<60*7;i++){const n=NA(v2.x,v2.z),pp=s2.spline.punktBei(n.s+12),w=Math.atan2(-(pp.x+pp.nx*q*0.5-v2.x),-(pp.z+pp.nz*q*0.5-v2.z)),dh=R.Vehicle.winkelDiff(w,v2.heading);ein={gas:steht>0.6?0:1,bremse:steht>0.6?1:0,lenkung:Math.max(-1,Math.min(1,-dh*3))};S.physikSchritt(D);if(Math.abs(v2.vLaengs)<0.7)steht+=D;else steht=Math.max(0,steht-D/2);la=Math.max(la,steht)}if(![v2.x,v2.z,v2.y,v2.vLaengs].every(isFinite))F('Zahlenfehler','Hindernis '+t);const n=NA(v2.x,v2.z);if(Math.hypot(v2.x-p.x,v2.z-p.z)<20&&la>4)F('hängt fest','Hindernis '+t+' bei '+Math.round(g)+' m')});T.zahlen.hindernisse=Object.keys(je).map(k=>k+'×'+je[k].length)}
// ---- E wilde Fahrt
{start(5,{tiere:true,schaden:spiel==='Autorennen'});const V=S.fahrzeuge.filter(q=>q.istSpieler||q.driver);let ueb=0,max=0,wo='',st0=0,stMax=0,l=0,g=1,b=0;const steht=V.map(()=>0),lang=V.map(()=>0);for(let i=0;i<60*110&&S.zustand==='rennen';i++){if(i%45===0){l=(rnd()*2-1)*(rnd()<.5?1:.3);b=rnd()<.12?1:0;g=b?0:1}ein={gas:g,bremse:b,lenkung:l};S.physikSchritt(D);
  V.forEach((q,j)=>{const w=q.vehicle;if(![w.x,w.z,w.y,w.heading,w.vLaengs].every(isFinite))F('Zahlenfehler','wilde Fahrt '+j);if(q.driver){steht[j]=Math.abs(w.vLaengs)<1?steht[j]+D:0;lang[j]=Math.max(lang[j],steht[j])}if(!w.imLooping&&!w.imFlug&&!q.ausgeschieden){const n0=NA(w.x,w.z),n1=S.strecke.abfrage?S.strecke.abfrage(w.x,w.z,q.index):n0,n=Math.abs(n1.seitenabstand)-S.strecke.grenzeBei(n1.s)<Math.abs(n0.seitenabstand)-S.strecke.grenzeBei(n0.s)?n1:n0,d=Math.abs(n.seitenabstand)-S.strecke.grenzeBei(n.s);if(d>max){max=d;wo=[j,Math.round(n.s),w.x.toFixed(0),w.z.toFixed(0),w.vLaengs.toFixed(1),'t'+(i/60).toFixed(1),(q.nah?Math.round(q.nah.s):'-')]}}});
  if(R.Kollisionen.eindringung&&i%6===0)for(let a=0;a<V.length;a++)for(let c=a+1;c<V.length;c++){const A=V[a].vehicle,C=V[c].vehicle;if(A.imLooping||C.imLooping||A.imFlug||C.imFlug)continue;if(Math.hypot(A.x-C.x,A.z-C.z)<Math.min(A.daten.breite,C.daten.breite)*0.7&&Math.abs((A.y||0)-(C.y||0))<1.5)ueb++}}
 if(ueb>3)F('Autos ineinander',ueb+' Messungen');if(max>0.6)F('außerhalb',max.toFixed(1)+' m hinter dem Zaun '+wo);lang.forEach((t,j)=>{if(t>9)F('Computer hängt','Nr '+j+' '+t.toFixed(0)+' s')})}
S.zumMenue&&S.zumMenue(true);return T}"""
AUTOS={'Autorennen':['multivan','mini-cooper'],'Motorrad':['crossmaschine'],'Monster':['monster-dino'],'LKW':['lkw-koffer','lkw-sattel']}
def main():
    sp=[a for a in sys.argv[1:] if not a.startswith('--') and a in AUTOS] or list(AUTOS); nur=None
    if '--strecke' in sys.argv: nur=sys.argv[sys.argv.index('--strecke')+1].split(',')
    schlecht=0
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS)
        for h in sp:
            q=b.new_page(); q.set_default_timeout(900000); js=[]; q.on('pageerror',lambda e:js.append(str(e)[:300])); q.goto('file://'+W+'/'+h+'.html'); q.wait_for_function('window.Rennspiel&&Rennspiel.spiel&&Rennspiel.spiel.menue',timeout=90000); q.wait_for_timeout(1500)
            l=q.evaluate("Rennspiel.trackCatalog.map(t=>t.id)")
            for st in l:
                if st in('monsterarena','mega') or (nur and st not in nur): continue
                for a in AUTOS[h][:1 if st!='wiese' else 2]:
                    try: r=q.evaluate(JS,[h,st,a])
                    except Exception as e: print('ABBRUCH',h,st,str(e)[:500],flush=True); schlecht+=1; q.reload(); q.wait_for_timeout(6000); continue
                    g={}
                    for art,t in r['fehler']: g.setdefault(art,[]).append(t)
                    print(('OK   ' if not g else 'FEHL ')+h,st,a,json.dumps(r['zahlen'],ensure_ascii=False),flush=True)
                    for art in g: print('     ',art,len(g[art]),'|',' ; '.join(g[art][:9]),flush=True); schlecht+=1
            if js: print('JS-FEHLER',h,js[:5]); schlecht+=1
            q.close()
        b.close()
    print('Auffälligkeiten:',schlecht); sys.exit(1 if schlecht else 0)
if __name__=='__main__': main()
