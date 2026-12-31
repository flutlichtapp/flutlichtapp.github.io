// Die echte Firebase-Bibliothek (dieselbe Version wie in index.html) gegen eine kleine Datenbank im
// Speicher: Sie spricht das Protokoll der Realtime Database über WebSocket, so weit die App es braucht
// (hören, setzen, ändern, onDisconnect, Zeitstempel und Zähler des Servers). Mehrere Geräte hängen am
// selben Server. Nichts geht ins Netz: Playwright beantwortet jede Verbindung selbst.
//
//   const S=new Server();await S.attach(context,'A');   // vor dem Öffnen der Seite
//   S.put('fcf_data',…); S.get('fcf_data/…'); S.log;    // der Stand am Server
//   S.mute('A',true)      die Leitung von A ist tot, ohne dass es jemand merkt (neue Leitungen gehen)
//   S.net('A',false)      A hat kein Netz: auch neue Leitungen bleiben stumm
const fs=require('fs'),path=require('path');require('./netz.js');
const seg=p=>String(p||'').split('/').filter(Boolean),join=a=>a.join('/');
const within=(a,b)=>{const A=seg(a),B=seg(b);return A.length<=B.length&&A.every((x,i)=>x===B[i]);};
const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
// null, {} and [] do not exist; a list with gaps comes back as an object
function norm(v){
  if(v===null||v===undefined)return undefined;
  if(typeof v!=='object')return v;
  const o={};let n=0;
  Object.keys(v).forEach(k=>{const x=norm(v[k]);if(x!==undefined){o[k]=x;n++;}});
  if(!n)return undefined;
  const kk=Object.keys(o);
  if(kk.every(k=>/^(0|[1-9]\d*)$/.test(k))){const mx=Math.max(...kk.map(Number));if(n>(mx+1)/2){const A=[];for(let i=0;i<=mx;i++)A.push(o[i]===undefined?null:o[i]);return A;}}
  return o;
}
function sdk(){
  const tries=[process.env.FB_SDK,path.join(__dirname,'node_modules','firebase')];
  try{tries.push(path.dirname(require.resolve('firebase/package.json')));}catch(e){}
  for(const d of tries.filter(Boolean))if(fs.existsSync(path.join(d,'firebase-database-compat.js')))return {dir:d,version:JSON.parse(fs.readFileSync(path.join(d,'package.json'),'utf8')).version};
  throw new Error('Paket „firebase“ fehlt: in tools/tests einmal „npm install“');
}
class Server{
  constructor(){this.tree={};this.conns=new Set();this.n=0;this.log=[];this.off={};}
  get(p){let o=norm(this.tree);for(const k of seg(p)){if(o==null||typeof o!=='object')return null;o=o[k];}return o===undefined?null:clone(o);}
  put(p,v){
    const s=seg(p);if(!s.length){this.tree=v==null?{}:clone(v);return;}
    let o=this.tree;for(const k of s.slice(0,-1)){if(o[k]==null||typeof o[k]!=='object')o[k]={};else if(Array.isArray(o[k]))o[k]=Object.assign({},o[k]);o=o[k];}
    const l=s[s.length-1];if(v==null)delete o[l];else o[l]=clone(v);
  }
  // values the server fills in itself
  real(v,p){if(!v||typeof v!=='object')return v;if(v['.sv']!==undefined){const x=v['.sv'];return x==='timestamp'?Date.now():x&&typeof x==='object'&&typeof x.increment==='number'?(+this.get(p)||0)+x.increment:null;}
    const o=Array.isArray(v)?[]:{};Object.keys(v).forEach(k=>{o[k]=this.real(v[k],p+'/'+k);});return o;}
  // everybody who listens there is told; a change of several places at once stays one message
  tell(p,ch){
    this.conns.forEach(c=>{for(const l of c.ls){
      if(within(l,p))c.send(ch===undefined?{t:'d',d:{a:'d',b:{p,d:this.get(p)}}}:{t:'d',d:{a:'m',b:{p,d:Object.fromEntries(Object.keys(ch).map(k=>[k,this.get(p+'/'+k)]))}}});
      else if(ch===undefined?within(p,l):Object.keys(ch).some(k=>within(p+'/'+k,l)||within(l,p+'/'+k)))c.send({t:'d',d:{a:'d',b:{p:l,d:this.get(l)}}});}});
  }
  // another device (or the job) writes
  remote(p,v){this.put(p,v);this.tell(join(seg(p)));}
  mute(name,on){this.conns.forEach(c=>{if(c.name===name)c.mute=on;});}
  net(name,on){this.off[name]=!on;if(!on)this.mute(name,true);
    else [...this.conns].forEach(c=>{if(c.name===name&&c.stillborn)c.ws.close();});}   // tries from the time without a network: they failed
  attach(ctx,name){return ctx.routeWebSocket(/.*/,ws=>this.conn(ws,name));}
  conn(ws,name){
    const c={ws,name,ls:new Set(),mute:!!this.off[name],stillborn:!!this.off[name],buf:'',left:0,bye:[]};this.conns.add(c);
    c.send=o=>{if(!c.mute&&!c.closed)try{ws.send(JSON.stringify(o));}catch(e){}};
    ws.onMessage(m=>{m=String(m);if(c.mute)return;
      if(c.left>0){c.buf+=m;if(--c.left===0){const t=c.buf;c.buf='';this.msg(c,JSON.parse(t));}return;}
      if(/^\d{1,6}$/.test(m)){c.left=+m;c.buf='';return;}   // so many pieces follow; „0“ = still there
      this.msg(c,JSON.parse(m));});
    ws.onClose(()=>{c.closed=true;this.conns.delete(c);this.log.push(name+' zu');c.bye.splice(0).forEach(f=>f());});
    this.log.push(name+' auf');
    c.send({t:'c',d:{t:'h',d:{ts:Date.now(),v:'5',h:'flutlicht-test.firebaseio.com',s:'s'+(++this.n)}}});
  }
  msg(c,f){
    if(!f||f.t!=='d')return;
    const {r,a,b}=f.d,p=join(seg(b&&b.p)),ok=d=>c.send({t:'d',d:{r,b:{s:'ok',d:d===undefined?{}:d}}});
    if(a!=='s')this.log.push(c.name+' '+a+' '+p);
    const set=()=>{this.put(p,this.real(b.d,p));this.tell(p);},merge=()=>{Object.keys(b.d||{}).forEach(k=>this.put(p+'/'+k,this.real(b.d[k],p+'/'+k)));this.tell(p,b.d||{});};
    if(a==='q'){c.ls.add(p);c.send({t:'d',d:{a:'d',b:{p,d:this.get(p)}}});return ok();}
    if(a==='n'){c.ls.delete(p);return ok();}
    if(a==='g')return ok(this.get(p));
    if(a==='p'){set();return ok('');}
    if(a==='m'){merge();return ok('');}
    if(a==='o'){c.bye.push(set);return ok('');}
    if(a==='om'){c.bye.push(merge);return ok('');}
    if(a==='oc'){c.bye.length=0;return ok('');}
    return ok();   // s, auth, unauth …
  }
}
// A page with the app as in fx.js, signed in as `who`, on this server
async function device(browser,S,name,opt){
  const {NOW,setupTrainer,HTML}=require('./fx.js');opt=opt||{};const L=sdk();
  const c=await browser.newContext(Object.assign({timezoneId:'Europe/Berlin',locale:'de-DE'},opt.phone?{viewport:{width:393,height:851},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:860}}));
  await c.route(/^https?:/,r=>{const m=r.request().url().match(/firebasejs\/([\d.]+)\/(firebase-[a-z]+-compat\.js)$/);
    if(!m||m[2]==='firebase-auth-compat.js')return r.abort();
    if(m[1]!==L.version)console.log('Achtung: index.html lädt '+m[1]+', hier liegt '+L.version);
    return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(L.dir,m[2]),'utf8')});});
  await S.attach(c,name);
  // never the club's own project: the app starts with a made-up one
  await c.addInitScript(()=>{try{localStorage.setItem('fcf_fb_config',JSON.stringify({apiKey:'test',databaseURL:'https://flutlicht-test-default-rtdb.europe-west1.firebasedatabase.app',projectId:'flutlicht-test',appId:'1:1:web:1'}));}catch(e){}});
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.name=name;
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.clock.resume();await p.waitForTimeout(500);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  if(opt.first)S.put('fcf_data',await p.evaluate(o=>{G.pubCleanedAt=1;G.auditLog=[];if(o)(0,eval)('('+o+')')();return fbEncode(JSON.parse(JSON.stringify(G)));},opt.prep?opt.prep.toString():''));
  await p.evaluate(who=>{
    if(who){CU=Object.assign({},CU,{name:who,role:'trainer',teams:['U19']});}
    _fbNeedsAcct=()=>false;
    if(!/flutlicht-test/.test(fbApp.options.databaseURL))throw new Error('falsches Projekt');
    fbDb.INTERNAL.forceWebSockets();   // after a failure it would go over https, which this small server does not speak
    try{fbRef.off();}catch(e){}
    _bootJSON=JSON.stringify(G);_fbBase=null;_fbShadow=null;_fbBaseAt=0;_fbLateRaw=undefined;_fbInitialLoaded=false;fbListening=false;_pendingSave=false;_fbSaving=false;clearTimeout(_fbDebounce);_fbDebounce=null;
    undoStack.length=0;redoStack.length=0;startFbListener();
  },opt.who||'');
  for(let i=0;i<40&&!await p.evaluate(()=>_fbInitialLoaded);i++)await p.waitForTimeout(100);
  await p.waitForTimeout(300);return p;
}
// The app was closed (by the phone, by him) and is opened again: the same device, a new page.
// With a network it returns after the first answer of the server
async function again(S,p,opt){
  const {HTML}=require('./fx.js');opt=opt||{};const c=p.context();
  // (what the browser of the test had not written away yet when its last page closed is carried over by hand)
  await closed(p);
  const q=await c.newPage();q.errs=[];q.on('pageerror',e=>q.errs.push(e.message));q.name=p.name;
  await q.addInitScript(st=>{try{if(sessionStorage.getItem('_kept'))return;sessionStorage.setItem('_kept','1');const o=JSON.parse(st),cfg=localStorage.getItem('fcf_fb_config');localStorage.clear();if(cfg)o.fcf_fb_config=cfg;Object.keys(o).forEach(k=>localStorage.setItem(k,o[k]));}catch(e){}},p.kept||'{}');
  await q.goto('file://'+HTML);await q.waitForTimeout(600);
  await q.evaluate(who=>{
    window.__dl=[];window.alert=m=>{window.__dl.push(String(m));};window.confirm=m=>{window.__dl.push(String(m));return true;};
    CU=who?{name:who,role:'trainer',teams:['U19'],loginAt:Date.now()}:{name:'Admin',role:'admin',teams:[],loginAt:Date.now()};
    UI.currentTeam='U19';UI.currentSeason='2026/27';_fbNeedsAcct=()=>false;
    if(!/flutlicht-test/.test(fbApp.options.databaseURL))throw new Error('falsches Projekt');
    fbDb.INTERNAL.forceWebSockets();
    const ao=document.getElementById('authOverlay');if(ao)ao.classList.remove('open');
    showApp();if(!fbListening)startFbListener();try{hxRender();}catch(e){}
  },opt.who||'');
  if(!S.off[q.name])for(let i=0;i<60&&!await q.evaluate(()=>_fbInitialLoaded);i++)await q.waitForTimeout(100);
  await q.waitForTimeout(300);return q;
}
// The phone closes the app: put away first (pagehide), then gone
async function closed(p){
  if(p.isClosed())return;
  p.kept=await p.evaluate(()=>{try{window.dispatchEvent(new Event('pagehide'));}catch(e){}return JSON.stringify(localStorage);});await p.close();
}
module.exports={Server,device,again,closed,sdk};
