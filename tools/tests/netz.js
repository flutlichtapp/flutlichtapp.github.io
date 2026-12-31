// Kein Test kommt ins Netz: Der Test-Browser schickt alles, was nicht zum eigenen Rechner geht, an einen Proxy,
// den es nicht gibt – auch das, was an context.route vorbeigeht (Service Worker, WebSocket, fetch beim Start).
// Sonst würde die App, mit Internet auf dem Rechner, die Datenbank des Vereins ansprechen.
// Gilt für jeden Test, der fx.js oder realfb.js benutzt.
const {chromium}=require('playwright');
if(!chromium._ohneNetz){
  const launch=chromium.launch.bind(chromium);chromium._ohneNetz=true;
  chromium.launch=o=>launch(Object.assign({proxy:{server:'http://127.0.0.1:9',bypass:'localhost,127.0.0.1'}},o));
}
