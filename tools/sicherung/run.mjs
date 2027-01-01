// Flutlicht · Sicherung — entry point of the GitHub workflow (sicherung.yml).
// Needs FIREBASE_SERVICE_ACCOUNT; DATUM=YYYYMMDD puts out a stored day instead.
import admin from 'firebase-admin';
import fs from 'node:fs';
import { sichern } from './sicherung.mjs';
import { fotosAufraeumen } from './fotos.mjs';
import { kontenPruefen } from './konten.mjs';

const DB_URL = 'https://fc-frohlinde-ea23f-default-rtdb.europe-west1.firebasedatabase.app';
const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!sa) { console.log('FIREBASE_SERVICE_ACCOUNT fehlt – keine Sicherung.'); process.exit(0); }
const cred = admin.credential.cert(JSON.parse(sa));
admin.initializeApp({ credential: cred, databaseURL: DB_URL });
const ref = p => admin.database().ref(p);
const db = { get: async p => (await ref(p).get()).val(), set: (p, v) => ref(p).set(v), remove: p => ref(p).remove(),
  // only the names below a path: the photos themselves are not fetched
  keys: async p => {
    const { access_token: t } = await cred.getAccessToken();
    const r = await fetch(`${DB_URL}/${p}.json?shallow=true`, { headers: { Authorization: 'Bearer ' + t } });
    if (!r.ok) throw new Error('Liste ' + p.split('/')[0] + ': ' + r.status);
    return Object.keys((await r.json()) || {});
  } };
const datum = (process.env.DATUM || '').trim();
try {
  if (datum && !/^\d{8}(-abend)?$/.test(datum)) throw new Error('DATUM bitte als JJJJMMTT (z. B. 20261018) oder JJJJMMTT-abend für die Abendkopie');
  const r = await sichern({ db, datum });
  if (!r.ok) process.exitCode = 1;
  // Photos nobody belongs to any more, after the copy. A failure here does not make the copy a failure
  if (r.ok && !datum) {
    try { await fotosAufraeumen({ db, log: x => console.log('::notice title=Fotos::' + x) }); } catch (e) { console.log('::warning title=Fotos::nicht aufgeräumt: ' + (e && e.message || e)); }
    try { await kontenPruefen({ db }); } catch (e) { console.log('::warning title=Konten::nicht geprüft: ' + (e && e.message || e)); }
  }
  if (r.day && process.env.GITHUB_ENV) fs.appendFileSync(process.env.GITHUB_ENV, `TAG=${r.day}\n`);
} catch (e) {
  console.error('Sicherung fehlgeschlagen:', e && e.message || e);
  process.exitCode = 1;
} finally {
  await admin.app().delete();
}
