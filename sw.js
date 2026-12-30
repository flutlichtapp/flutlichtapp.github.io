// Flutlicht service worker.
// Makes the app installable and keeps the last loaded page so the app still
// opens without a connection. Every page load goes to the network first: the
// app must always run the newest version; on a weak signal it waits at most
// NET_WAIT and then opens the saved copy.
// The Firebase library and the fonts are kept, too (1.2.187): they never change
// under their address. The browser keeps them as well, but only as long as it
// likes – without the library the saved page opened to nothing but the message
// that the browser blocks the app. Everything else is left to the browser.
const CACHE='footy-page-v1',LIB='footy-lib-v1';
const NET_WAIT=1000; // ms
const CDN='https://www.gstatic.com';
const LIBS=['app','database','auth'].map(n=>CDN+'/firebasejs/10.12.0/firebase-'+n+'-compat.js');   // as in index.html
const isLib=u=>(u.origin===CDN&&u.pathname.startsWith('/firebasejs/'))||(u.origin===self.location.origin&&/\/fonts\/[^/]+\.(woff2|css)$/.test(u.pathname));
// Fetched openly (cors), so that only a real answer is kept and never an error page
async function libGet(url){
  const res=await fetch(url,url.startsWith(CDN)?{mode:'cors',credentials:'omit'}:{});
  if(res.ok){const copy=res.clone();caches.open(LIB).then(c=>c.put(url,copy)).catch(()=>{});}
  return res;
}
self.addEventListener('install',e=>{
  self.skipWaiting();
  const all=Promise.all(LIBS.map(u=>caches.open(LIB).then(c=>c.match(u)).then(hit=>hit||libGet(u)).catch(()=>{})));
  e.waitUntil(Promise.race([all,new Promise(ok=>setTimeout(ok,8000))]).catch(()=>{}));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==CACHE&&k!==LIB).map(k=>caches.delete(k)));
    try{   // an older version of the library
      const c=await caches.open(LIB);
      for(const q of await c.keys())if(q.url.startsWith(CDN)&&!LIBS.includes(q.url))await c.delete(q);
    }catch(x){}
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  if(r.mode!=='navigate'){
    const u=new URL(r.url);
    if(!isLib(u))return;
    e.respondWith(caches.open(LIB).then(c=>c.match(r.url)).catch(()=>null).then(hit=>{
      if(!hit)return libGet(r.url).catch(()=>fetch(r));
      if(/\.css$/.test(u.pathname))e.waitUntil(libGet(r.url).catch(()=>{}));   // the list of the fonts may grow
      return hit;
    }));
    return;
  }
  // One cached copy per page (index.html, report.html), whatever the query
  const key=new URL(r.url);key.search='';key.hash='';
  // no-cache: always ask the server whether the page changed (a quick 304 when
  // not). Without it a copy from the HTTP cache (GitHub Pages: 10 min) could
  // open an old version right after a deploy, and the app then reloaded itself.
  const net=fetch(r.url,{cache:'no-cache',credentials:'same-origin'})
    .then(res=>res.redirected?fetch(r):res)
    .catch(()=>fetch(r))
    .then(res=>{
      // Whenever the server answers (also after the wait below gave up), keep the copy.
      if(res&&res.ok&&res.type==='basic'){
        const copy=res.clone();
        e.waitUntil(caches.open(CACHE).then(c=>c.put(key.href,copy)).catch(()=>{}));
      }
      return res;
    });
  e.waitUntil(net.catch(()=>{}));
  // Weak signal (pitch, changing room): wait for the server at most NET_WAIT ms,
  // then open the saved copy. Offline the saved copy opens at once.
  e.respondWith(caches.match(key.href).then(hit=>{
    if(!hit)return net;
    let t;
    const late=new Promise(res=>{t=setTimeout(()=>res(hit),NET_WAIT);});
    return Promise.race([net.catch(()=>hit),late]).finally(()=>clearTimeout(t));
  }));
});

// ── Erinnerungen (Web Push) ──────────────────────────────────
// The job on GitHub (tools/erinnerungen) sends {title, body, url, tag}. A tap
// opens the player's own link on the screen the reminder is about — in the
// open app window if there is one, otherwise in a new one.
self.addEventListener('push',e=>{
  let d={};
  try{d=e.data?e.data.json():{};}catch(x){d={body:e.data?e.data.text():''};}
  e.waitUntil(self.registration.showNotification(d.title||'Flutlicht',{
    body:d.body||'',
    icon:'icons/flutlicht-192.png?v=2',
    badge:'icons/flutlicht-badge-96.png',
    tag:d.tag||undefined,
    lang:'de',
    data:{url:d.url||'./'}
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{
    const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const w of wins){
      if(new URL(w.url).origin!==new URL(url).origin)continue;
      try{await w.focus();}catch(x){}
      try{if('navigate' in w){await w.navigate(url);return;}}catch(x){}
    }
    if(self.clients.openWindow)await self.clients.openWindow(url);
  })());
});
