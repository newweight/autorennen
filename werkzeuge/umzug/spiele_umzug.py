#!/usr/bin/env python3
"""Spiele-Umzug Mini -> M2 Max (25.12.2026). Nur 127.0.0.1, liest und schreibt keine Dateien.
  sender     (Mini, Ports 8481-8484 = Adressen :10000-:10003): nimmt die Spielstaende aus dem Browser mit und leitet auf den M2 Max weiter
  empfaenger (M2 Max, Port 8480, unter /mitnahme jeder Adresse): legt sie dort ab. Alte Adresse /mitnehmen = alle vier Adressen nacheinander."""
import http.server, json, os, sys, threading
ALT = os.environ.get('UMZUG_ALT', 'https://mac-mini-von-sebastian.tail39c1c2.ts.net:{}')
NEU = os.environ.get('UMZUG_NEU', 'https://m2-max-beta1.tail39c1c2.ts.net:{}')
PORTS = [int(x) for x in os.environ.get('UMZUG_PORTS', '10000,10001,10002,10003').split(',')]
KOPF = '''<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spiele ziehen um</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#14213a;color:#fff;font:600 22px/1.4 system-ui,sans-serif;text-align:center}main{padding:24px;max-width:640px}button,a.k{display:block;width:100%%;box-sizing:border-box;margin:14px 0;padding:20px;border:0;border-radius:18px;font:700 22px system-ui;cursor:pointer;color:#14213a;background:#ffd54a;text-decoration:none}button.z{background:#dfe7f5}p{font-weight:400}</style><main id="m">🚚 Einen Moment, dein Spiel ist umgezogen …</main><script>
const m=document.getElementById('m'),zeig=(h)=>{m.innerHTML=h};
const b64=(u)=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'')};
const von64=(t)=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const strom=async(u,S)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
'''
SENDER = KOPF + '''const NEU=%s,KETTE=%s;(async()=>{
 const kette=/^\\/mitnehmen\\/?$/.test(location.pathname),ziel=kette?KETTE:location.pathname+location.search+location.hash;
 const weiter=()=>location.replace(kette?KETTE:NEU+ziel);
 try{ if(navigator.serviceWorker){for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister()} }catch(e){}
 try{ const d={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);d[k]=localStorage.getItem(k)}
  if(!Object.keys(d).length)return weiter();
  const roh=new TextEncoder().encode(JSON.stringify({d,ziel}));
  const t=typeof CompressionStream==='function'?'g'+b64(await strom(roh,new CompressionStream('gzip'))):'r'+b64(roh);
  if(t.length>1500000){zeig('Die Spielstände sind zu groß zum Mitnehmen.<p>Sie bleiben hier gespeichert.</p><button onclick="weiter_()">Trotzdem weiter</button>');window.weiter_=weiter;return}
  location.replace(NEU+'/mitnahme#'+t);
 }catch(e){weiter()}
})();</script></html>'''
EMPF = KOPF + '''const ALT=%s,ENDE=%s,F='umzug.vom.mini';(async()=>{
 const t=location.hash.slice(1);history.replaceState(null,'',location.pathname);
 let p;try{ if(new URL(document.referrer).origin!==ALT[location.port])throw 0;
  const u=von64(t.slice(1));p=JSON.parse(new TextDecoder().decode(t[0]==='g'?await strom(u,new DecompressionStream('gzip')):u));
 }catch(e){return location.replace('/')}
 const z=String(p.ziel||'/'),erlaubt=Object.values(ALT).concat(ENDE).some(a=>z===a||z.startsWith(a+'/'));
 const weiter=()=>location.replace(erlaubt||(z[0]==='/'&&z[1]!=='/'&&z[1]!=='\\\\')?z:'/');
 if(localStorage.getItem(F))return weiter();
 const d=p.d||{},ks=Object.keys(d).filter(k=>typeof d[k]==='string'),streit=ks.filter(k=>localStorage.getItem(k)!==null&&localStorage.getItem(k)!==d[k]);
 const nimm=(alt)=>{const vor={};try{for(const k of ks){const h=localStorage.getItem(k);if(h!==null&&!alt)continue;if(h===d[k])continue;vor[k]=h;localStorage.setItem(k,d[k])}
   const s={};for(const k in vor)if(vor[k]!==null)s[k]=vor[k];localStorage.setItem(F,JSON.stringify({zeit:Date.now(),anzahl:ks.length,ersetzt:s}));weiter();
  }catch(e){for(const k in vor){if(vor[k]===null)localStorage.removeItem(k);else try{localStorage.setItem(k,vor[k])}catch(f){}}zeig('Die Spielstände haben nicht gepasst.<p>Es wurde nichts verändert.</p><button id="w">Weiter zum Spiel</button>');document.getElementById('w').onclick=weiter}};
 if(!streit.length)return nimm(false);
 zeig('Hier gibt es schon neue Spielstände.<p>Welche willst du behalten?</p><button id="a">🏆 Die alten vom Mini nehmen</button><button id="n" class="z">✨ Die neuen von hier behalten</button>');
 document.getElementById('a').onclick=()=>nimm(true);document.getElementById('n').onclick=()=>nimm(false);
})();</script></html>'''
SW = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll())c.navigate(c.url)})()));"

def dienst(port, seite, sender):
    class H(http.server.BaseHTTPRequestHandler):
        server_version = 'Umzug'; sys_version = ''; timeout = 20
        def aus(self, code, typ, text):
            b = text.encode(); self.send_response(code)
            for k, v in (('Content-Type', typ + '; charset=utf-8'), ('Content-Length', str(len(b))), ('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff'), ('X-Frame-Options', 'DENY'), ('Referrer-Policy', 'origin')): self.send_header(k, v)
            self.end_headers()
            if self.command != 'HEAD': self.wfile.write(b)
        def do_GET(self):
            if sender and self.headers.get('Service-Worker') == 'script': return self.aus(200, 'text/javascript', SW)
            if sender and 'text/html' not in self.headers.get('Accept', '') and self.headers.get('Sec-Fetch-Mode') != 'navigate': return self.aus(410, 'text/plain', 'Die Spiele sind auf den M2 Max umgezogen')
            self.aus(200, 'text/html', seite)
        do_HEAD = do_GET
        def do_POST(self): self.aus(410, 'text/plain', 'Die Spiele sind auf den M2 Max umgezogen')
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), H); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()

def main(art, basis):
    ende = NEU.format(PORTS[2])
    if art == 'sender':
        for i, p in enumerate(PORTS):
            kette = ALT.format(PORTS[i + 1]) + '/mitnehmen' if i + 1 < len(PORTS) else ende + '/?alle'
            dienst(basis + i, SENDER % (json.dumps(NEU.format(p)), json.dumps(kette)), True)
    elif art == 'empfaenger':
        alt = {str(p): ALT.format(p) for p in PORTS}
        dienst(basis, EMPF % (json.dumps(alt), json.dumps(ende)), False)
    else: sys.exit('sender oder empfaenger')
    threading.Event().wait()

if __name__ == '__main__': main(sys.argv[1], int(sys.argv[2]))
