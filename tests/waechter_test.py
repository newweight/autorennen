# 24.12.2026 WÄCHTER – Regeln, die immer gelten müssen (Plan: PRUEFPLAN.md). Jeder von den Kindern gemeldete Fehler wird hier zur Regel.
#   zaun       kein Fahrzeug kommt durch einen Zaun, den man sieht (jede Strecke, drei Winkel, vorwärts und rückwärts)       fest     kein Fahrzeug fährt durch ein anderes – auch nicht durch eines in Reparatur
#   pfosten    kein Schild, kein Mast, kein Pfahl steht auf der Fahrbahn
#   tunnel     im Tunnel springt jede Außenansicht ins Fahrzeug, danach kommt die gewählte zurück
#   looping    nur links hinein: wer rechts anfährt, wird vom Trichter hinübergeschoben und ist nie neben dem Band in der Luft
#   werkstatt  das in der Werkstatt gebaute Auto ist das Auto im Rennen (jeder Reiter, jeder Fahrer, jeder Modus)                 film     Zeitlupe zeigt die Ladung von damals und fährt im Looping mit
# Aufruf: python3 tests/waechter_test.py [regel,regel|alle] [Bilderordner]
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = None if len(sys.argv) < 2 or sys.argv[1] == 'alle' else sys.argv[1].split(','); B = sys.argv[2] if len(sys.argv) > 2 else '/tmp'; schlecht = 0
HILFE = open(W + '/tests/stunttasten_test.py').read().split('HILFE = """')[1].split('"""')[0]
def ok(b, t, i=''):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True)
def seite(b, n, w=1000, h=600):
    q = b.new_page(viewport={'width': w, 'height': h}); q.set_default_timeout(500000); q.F = []; q.on('pageerror', lambda e: q.F.append(str(e)[:200])); q.on('console', lambda m: q.F.append(m.text[:200]) if m.type == 'error' else 0)
    q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1200); q.evaluate("()=>{Rennspiel.Grafik.waehlen('normal');if(Rennspiel.Heute)Rennspiel.Heute.pause=true}"); q.evaluate(HILFE); return q
TASTE = "const d=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true}));"
ZAUN = "(ort)=>{const R=Rennspiel,S=R.spiel;if(window.MONSTER)R.Monster.wahl=ort;S._s4Modus=ort==='autoarena'?{art:'arena'}:null;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:ort,stuntpark:ort==='stuntpark',runden:99,wetter:'klar',spass:true,zauber:true,schaden:false}));T.bild(260);const st=S.strecke,sp=st.spline,f=S.fahrzeuge[0],v=f.vehicle,aus=[];" + TASTE + """
 const Z=[];S.szene.traverse(o=>{if(o.name==='Zaunlatten'&&o.geometry){const a=o.geometry.attributes.position,m=o.matrixWorld,w=new THREE.Vector3();for(let i=0;i<a.count;i+=6){w.fromBufferAttribute(a,i).applyMatrix4(m);const x=w.x,z=w.z;w.fromBufferAttribute(a,i+1).applyMatrix4(m);Z.push([x,z,w.x,w.z])}}});
 const G=new Map();Z.forEach(s=>{const k=Math.floor((s[0]+s[2])/24)+','+Math.floor((s[1]+s[3])/24);(G.get(k)||G.set(k,[]).get(k)).push(s)});const D=(p,q,r,t,u,w)=>(r-p)*(w-q)-(t-q)*(u-p);
 const kreuzt=(ax,az,bx,bz)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=G.get((Math.floor(bx/12)+i)+','+(Math.floor(bz/12)+j));if(l)for(const s of l)if(D(ax,az,bx,bz,s[0],s[1])*D(ax,az,bx,bz,s[2],s[3])<0&&D(s[0],s[1],s[2],s[3],ax,az)*D(s[0],s[1],s[2],s[3],bx,bz)<0)return true}return false};let n=0;
 const kr=(st.kreuzungen||[]).length>0;for(let s=20;s<st.laenge-10;s+=kr?16:80)for(const sg of [-1,1])for(const [w,t,rw] of [[0.45,40,0],[1.35,24,0],[1.35,-7,1]]){const p=sp.punktBei(s);d('keyup','ArrowUp');d('keyup','ArrowDown');S.zuruecksetzen(0);T.bild(1);v.x=p.x;v.z=p.z;v.heading=R.headingAus(p.tx*Math.cos(w)+p.nx*sg*Math.sin(w),p.tz*Math.cos(w)+p.nz*sg*Math.sin(w));v.vLaengs=t;v.vQuer=0;if(S.rennen.verfolgungSetzen)S.rennen.verfolgungSetzen(0,p.x,p.z,s);d('keydown',rw?'ArrowDown':'ArrowUp');n++;T.bild(1);let ax=v.x,az=v.z;
  for(let i=0;i<200;i++){if(i===110&&!rw)d('keydown',sg>0?'ArrowRight':'ArrowLeft');T.bild(1);if(Math.hypot(v.x-ax,v.z-az)<5&&kreuzt(ax,az,v.x,v.z)){const q=sp.naechster(v.x,v.z);aus.push([Math.round(s),w,sg,'bei '+Math.round(q.s)+' q '+q.seitenabstand.toFixed(1)]);break}ax=v.x;az=v.z}d('keyup','ArrowRight');d('keyup','ArrowLeft')}
 d('keyup','ArrowUp');d('keyup','ArrowDown');return {ist:st.id,latten:Z.length,n,zahl:aus.length,aus:aus.slice(0,6)}}"""
FEST = "(art)=>{const R=Rennspiel,S=R.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'zwei',gegner:3,streckeId:'wald',runden:9,wetter:'klar',spass:false,zauber:false}));T.bild(330);" + TASTE + """
 const sp=S.strecke.spline,A=S.fahrzeuge[0],Z=S.fahrzeuge[1],v=A.vehicle,V=Z.vehicle,p=sp.punktBei(300);V.x=p.x;V.z=p.z;V.heading=R.headingAus(p.tx,p.tz);V.vLaengs=6;if(art==='reparatur'){V.lkw.heil=0.05;R.LKW.Werkstatt.rufen(V.lkw)}
 const ueber=()=>{let t=-9;const box=(u)=>{const r=u.richtung(),q=u.rechts(),L=u.daten.laenge/2,B=u.daten.breite/2;return [[r,L],[q,B],u]};const a=box(v),b=box(V);let min=1e9;[[a[0][0],0],[a[1][0],0],[b[0][0],0],[b[1][0],0]].forEach(([n])=>{const pr=(k)=>Math.abs(k[0][0].x*n.x+k[0][0].z*n.z)*k[0][1]+Math.abs(k[1][0].x*n.x+k[1][0].z*n.z)*k[1][1];const ab=Math.abs((v.x-V.x)*n.x+(v.z-V.z)*n.z);min=Math.min(min,pr(a)+pr(b)-ab)});return min};
 let max=-9;const tief=[];for(let r=0;r<3;r++){const s=sp.punktBei(sp.naechster(V.x,V.z).s-26),n=sp.naechster(V.x,V.z);v.x=s.x+s.nx*n.seitenabstand;v.z=s.z+s.nz*n.seitenabstand;v.heading=R.headingAus(V.x-v.x,V.z-v.z);v.vLaengs=22;d('keydown','ArrowUp');d('keydown','KeyW');for(let i=0;i<260;i++){T.bild(1);max=Math.max(max,ueber())}}
 d('keyup','ArrowUp');d('keyup','KeyW');return {drin:+max.toFixed(2),q:+sp.naechster(V.x,V.z).seitenabstand.toFixed(1),rep:V.lkw&&V.lkw.rep}}"""
ROEHRE = "(ort)=>{const R=Rennspiel,S=R.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:1,streckeId:ort,runden:9,wetter:'klar',spass:true,zauber:true,schaden:false}));T.bild(260);const st=S.strecke,sp=st.spline,m=st.spass&&st.spass.zauber&&st.spass.zauber.magnet[0];if(!m)return null;" + TASTE + """
 const f=S.fahrzeuge,A=f[0].vehicle,B=f[1].vehicle;[[A,-24,34],[B,-8,14]].forEach(([v,d,t],i)=>{const p=sp.punktBei(m.s0+d);v.x=p.x;v.z=p.z;v.heading=R.headingAus(p.tx,p.tz);v.vLaengs=t;v.vQuer=0;f[i].index=-1;if(S.rennen.verfolgungSetzen)S.rennen.verfolgungSetzen(i,p.x,p.z,m.s0+d)});d('keydown','ArrowUp');
 const ueber=()=>{let t=-9;const box=(u)=>{const r=u.richtung(),q=u.rechts(),L=u.daten.laenge/2,B=u.daten.breite/2;return [[r,L],[q,B],u]};const a=box(A),b=box(B);let min=1e9;[[a[0][0],0],[a[1][0],0],[b[0][0],0],[b[1][0],0]].forEach(([n])=>{const pr=(k)=>Math.abs(k[0][0].x*n.x+k[0][0].z*n.z)*k[0][1]+Math.abs(k[1][0].x*n.x+k[1][0].z*n.z)*k[1][1];const ab=Math.abs((A.x-B.x)*n.x+(A.z-B.z)*n.z);min=Math.min(min,pr(a)+pr(b)-ab)});return min};
 let beide=0,tief=-9,vor=0;for(let i=0;i<420;i++){T.bild(1);if(A.imMagnet&&B.imMagnet){beide++;tief=Math.max(tief,ueber())}const a=sp.naechster(A.x,A.z).s,b=sp.naechster(B.x,B.z).s;if(A.imMagnet&&B.imMagnet&&sp.differenzS(a,b)>0)vor++}d('keyup','ArrowUp');return {beide,tief:+tief.toFixed(2),vor,laenge:+((A.daten.laenge+B.daten.laenge)/2).toFixed(1),v:+A.vLaengs.toFixed(0)}}"""
# schirm: über jeder Schlucht öffnet der Schirm – rollend und mitten im Sprung      glas: durch die Glaswand unter Wasser kommt niemand
SCHIRM = """(ort)=>{const R=Rennspiel,S=R.spiel;S._s4Modus=null;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:ort,runden:9,wetter:'klar',spass:true,zauber:true,schaden:false}));T.bild(260);const st=S.strecke,sp=st.spline,f=S.fahrzeuge[0],v=f.vehicle,aus=[];""" + TASTE + """
  for(const e of st.spass.zauber.schluchten)for(const q of [0,5,-6])for(const w of [60])for(const t of [25,45,62,75])for(const taste of ['','sprung'])for(const vor of (taste?[4,14,26]:[0])){d('keyup','ArrowUp');S.zuruecksetzen(0);T.bild(1);const p=sp.punktBei(e.sT-w);v.x=p.x+p.nx*q;v.z=p.z+p.nz*q;v.heading=R.headingAus(p.tx,p.tz);v.vLaengs=t;if(S.rennen.verfolgungSetzen)S.rennen.verfolgungSetzen(0,p.x,p.z,e.sT-w);d('keydown','ArrowUp');let gl=0,ohne=0,flug=0,gedr=false;for(let i=0;i<900;i++){T.bild(1);const a=sp.differenzS(sp.naechster(v.x,v.z).s,e.sT);if(taste&&!gedr&&a>-vor){gedr=true;if(R.Krass&&window.MOTORRAD){S._krass.fz[0].sperre=0;R.Krass.tu(S,0,'sprung')}else if(f.flug&&!f.flug.aktiv){f.flug.aktiv=true;f.flug.vy=6;f.flug.y=v.y;f.flug.t=0;v.imFlug=true}}if(a>e.sL-e.sT+8)break;if(a>2&&a<e.sL-e.sT-2){if(f.flug&&f.flug.gleit)gl++;else{ohne++;if(f.flug&&f.flug.aktiv)flug++}}}aus.push([q,taste+vor,t,gl,ohne,flug])}
 return aus.filter(a=>a[4]>2)}"""
GLAS = """()=>{const R=Rennspiel,S=R.spiel;S._s4Modus=null;if(window.MONSTER)R.Monster.wahl='unterwasser';S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:'unterwasser',runden:9,wetter:'klar',spass:true,zauber:true,schaden:false}));T.bild(260);const st=S.strecke,sp=st.spline,f=S.fahrzeuge[0],v=f.vehicle;let max=0,n=0;""" + TASTE + """
 for(const g of st.katalog.glasTunnel)for(let s=g.s0+5;s<g.s1-5;s+=45)for(const sg of [-1,1])for(const [w,t] of [[0.5,40],[1.4,25]]){d('keyup','ArrowUp');S.zuruecksetzen(0);T.bild(1);const p=sp.punktBei(s);v.x=p.x;v.z=p.z;v.heading=R.headingAus(p.tx*Math.cos(w)+p.nx*sg*Math.sin(w),p.tz*Math.cos(w)+p.nz*sg*Math.sin(w));v.vLaengs=t;if(S.rennen.verfolgungSetzen)S.rennen.verfolgungSetzen(0,p.x,p.z,s);d('keydown','ArrowUp');n++;for(let i=0;i<110;i++){T.bild(1);const q=sp.naechster(v.x,v.z);if(q.s>g.s0&&q.s<g.s1)max=Math.max(max,Math.abs(q.seitenabstand))}}d('keyup','ArrowUp');return {ist:st.id,n,max:+max.toFixed(1)}}"""
# tunnel: in jedem Tunnel springt jede Außenansicht ins Fahrzeug und danach auf die gewählte zurück; C im Tunnel wählt die Ansicht für danach
TUNNEL = """([ort,modus])=>{const R=Rennspiel,S=R.spiel;S._s4Modus=null;if(window.MONSTER)R.Monster.wahl=ort;try{localStorage.removeItem('spiel.kamera.v1')}catch(e){}S.rennenStarten(Object.assign({},S.einstellungen,{modus:modus||'solo',gegner:0,streckeId:ort,runden:9,wetter:'klar',spass:false,zauber:false,schaden:false}));S.spassGrosserSprung=()=>{};T.bild(260);
 const st=S.strecke,sp=st.spline,M=R.config.kamera.modi,K=S.kameras,L=st.tunnel.concat((st.katalog&&st.katalog.glasTunnel)||[]),aus=[],wege=[];const hin=(s)=>{S.fahrzeuge.slice(0,K.length).forEach((f,i)=>{const v=f.vehicle,p=sp.punktBei(s);v.x=p.x+p.nx*(i*3-1);v.z=p.z+p.nz*(i*3-1);v.heading=R.headingAus(p.tx,p.tz);v.vLaengs=25;v.vQuer=0;f.index=-1;if(S.rennen.verfolgungSetzen)S.rennen.verfolgungSetzen(i,p.x,p.z,s)});T.bild(2)};const wahl=(k,m)=>{k._tunAlt=undefined;k.modusIndex=M.indexOf(m);k._gemerkt=true;k._motoStart=true;k._erstesMal=true};
 for(const t of L)for(const m of ['verfolger','weit','oben','cockpit']){hin(t.s0-60);K.forEach(k=>wahl(k,m));T.bild(3);const vor=K.map(k=>k.modus);hin(t.s0+4);const ein=K.map(k=>k.modus);hin((t.s0+t.s1)/2);const mitte=K.map(k=>k.modus),innen=K.map((k,i)=>R.innen.aktiv(S,i));hin(t.s1+1);const kante=K.map(k=>k.modus);let nachS=t.s1+40;hin(nachS);let nach=K.map(k=>k.modus);const bt=st.daten&&st.daten.baumtunnel;const naechster=(m==='oben'&&bt&&nachS>bt.von-90&&nachS<bt.bis+12)||L.some(u=>u!==t&&u.s0>t.s1&&u.s0-nachS<92);
  const gut=vor.every(x=>x===m)&&ein.every(x=>x==='cockpit')&&mitte.every(x=>x==='cockpit')&&innen.every(x=>x)&&kante.every(x=>x==='cockpit')&&(naechster||nach.every(x=>x===m));wege.push(m);if(!gut)aus.push([Math.round(t.s0),m,vor,ein,mitte,innen,kante,nach,naechster])}
 const t=L[L.length-1];hin(t.s0-60);K.forEach(k=>wahl(k,'verfolger'));T.bild(2);hin((t.s0+t.s1)/2);K.forEach(k=>k.naechsterModus());K.forEach(k=>k.naechsterModus());T.bild(3);const c1=K.map(k=>k.modus);hin(t.s1+45);const c2=K.map(k=>k.modus);
 return {ist:st.id,tunnel:L.length,n:wege.length,aus,c1,c2}}"""
LOOP = "([q0,taste])=>{const R=Rennspiel,S=R.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:'fantasie',runden:9,wetter:'klar',spass:false,zauber:false,schaden:false,loopings:'klassisch'}));T.bild(260);" + TASTE + """
 const st=S.strecke,sp=st.spline,f=S.fahrzeuge[0],v=f.vehicle,L=st.loopings[0],p=sp.punktBei(L.s-75);S.zuruecksetzen(0);T.bild(1);v.x=p.x+p.nx*q0;v.z=p.z+p.nz*q0;v.heading=R.headingAus(p.tx,p.tz);v.vLaengs=36;if(S.rennen.verfolgungSetzen)S.rennen.verfolgungSetzen(0,v.x,v.z,L.s-75);d('keydown','ArrowUp');let an=false;
 let drin=false,neben=0,bild=null,raus=false;for(let i=0;i<60*9;i++){T.bild(1,i===95);if(taste&&!an&&sp.naechster(v.x,v.z).s>L.s-46){an=true;d('keydown',taste)}if(f.looping.aktiv){drin=true;const w=f.looping.winkel,q=f.mesh.position,b=R.Looping.bahn?R.Looping.bahn(st,L,w,0):null;if(w>0.15&&w<6.1){const m=R.Looping.bandQ?R.Looping.bandQ(L,w):-L.seitenVersatz/2+L.seitenVersatz*w/6.2832;const pt=sp.punktBei(L.s+L.radius*Math.sin(w)+L.versatz*w/6.2832);const qq=(q.x-pt.x)*pt.nx+(q.z-pt.z)*pt.nz;neben=Math.max(neben,Math.abs(qq-m)-L.bandHalb)}}else if(drin){raus=true;break}}
 d('keyup','ArrowUp');if(taste)d('keyup',taste);T.bild(20);const n=sp.naechster(v.x,v.z);return {drin,raus,neben:+neben.toFixed(2),q:+n.seitenabstand.toFixed(1)}}"""
LOOK = """()=>{const R=Rennspiel,S=R.spiel,P=R.Pimp,aus=[];const id=R.carCatalog.waehlbare()[2].id,g=window.MOTORRAD||window.LKW?'auspuff':'heck',t=P.TEILE[g][0].id;
 const fall=(name,bau,start,wer,soll)=>{localStorage.removeItem(((R.config.garage||{}).speicherSchluessel||'rennspiel.garage.v1')+'.pimp');P._speichern({});bau();S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:3,streckeId:'wald',runden:2,wetter:'klar',autoIds:[id,id],fahrer:[wer||'Jonas','Emmy'],spielart:'rennen'},start));T.bild(10);let k=0;S.fahrzeuge[0].mesh.traverse(o=>{if(o.name==='pimpTeil')k++});aus.push([name,k>0===(soll!==false),k]);S.pokal=null};
 fall('Alles frei → Rennen',()=>P.setzen('Jonas',id,'frei',{lack:'rot',[g]:t}),{});fall('Verdienen (gekauft) → Rennen',()=>{const q={Jonas:{b:{[g+':'+t]:1},l:{}}};P._speichern(q);P.setzen('Jonas',id,'verdient',{lack:'rot',[g]:t})},{});fall('Verdienen (nur anprobiert, nicht gekauft)',()=>P.setzen('Jonas',id,'verdient',{lack:'rot',[g]:t}),{},'Jonas',false);fall('Alles frei → Letzter fliegt raus',()=>P.setzen('Jonas',id,'frei',{lack:'rot',[g]:t}),{spielart:'elimination'});
 fall('Anderer Fahrer',()=>P.setzen('Jonas',id,'frei',{lack:'rot',[g]:t}),{},'Opa');fall('erst Verdienen, dann Alles frei',()=>{P.setzen('Jonas',id,'verdient',{lack:'blau'});P.setzen('Jonas',id,'frei',{lack:'rot',[g]:t})},{});fall('bewusst auf neu gestellt',()=>{P.setzen('Opa',id,'frei',{lack:'rot',[g]:t});P.setzen('Jonas',id,'frei',{})},{},'Jonas',false);return aus}"""
FILM = "([spiel])=>{const R=Rennspiel,S=R.spiel,Z=R.Zeitlupe;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:spiel==='LKW'?'wiese':'fantasie',runden:9,wetter:'klar',spass:false,zauber:false,schaden:false,autoIds:[spiel==='LKW'?'lkw-holz':S.einstellungen.autoIds[0],S.einstellungen.autoIds[1]]}));S.autopilot(0,true);" + """
 const f=S.fahrzeuge[0];let t0=null;for(let i=0;i<60*70;i++){T.bild(1);if(spiel==='LKW'?i===900:(f.looping.aktiv&&f.looping.winkel>2.6)){t0=Z.stand().A.t;break}}if(t0===null)return 'kein Looping';T.bild(300);const A=Z.stand().A;if(spiel==='LKW'){f.vehicle.lkw.fr.n=0;f.mesh.userData.frachtZeigen(0);T.bild(5)}
 A.mom.length=0;A.mom.push({t:t0,nr:0,p:50,text:'Test',art:'sprung'});Z.starten(S);const V=Z.stand().V;V.t=t0;V.uhr=performance.now();T.bild(1,true);let fr=null;f.mesh.traverse(o=>{if(o.name==='fracht')fr=o.visible&&o.geometry.drawRange.count>0});const r=new THREE.Vector3(0,0,1).applyQuaternion(f.mesh.quaternion),k=V.k.position.clone().sub(f.mesh.position),up=new THREE.Vector3(0,1,0).applyQuaternion(f.mesh.quaternion);return {fracht:fr,hinten:+k.dot(r).toFixed(1),oben:+k.dot(up).toFixed(1),abstand:+k.length().toFixed(1)}}"""
# Schnitt durch ALLE Körper der Szene in 1 m Höhe: Was dabei auf der Fahrbahn liegt und kein gewolltes Hindernis/Spielgerät ist, ist ein Fehler (z. B. ein Schilderpfosten).
PFOSTEN = r"""(ort)=>{const R=Rennspiel,S=R.spiel;if(window.MONSTER)R.Monster.wahl=ort;S._s4Modus=ort==='autoarena'?{art:'arena'}:null;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:ort,stuntpark:ort==='stuntpark',runden:9,wetter:'klar',spass:true,zauber:true,schaden:false}));T.bild(20);
 const st=S.strecke,sp=st.spline,m=new Map();S.szene.updateMatrixWorld(true);const autos=new Set(S.fahrzeuge.map(f=>f.mesh));const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),M=new THREE.Matrix4(),I=new THREE.Matrix4();
 const Q=new Map();const nah=(x,z)=>{const k=Math.round(x)+','+Math.round(z);if(!Q.has(k))Q.set(k,sp.naechster(x,z));return Q.get(k)};
 S.szene.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;for(let q=o;q;q=q.parent){if(autos.has(q)||q.visible===false||q.isCamera)return}
  const g=o.geometry,p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,inst=o.isInstancedMesh?o.count:1;if(n*inst>3e6)return;const namen=[];for(let q=o;q&&namen.length<4;q=q.parent)if(q.name)namen.push(q.name);const nm=namen.join('<')||'?'+n;
  if(!g.boundingSphere)g.computeBoundingSphere();
  for(let j=0;j<inst;j++){M.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(j,I);M.multiply(I)}
   for(let i=0;i<n;i+=3){const v=[a,b,c].map((w,k)=>w.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(M));
    for(let k=0;k<3;k++){const u=v[k],w=v[(k+1)%3];if(Math.abs(u.x)>1500)continue;const h0=st.hoeheAn?nahH(u.x,u.z):0;const hu=u.y-h0-1,hw=w.y-h0-1;if(hu*hw>=0)continue;const t=hu/(hu-hw),x=u.x+(w.x-u.x)*t,z=u.z+(w.z-u.z)*t;const e=nah(x,z);const p0=sp.punktBei(e.s),qq=(x-p0.x)*p0.nx+(z-p0.z)*p0.nz,halb=(st.breiteBei?st.breiteBei(e.s):st.breite)/2;if(Math.abs(qq)<halb-0.05&&Math.hypot(x-p0.x,z-p0.z)<halb+2){const key=nm;const l=m.get(key)||m.set(key,new Map()).get(key);const c0=Math.round(e.s/2)*2+'/'+Math.round(qq);l.set(c0,(l.get(c0)||0)+1)}}}}});
 function nahH(x,z){return st.hoeheAn(x,z)}
 const E=/Magnet|Muenzen|Zauberkristall|Sonne|TorScheiben|ToreRinge|Wrack|Hindernisteile|Boden|Strasse|Boeschung|Ueberfuehrung|Bruecke|Gabeldeko|Looping|Schienen|Schlund|Lava|SchanzenKeile|MotoStunts|BusReihe|Kisten|MonsterBahn|Spass(Flaechen|Kugeln)|Wolkenpuffs|Halfpipe(Banken|Schild|Balken)|Tunnel/;let hp=0;S.szene.traverse(o=>{if(o.name==='HalfpipePfosten')hp++});
 return {ist:st.id,halfpipe:hp,aus:[...m].filter(([k])=>!E.test(k)).map(([k,l])=>[k,l.size,[...l.keys()].slice(0,6).join(' ')])}}"""
# cockpit: Zustand steht in der Anzeige UND im Instrument; Gas dreht die Hand, Bremse zieht den Hebel; beim Sturz kein altes Cockpit; hängende Versteck-Klassen werden gelöst
COCKPIT = r"""(id)=>{const R=Rennspiel,S=R.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:1,streckeId:'alpen',runden:2,wetter:'regen',autoIds:[id,id]}));T.bild(240);"""+TASTE+r"""
 const s=()=>R.innen.stand(0),g=()=>s().W.griffe.rechts,mess=()=>[+g().dreh.rotation.x.toFixed(2),+g().hebel.rotation.y.toFixed(2)],sicht=()=>{const e=document.querySelector('.moto-zustand'),r=e.getBoundingClientRect();return getComputedStyle(e).visibility==='visible'&&r.width>20&&r.top>=0};
 d('keydown','ArrowUp');for(let i=0;i<60;i++)T.bild(1,true);const gas=mess();d('keyup','ArrowUp');for(let i=0;i<25;i++)T.bild(1,true);const los=mess();d('keydown','ArrowDown');for(let i=0;i<25;i++)T.bild(1,true);const br=mess();d('keyup','ArrowDown');
 document.documentElement.classList.add('s4-foto');document.body.classList.add('zl-an');T.bild(2,true);const da=sicht();const key=s().anz.k;
 const z=S.fahrzeuge[0].motoZ;let sturz=null;if(z){const alt=z.purzel;z.purzel=Object.assign({},alt||{},{aktiv:true});sturz=[R.innen.sturz(S,0),R.innen.aktiv(S,0),R.rueckspiegel.sichtbar(S,0)];z.purzel=alt}
 return {gas,los,br,da,key,sturz,fehler:R.innen.fehler}}"""
STRECKEN = {'Autorennen': ['wiese', 'wald', 'alpen', 'fantasie', 'dino', 'formel1', 'mond', 'unterwasser', 'regenbogenland', 'autoarena'], 'LKW': ['wiese', 'wald', 'alpen', 'dino'], 'Motorrad': ['wald', 'alpen', 'stuntpark'], 'Monster': ['wiese', 'fantasie']}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']); will = lambda r: R is None or r in R
    if will('looping'):
        q = seite(b, 'Autorennen')
        for q0, t in ((0, None), (5.5, None), (5.5, 'ArrowRight'), (-5.5, None), (-5.5, 'ArrowLeft'), (3, 'ArrowRight')):
            r = q.evaluate(LOOP, [q0, t]); ok(r['drin'] and r['raus'] and r['neben'] < 0.1 and abs(r['q']) < 7.5, f'looping: Anfahrt {q0} m, Taste {t} → sauber auf dem Band und wieder heraus', r); q.wait_for_timeout(150); q.screenshot(path=B + f'/wa_loop_{q0}_{t}.png')
        ok(not q.F, 'looping: keine Fehler', q.F[:3]); q.close()
    if will('fest'):
        q = seite(b, 'LKW'); r = q.evaluate(FEST, 'reparatur'); ok(r['drin'] < 0.35, 'fest: LKW in Reparatur ist fest und steht am Rand', r); r = q.evaluate(FEST, 'normal'); ok(r['drin'] < 0.35, 'fest: LKW gegen LKW', r); ok(not q.F, 'fest: keine Fehler', q.F[:3]); q.close()
        for n, o in (('Autorennen', 'wald'), ('Autorennen', 'alpen'), ('Motorrad', 'wald')):
            q = seite(b, n); r = q.evaluate(ROEHRE, o); ok(r and r['beide'] > 60 and r['tief'] < 0.35 and r['v'] > 5, f'fest: in der Magnet-Röhre fährt man nicht durch den Vordermann ({n} {o})', r); ok(not q.F, 'fest: keine Fehler', q.F[:3]); q.close()
        for n in ('Autorennen', 'Motorrad', 'Monster'):
            q = seite(b, n)
            if n == 'Monster': q.evaluate("()=>{Rennspiel.Monster.wahl='wald'}")
            r = q.evaluate(FEST, 'normal'); ok(r['drin'] < 0.35, 'fest: ' + n, r); q.close()
    if will('werkstatt'):
        for n in ('Autorennen', 'Motorrad', 'LKW'):
            q = seite(b, n); r = q.evaluate(LOOK); ok(all(x[1] for x in r), f'werkstatt: {n} – gebautes Fahrzeug fährt im Rennen', r); ok(not q.F, 'werkstatt: keine Fehler', q.F[:3]); q.close()
    if will('film'):
        for n in ('LKW', 'Autorennen'):
            q = seite(b, n); r = q.evaluate(FILM, [n]); q.wait_for_timeout(200); q.screenshot(path=B + f'/wa_film_{n}.png'); ok(isinstance(r, dict) and (r['fracht'] is True if n == 'LKW' else r['hinten'] > 5 and 1 < r['oben'] < 4), 'film: ' + ('Ladung liegt in der Wiederholung drauf' if n == 'LKW' else 'Kamera fährt im Looping mit'), r); ok(not q.F, 'film: keine Fehler', q.F[:3]); q.close()
    if will('tunnel'):
        for n, l in (('Autorennen', (('wald', 'solo'), ('dino', 'solo'), ('unterwasser', 'solo'), ('wald', 'zwei'))), ('LKW', (('wald', 'solo'),)), ('Motorrad', (('wald', 'solo'),)), ('Monster', (('wald', 'solo'),))):
            q = seite(b, n, 900, 500)
            for o, m in l: r = q.evaluate(TUNNEL, [o, m]); ok(r['ist'] == o and r['tunnel'] > 0 and not r['aus'] and all(x == 'cockpit' for x in r['c1']) and all(x == 'weit' for x in r['c2']), f'tunnel: {n} {o} {m} – im Tunnel im Fahrzeug, danach wieder die gewählte Ansicht', r)
            if n == 'Autorennen':
                r = q.evaluate("""()=>{const R=Rennspiel,S=R.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:0,streckeId:'wald',runden:9,wetter:'klar',spass:false}));T.bild(260);const st=S.strecke,t=st.tunnel[0],p=st.spline.punktBei((t.s0+t.s1)/2),k=S.kameras[0],M=R.config.kamera.modi,v=S.fahrzeuge[0].vehicle;v.x=p.x;v.z=p.z;v.heading=R.headingAus(p.tx,p.tz);S.fahrzeuge[0].index=-1;const a=[];for(const m of ['cockpit','verfolger']){k._tunAlt=undefined;k._gemerkt=true;k.modusIndex=M.indexOf(m);T.bild(3);const vor=[k.modus,k._tunAlt];const an=R.SpassFoto.aufschalten(S);k.update(0.016);const im=k.modus;R.SpassFoto.abschalten();T.bild(3);a.push([an,vor,im,[k.modus,k._tunAlt]])}return a}""")
                ok(all(x[0] and x[2] == 'verfolger' and x[1] == x[3] for x in r), 'tunnel: Fotomodus im Tunnel zeigt das Auto von außen, danach alles wie vorher', r)
            ok(not q.F, 'tunnel: keine Fehler', q.F[:3]); q.close()
    if will('schirm'):
        for n, l in (('Autorennen', ('mond', 'wald')), ('Motorrad', ('mond',))):
            q = seite(b, n, 400, 260)
            for o in l: r = q.evaluate(SCHIRM, o); ok(not r, f'schirm: {n} {o} – öffnet immer, auch im Sprung', r[:5])
            ok(not q.F, 'schirm: keine Fehler', q.F[:3]); q.close()
    if will('glas'):
        for n in ('Autorennen', 'Motorrad', 'Monster'):
            q = seite(b, n, 700, 400); r = q.evaluate(GLAS); ok(r['ist'] == 'unterwasser' and r['max'] < 12.6, f'glas: {n} – die Glaswand (13 m) hält', r); q.evaluate("()=>T.bild(3,true)"); q.wait_for_timeout(150); q.screenshot(path=f'{B}/wa_glas_{n}.png'); q.close()
    if will('cockpit'):
        q = seite(b, 'Motorrad', 800, 500)
        for i in ('crossmaschine', 'superbike', 'roller', 'chopper', 'quad'):
            r = q.evaluate(COCKPIT, i); ok(r['gas'][0] > 0.55 and abs(r['los'][0]) < 0.1 and r['br'][1] < -0.25 and r['da'] and '|100|100' in r['key'] and r['sturz'] == [True, False, False] and not r['fehler'], 'cockpit: ' + i + ' – Zustand da, Hand dreht Gas, Hebel zieht, kein altes Cockpit beim Sturz', r)
        ok(not q.F, 'cockpit: keine Fehler', q.F[:3]); q.close()
    if will('pfosten'):
        for n, l in STRECKEN.items():
            q = seite(b, n, 400, 260)
            for o in l: r = q.evaluate(PFOSTEN, o); ok(not r['aus'] and r['ist'] == o, f'pfosten: {n} {o} – Schilder stehen neben der Fahrbahn', r)
            q.close()
    if will('zaun'):
        for n, l in STRECKEN.items():
            q = seite(b, n, 500, 320)
            for o in l: r = q.evaluate(ZAUN, o); ok(r['zahl'] == 0 and r['ist'] == o, f"zaun: {n} {o} – {r['n']} Versuche, {r['latten']} Zaunstücke", r['aus'])
            q.close()
    b.close()
print('ALLES GUT' if not schlecht else f'{schlecht} FEHLER'); raise SystemExit(1 if schlecht else 0)
