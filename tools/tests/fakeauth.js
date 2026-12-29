// Anmeldung im Speicher für die Browser-Tests: ein nachgebauter Dienst für Konten
// (E-Mail, Google, Passwort vergessen) zusammen mit der Datenbank aus fakefb.js, die
// hier auch die Regel „eine Einladung gilt einmal“ kennt. Damit läuft der echte Start
// der App. bootAuth läuft IN der Seite, vor der App (addInitScript, toString).
const http=require('http'),fs=require('fs');
// runs in the page before the app: firebase, the accounts, the database (kept over a reload;
// in localStorage). The page comes from a small local server: after a reload a file:// page
// loses its sessionStorage now and then, and the reason for signing out is kept there.
function bootAuth(o){
  const F=window.__FB;let saved=null;try{saved=JSON.parse(localStorage.getItem('__tree'));}catch(e){}
  F.tree=saved||o.tree;const keep=()=>{try{localStorage.setItem('__tree',JSON.stringify(F.tree));localStorage.setItem('__users',JSON.stringify(U));}catch(e){}};
  let U=null;try{U=JSON.parse(localStorage.getItem('__users'));}catch(e){}U=U||o.users;
  const db=F.db,ref0=db.ref;
  // the rule of the real database: an invitation is taken once, by whoever is signed in
  db.ref=p=>{const r=ref0(p);if(!p){const u0=r.update;r.update=x=>{const k=Object.keys(x).find(k=>/^fcf_invites\/[^/]+\/used$/.test(k));if(k){const i=F.get(k.replace(/\/used$/,''));if(!i||i.used||i.revoked||!(i.exp>Date.now())||!auth.currentUser||x[k]!==auth.currentUser.uid)return Promise.reject(new Error('PERMISSION_DENIED: Permission denied'));}return u0(x).then(z=>{keep();return z;});};}return r;};
  const err=c=>Object.assign(new Error(c),{code:'auth/'+c});const mk=(em,x)=>({uid:x.uid,email:em,displayName:x.name||null,providerData:[{providerId:x.g?'google.com':'password'}]});
  const L=[];const auth={currentUser:null,onAuthStateChanged(f){L.push(f);setTimeout(()=>f(auth.currentUser),30);return()=>{};},_in(em){auth.currentUser=em?mk(em,U[em]):null;try{if(em)localStorage.setItem('__me',em);else localStorage.removeItem('__me');}catch(e){}keep();L.forEach(f=>setTimeout(()=>f(auth.currentUser),0));return Promise.resolve({user:auth.currentUser});},
    signInWithEmailAndPassword(em,pw){const x=U[em];return !x||x.pw!==pw?Promise.reject(err('invalid-credential')):auth._in(em);},
    createUserWithEmailAndPassword(em,pw){if(U[em])return Promise.reject(err('email-already-in-use'));U[em]={uid:'u-'+em.split('@')[0],pw};return auth._in(em);},
    signInWithPopup(){const g=window.__google;return g&&U[g]?auth._in(g):Promise.reject(err(g||'popup-closed-by-user'));},
    sendPasswordResetEmail(em){window.__reset=em;return U[em]?Promise.resolve():Promise.resolve();},signOut(){return auth._in(null).then(()=>{});}};
  try{const me=localStorage.getItem('__me');if(me&&U[me])auth.currentUser=mk(me,U[me]);}catch(e){}
  window.firebase={apps:[],initializeApp:()=>({auth:()=>auth}),database:Object.assign(()=>db,{ServerValue:{TIMESTAMP:Date.now(),increment:n=>n}}),auth:Object.assign(()=>auth,{GoogleAuthProvider:function(){this.setCustomParameters=()=>{};}})};
  window.__auth=auth;window.__keep=keep;
}
// The page from a small local server. Closes with srv.close().
async function servePage(file){
  const page=fs.readFileSync(file);
  const srv=http.createServer((q,r)=>{if(q.url.split('?')[0]!=='/'){r.statusCode=404;r.end();return;}r.setHeader('content-type','text/html; charset=utf-8');r.end(page);});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  return {srv,url:'http://127.0.0.1:'+srv.address().port+'/'};
}
module.exports={bootAuth,servePage};
