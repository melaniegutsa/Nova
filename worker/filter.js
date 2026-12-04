// Checks a name a player types. Kept strict on purpose because players may be children:
// no web addresses, emails, long numbers (phone numbers), or rude words, even hidden with symbols.
const BLOCK = [
  'www','http','dotcom','booty','sucks',
  'fuck','fuk','fck','shit','sh1t','bitch','cunt','dick','cock','pussy','penis','vagina','boob','tits','titty',
  'arse','ass','bastard','bollock','bugger','wank','twat','prick','slut','whore','hoe','porn','sex','nude','naked',
  'nazi','hitler','kkk','nigg','nigga','fag','faggot','retard','spaz','tranny','dyke','paki','chink','gook','coon',
  'rape','kill','suicide','murder','die','dead','gun','drug','weed','cocaine','meth','poo','pee','crap','damn',
  'hell','piss','fart','butt','anal','anus','horny','kiss','sexy','hot','666','69','420','dildo','cum','jizz',
  'kys','stfu','wtf','omfg','lmfao','pedo','paedo','incest','orgy','milf','smd','gay','lesbian','homo','tit',
  'mofo','motherf','skank','douche','pube','nipple','scrotum','testicle','erect','boner','spunk','minge','root'
];
// short words only count as a whole word, so names like "Classic" or "Scunthorpe" aren't caught by accident
const WHOLE = new Set(['ass','hoe','tit','die','gun','hot','hell','kiss','poo','pee','gay','root','cum','dead','kill','crap','damn','butt','69','666','420','arse','homo','smd','kys','fuk','fck','wtf','stfu',
  'anal','meth','coon','paki','gook','dyke','fart','cock','rape','chink','sex','tits','weed','kkk','drug','erect','hot','nude','pube']);
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i', '+': 't' };

export function checkName(raw) {
  if (typeof raw !== 'string') return { ok: false, why: 'Type a name' };
  const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (name.length < 3) return { ok: false, why: 'Make it at least 3 letters' };
  if (name.length > 18) return { ok: false, why: 'Keep it to 18 letters or fewer' };
  if (!/^[\p{L}\p{M}0-9'\u2019 -]+$/u.test(name)) return { ok: false, why: 'Use letters, numbers, spaces, - or ’ only' };
  if (/\d{3,}/.test(name)) return { ok: false, why: 'No long numbers, please' };
  if ((name.match(/\d/g) || []).length > 2) return { ok: false, why: 'No long numbers, please' };
  const plain = name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const leet = plain.replace(/[0134578@$!|+]/g, (c) => LEET[c]);
  const joined = leet.replace(/[^a-z0-9]/g, '');
  const squashed = joined.replace(/(.)\1+/g, '$1');      // "fuuuck" -> "fuck"
  const doubled = joined.replace(/(.)\1{2,}/g, '$1$1');   // "shiiit" -> "shiit", keeps real double letters
  const rawWords = leet.split(/[^a-z0-9]+/).filter(Boolean);
  // "asss" and "ass" both count, but plain words like "as" don't
  const words = rawWords.map((w) => w.replace(/(.)\1{2,}/g, '$1$1'));
  words.push(...words.map((w) => w.replace(/s$/, '')), ...words.map((w) => w.replace(/es$/, '')));   // "kills" counts as "kill"
  for (const b of BLOCK) {
    const bb = b.replace(/(.)\1+/g, '$1');
    if (WHOLE.has(b)) { if (words.includes(b) || rawWords.includes(b)) return { ok: false, why: 'Please pick a different name' }; }
    else if (joined.includes(b) || doubled.includes(b) || (bb.length >= 4 && squashed.includes(bb))) return { ok: false, why: 'Please pick a different name' };
  }
  if (/(nova|waymade)\s*(team|admin|staff|official)/i.test(plain) || /\b(admin|moderator|official)\b/.test(plain)) return { ok: false, why: 'Please pick a different name' };
  return { ok: true, name };
}
