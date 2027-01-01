// Flutlicht · Sicherung — who can still read the database (1.2.197). Until then a trainer who was removed in the app
// kept his account as a member: the app no longer let him in, the database did. Now removing him ends that, too
// (delTrainer); this counts whoever is left from before. It changes nothing, and the log shows numbers only.
import { decode } from './lib.mjs';

export function kontenZaehlen({ members, invites, trainers }) {
  const lc = s => String(s || '').toLowerCase(), out = { trainer: 0, admin: 0, lost: 0 };
  for (const uid of Object.keys(members || {})) {
    const i = (invites || {})[(members[uid] || {}).code];
    if (!i || i.used !== uid || i.revoked) continue;                          // no access any more
    if (i.role === 'admin' && !i.trainerId) { out.admin++; continue; }        // the spare account „Admin“
    // the same match as in the app (_acctTrainer)
    if ((trainers || []).some(t => t && (i.trainerId ? t.id === i.trainerId : lc(t.name) === lc(i.name)))) out.trainer++; else out.lost++;
  }
  return out;
}
export async function kontenPruefen({ db, log = console.log }) {
  const trainers = decode(await db.get('fcf_data/trainers'));
  if (!Array.isArray(trainers) || !trainers.length) { log('::warning title=Konten::Trainerliste nicht gelesen'); return null; }
  const k = kontenZaehlen({ members: await db.get('fcf_members'), invites: await db.get('fcf_invites'), trainers });
  log(`::${k.lost ? 'warning' : 'notice'} title=Konten::Zugang haben ${k.trainer} Trainer und ${k.admin} Admin ohne Trainer-Eintrag; ohne Trainer in der Liste: ${k.lost}`);
  return k;
}
