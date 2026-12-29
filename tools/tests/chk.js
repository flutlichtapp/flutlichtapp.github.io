// Syntax der <script>-Blöcke, Klammern im CSS und der Stempel der Version. node tools/tests/chk.js [index.html]
const fs=require('fs'),vm=require('vm'),path=require('path');
const f=path.resolve(process.argv[2]||path.join(__dirname,'..','..','index.html'));
const h=fs.readFileSync(f,'utf8');let bad=0,n=0;
for(const m of h.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)){
  if(/type=["'](?!text\/javascript|module)/.test(m[1]))continue;n++;
  try{new vm.Script(m[2],{filename:'script'+n});}catch(e){bad++;console.log('script '+n+': '+e.message);}
}
// Eine neue Version braucht einen neuen Stempel (APP_RELEASE_TS): Daran merkt ein Gerät, das offen
// bleibt, dass es etwas Neues gibt. Von 11.11. bis 29.12.2026 stand er still, niemand hat es gesehen.
try{
  const old=require('child_process').execSync('git show HEAD:index.html',{cwd:path.join(__dirname,'..','..'),maxBuffer:1e8,stdio:['ignore','pipe','ignore']}).toString();
  const g=(t,r)=>(t.match(r)||[])[1],V=/const APP_VERSION='([^']+)'/,T=/const APP_RELEASE_TS=(\d+)/;
  if(g(old,V)&&g(old,V)!==g(h,V)&&!(+g(h,T)>+g(old,T))){bad++;console.log('APP_RELEASE_TS steht still: offene Geräte erfahren nichts von '+g(h,V));}
}catch(e){}
const css=[...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(x=>x[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
const o=(css.match(/{/g)||[]).length,c=(css.match(/}/g)||[]).length;
console.log('scripts '+n+' bad '+bad+' css braces '+o+' '+c);process.exit(bad||o!==c?1:0);
