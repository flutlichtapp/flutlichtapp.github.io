// Start ohne Internet (1.2.187): Die Seite kommt aus der Kopie des Service Workers – und die Firebase-Bibliothek
// und die Schriften auch. Vorher hing das am Zwischenspeicher des Browsers: War er geleert, stand dort nur
// „Browser blockiert die App“. Zwei kleine Server (Seite, Bibliothek), danach werden beide abgeschaltet.
// node tools/tests/t_kabine187.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const {sdk}=require('./realfb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const w=ms=>new Promise(r=>setTimeout(r,ms));
const ROOT=path.join(__dirname,'..','..'),HTML=path.resolve(process.argv[2]||path.join(ROOT,'index.html')),SW=process.env.SW||path.join(ROOT,'sw.js'),FONTS=path.join(ROOT,'fonts'),L=sdk();
const P1=8321,P2=8322,CDN='http://localhost:'+P2,to=s=>s.split('https://www.gstatic.com').join(CDN);
const type=f=>/\.js$/.test(f)?'text/javascript':/\.css$/.test(f)?'text/css':/\.woff2$/.test(f)?'font/woff2':/\.webmanifest$/.test(f)?'application/manifest+json':'text/html; charset=utf-8';
const log=[];
const site=http.createServer((q,r)=>{const f=q.url.split('?')[0];log.push('Seite '+f);const h={'cache-control':'no-store'};
  if(f==='/'||f==='/index.html'){r.writeHead(200,{...h,'content-type':type('x')});return r.end(to(fs.readFileSync(HTML,'utf8')).replace('<head>',"<head><script>localStorage.setItem('fcf_fb_config',JSON.stringify({apiKey:'test',databaseURL:'https://flutlicht-test-default-rtdb.europe-west1.firebasedatabase.app',projectId:'flutlicht-test',appId:'1:1:web:1'}));</script>"));}
  if(f==='/sw.js'){r.writeHead(200,{...h,'content-type':type('.js')});return r.end(to(fs.readFileSync(SW,'utf8')));}
  const p=path.join(FONTS,path.basename(f));if(f.startsWith('/fonts/')&&fs.existsSync(p)){r.writeHead(200,{...h,'content-type':type(f)});return r.end(fs.readFileSync(p));}
  r.writeHead(404,h);r.end();});
const cdn=http.createServer((q,r)=>{const p=path.join(L.dir,path.basename(q.url.split('?')[0]));log.push('Bibliothek '+path.basename(q.url));if(!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':type('.js'),'cache-control':'no-store','access-control-allow-origin':'*'});r.end(fs.readFileSync(p));});
const up=(s,p)=>new Promise(r=>s.listen(p,r)),down=s=>new Promise(r=>{s.closeAllConnections();s.close(r);});
(async()=>{await up(site,P1);await up(cdn,P2);const b=await chromium.launch();const c=await b.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,locale:'de-DE',timezoneId:'Europe/Berlin'});
 await c.route(u=>!/^localhost$/.test(u.hostname),r=>r.abort());
 let p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+P1+'/',{waitUntil:'load'});ok(await p.evaluate(()=>typeof firebase==='object'&&!window._fbBlocked),'mit Netz: die Seite startet');
 await p.evaluate(()=>navigator.serviceWorker.ready);await w(1500);
 const have=()=>p.evaluate(async()=>{const o={};for(const k of await caches.keys())o[k]=(await (await caches.open(k)).keys()).map(r=>r.url.split('/').pop()||'/');return o;});
 const one=await have();ok((one['footy-lib-v1']||[]).filter(x=>/^firebase-(app|database|auth)-compat\.js$/.test(x)).length===3,'nach dem ersten Besuch liegt die Bibliothek bereit ('+(one['footy-lib-v1']||[]).join(', ')+')');
 await p.reload({waitUntil:'load'});await w(800);const two=await have();ok((two['footy-lib-v1']||[]).filter(x=>/woff2$/.test(x)).length>=2,'nach dem zweiten auch die Schriften ('+(two['footy-lib-v1']||[]).filter(x=>/woff2|css/.test(x)).length+' Dateien)');
 const n0=log.filter(x=>/^Bibliothek/.test(x)).length;await p.reload({waitUntil:'load'});await w(500);ok(log.filter(x=>/^Bibliothek/.test(x)).length===n0,'… und werden nicht noch einmal geholt');
 // the page itself still comes from the server as long as there is one
 ok(log.filter(x=>x==='Seite /').length>=3,'die Seite selbst kommt weiter vom Server');
 await p.close();await down(site);await down(cdn);await w(200);
 p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:'+P1+'/',{waitUntil:'load'}).catch(e=>console.log('   ',e.message.split('\n')[0]));await w(1200);
 const r=await p.evaluate(()=>({fb:typeof firebase==='object'&&typeof firebase.database==='function',blocked:!!window._fbBlocked,txt:document.body.innerText.replace(/\s+/g,' ').slice(0,160),font:document.fonts?[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replace(/"/g,'')):[]})).catch(e=>({txt:e.message}));
 ok(r.fb&&!r.blocked,'ohne Netz neu geöffnet: die Bibliothek ist da');ok(!/Browser blockiert/.test(r.txt)&&/Anmelden|Google|E-Mail|Flutlicht/.test(r.txt),'… die App startet („'+r.txt.slice(0,70)+'“)');ok((r.font||[]).includes('Barlow'),'… in ihrer Schrift ('+[...new Set(r.font||[])].join(', ')+')');
 ok(await p.evaluate(async()=>{try{const s=document.createElement('script');s.src=[...document.scripts].find(x=>/firebase-app-compat/.test(x.src)).src.replace('-app-','-auth-');const l=new Promise((a,b)=>{s.onload=a;s.onerror=b;});document.head.appendChild(s);await l;return typeof firebase.auth==='function';}catch(e){return false;}}),'… auch der Teil für die Anmeldung');
 ok(!errs.length,'keine Fehler '+errs.slice(0,3).join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
