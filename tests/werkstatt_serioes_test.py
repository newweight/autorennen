# Tuning-Werkstatt (24.12.2026): jedes Teil an jedem Fahrzeug anbauen und wieder abnehmen (nichts bleibt zurück), Rennen mit vollem Umbau, Klang, PS, Erstattung, Monster Show unverändert.
# Aufruf: python3 tests/werkstatt_serioes_test.py
import os
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t, i=''):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True)
ALLE = """()=>{const R=Rennspiel,P=R.Pimp,S=R.spiel,aus=[];S.laeuft=false;const F=['krone','muetze','hasenohren','propeller','donut','engel','fuchs'];
 const zahl=(m)=>{let n=0,h='';m.updateMatrixWorld(true);m.traverse(o=>{n++;h+=[o.position.x,o.position.y,o.position.z,o.scale.x].map(v=>v.toFixed(4))+(o.geometry?o.geometry.uuid:'')+(o.material&&o.material.uuid||'')});return n+'|'+h};let teile=0,leer=[];
 for(const a of R.carCatalog.waehlbare()){const m=R.carBuilder.bauen(a),vor=zahl(m);const probe=(l,n)=>{const v=m.children.length;let k=0;const g=P.anbauen(m,a,l,{renderer:S.renderer,fahrer:'Jonas'});m.traverse(o=>{if(o.name==='pimpTeil')k++});const B=new THREE.Box3().setFromObject(m);if(!isFinite(B.min.y)||isNaN(B.max.x))aus.push(a.id+' '+n+': NaN');g.update(1);g.weg();if(zahl(m)!==vor)aus.push(a.id+' '+n+': bleibt etwas zurück');teile++;return k};
  for(const [g] of P.GRUPPEN)for(const t of P.TEILE[g]){const k=probe({[g]:t.id},g+':'+t.id);if(k===0&&/^(rad|grill|front|seite|heck|auspuff|dach|led|spass|daempfer|bremse)$/.test(g)&&a.karosserie!=='formel'&&!(a.karosserie==='cabrio'&&g==='dach'))leer.push(a.id+' '+g+':'+t.id)}
  P.LOOKS.forEach(x=>probe(x.l,x.name));}
 return {teile,aus:aus.slice(0,8),leer:leer.slice(0,12),n:leer.length,quatsch:P.GRUPPEN.filter(([g])=>g!=='spass').flatMap(([g])=>P.TEILE[g].map(t=>t.id)).filter(x=>F.includes(x)),looks:P.LOOKS.length,gruppen:P.GRUPPEN.length}}"""
# Heute.pause: sonst hält je nach Zufall die Polizei das Auto an (gewollt), und es steht am Ende der Messung
RENNEN = """()=>{if(Rennspiel.Heute)Rennspiel.Heute.pause=true;const R=Rennspiel,P=R.Pimp,S=R.spiel,id=R.carCatalog.waehlbare()[1].id,l=P.LOOKS[0].l;S.laeuft=false;P.setzen(S.einstellungen.fahrer[0],id,'frei',Object.assign({t:{motor:5}},l));S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:2,streckeId:'wald',autoIds:[id,id]}));S.autopilot(0,true);let n=performance.now();performance.now=()=>n;const e=S.renderer.render;for(let i=0;i<900;i++){S.renderer.render=i%300===299?e:()=>{};S.uhr.letzte=n;n+=1000/60;S._frameRumpf(n)}
 const f=S.fahrzeuge[0],b=new THREE.Box3();let tief=9;f.mesh.traverse(o=>{if(o.name==='rad'){b.setFromObject(o,true);tief=Math.min(tief,b.min.y-S.strecke.hoeheAn((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2,f.index))}});return {pimp:!!f.pimp,klang:!!(f.pimp&&f.pimp.auspuffKlang),tuning:f.tuning&&f.tuning.motor,alt:!!f.mesh.getObjectByName('tuningTeile'),v:f.vehicle.vLaengs,tief}}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    for n in ('Autorennen', 'LKW', 'Motorrad', 'Monster'):
        q = b.new_page(); q.set_default_timeout(400000); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200])); q.on('console', lambda m: F.append(m.text[:300]) if m.type == 'error' else 0)
        q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1200); q.evaluate("()=>Rennspiel.Grafik.waehlen('normal')")
        if n == 'Monster': ok(q.evaluate("()=>!Rennspiel.Pimp.SERIOES&&Rennspiel.Pimp.TEILE.dach.some(t=>t.id==='hasenohren')&&Rennspiel.Pimp.LOOKS.some(l=>l.name==='Einhorn')"), 'Monster Show: bunte Werkstatt wie vorher'); q.close(); continue
        r = q.evaluate(ALLE); ok(not r['aus'], f"{n}: {r['teile']} Umbauten, nach dem Abnehmen alles wie vorher", r['aus']); ok(r['n'] == 0, f'{n}: jedes Teil ist zu sehen', r['leer']); ok(not r['quatsch'], f"{n}: keine Quatsch-Teile mehr außer Spaß ({r['gruppen']} Gruppen, {r['looks']} fertige Looks)")
        r = q.evaluate(RENNEN); ok(r['pimp'] and r['klang'] and r['tuning'] == 5 and not r['alt'] and r['v'] > 3, f'{n}: Rennen mit vollem Umbau', r); ok(abs(r['tief']) < 0.12, f'{n}: Räder stehen auf der Straße', round(r['tief'], 3))
        r = q.evaluate("()=>{const R=Rennspiel,P=R.Pimp;const o=P.laden();o.Test={b:{'dach:krone':1,'spur:feuer':1,'lack:rot':1},l:{}};P._speichern(o);const v=R.Garage.konto('Test'),n=P.alteTeileErstatten('Test');return [n,R.Garage.konto('Test')-v,P.besitzt('Test','lack','rot'),P.alteTeileErstatten('Test')]}"); ok(r[0] == 110 and r[1] == 110 and r[2] and r[3] == 0, f'{n}: alte gekaufte Teile werden einmal erstattet', r)
        r = q.evaluate("()=>{const s=Rennspiel.spiel;s.szeneAbbauen&&s.zumMenue&&s.zumMenue();const m=s.menue;m.garageOeffnen();const w=Rennspiel.Pimp.offen;w.tu('gruppe:tuning');const a=w.ui.querySelector('.wk-tune').textContent;w.tu('gruppe:auspuff');const g=[...w.ui.querySelectorAll('.wk-gruppen button')],l=g[g.length-1].getBoundingClientRect(),k=w.ui.querySelector('.wk-gruppen').getBoundingClientRect();w.zu();return [a,l.bottom<=k.bottom+1]}"); ok('PS' in r[0], f'{n}: PS stehen im Tuning', r[0][:30]); ok(r[1], f'{n}: alle Gruppen ohne Scrollen sichtbar')
        ok(not F, f'{n}: keine Fehler', F[:2]); q.close()
    b.close()
print('ALLES GUT' if not schlecht else f'{schlecht} FEHLER'); raise SystemExit(1 if schlecht else 0)
