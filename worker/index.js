// WayMade | Nova: the small server behind the leaderboard and save codes.
// Everything else (the game itself) is plain files served straight from the assets.
import { genName, newCode, normCode, NAME_WORDS, PLACE_WORDS } from './names.js';
import { checkName } from './filter.js';
import { adminPage } from './admin.js';
import { SCHEMA } from './schema.js';

let ready = null;
const ensureTables = (env) => (ready ??= env.DB.batch(SCHEMA.map((q) => env.DB.prepare(q))).catch((e) => { ready = null; throw e; }));

const MAX_BODY = 96 * 1024;
const BOARD_SIZE = 50;
// The most points one board can give (a challenge board), and a generous fastest pace:
// nobody clears more than one board every 8 seconds, plus a little slack for offline play.
const MAX_PER_BOARD = 3;
const SECONDS_PER_BOARD = 8;
const SLACK = 30;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const oops = (why, status = 400) => json({ error: why }, status);

async function sha(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const codeHash = (env, code) => sha(`${env.CODE_PEPPER || 'nova'}:${code}`);

// The week starts on Monday, New Zealand time.
export function weekKey(now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' })
    .formatToParts(new Date(now));
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday'));
  const d = new Date(Date.UTC(+get('year'), +get('month') - 1, +get('day') - day));
  return d.toISOString().slice(0, 10);
}

function randomGen() {
  const r = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const places = PLACE_WORDS.map((w, i) => (w ? i : -1)).filter((i) => i >= 0);
  return [r(NAME_WORDS.length), places[r(places.length)], 1 + r(99)];
}

// How many boards the saved progress says are cleared.
export function clearedIn(save) {
  try {
    const tp = save && save.p && save.p.tp;
    if (!tp || typeof tp !== 'object') return 0;
    let n = 0;
    for (const t of Object.values(tp)) if (t && typeof t.cleared === 'string') n += (t.cleared.match(/1/g) || []).length;
    return n;
  } catch { return 0; }
}

// Works out the player's name from what the game sent: a generated name, or a typed one that passes the check.
function pickName(body) {
  if (body && body.own != null) {
    const c = checkName(body.own);
    if (!c.ok) return { error: c.why };
    return { name: c.name, gen: null, own: 1 };
  }
  const gen = body && body.gen;
  const name = genName(gen);
  if (!name) return { error: 'That name is not on the list' };
  return { name, gen: JSON.stringify(gen), own: 0 };
}

async function readBody(req) {
  const len = +(req.headers.get('content-length') || 0);
  if (len > MAX_BODY) return null;
  const text = await req.text();
  if (text.length > MAX_BODY) return null;
  try { return JSON.parse(text || '{}'); } catch { return null; }
}

async function playerFrom(req, env, body) {
  const code = normCode(req.headers.get('x-nova-code') || (body && body.code) || '');
  if (!code) return null;
  return env.DB.prepare('SELECT * FROM players WHERE code_hash = ?').bind(await codeHash(env, code)).first();
}

// Slows down anyone guessing save codes: 10 wrong tries per 10 minutes per address.
async function tooManyTries(req, env, add) {
  const who = await sha(`tries:${req.headers.get('cf-connecting-ip') || 'x'}`);
  const slot = Math.floor(Date.now() / 600000);
  if (add) await env.DB.prepare('INSERT INTO tries (who, slot, n) VALUES (?, ?, 1) ON CONFLICT (who, slot) DO UPDATE SET n = n + 1').bind(who, slot).run();
  const row = await env.DB.prepare('SELECT n FROM tries WHERE who = ? AND slot = ?').bind(who, slot).first();
  return row && row.n >= 10;
}

function view(p, week) {
  return { name: p.name, gen: p.gen ? JSON.parse(p.gen) : null, own: !!p.own, board: !!p.on_board, points: p.points, week: week || 0 };
}

async function rankOf(env, p) {
  if (!p.on_board) return { rank: null, weekRank: null, week: 0 };
  const wk = weekKey();
  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM players WHERE on_board = 1 AND points > ?').bind(p.points).first();
  const mine = await env.DB.prepare('SELECT points FROM weekly WHERE player_id = ? AND week = ?').bind(p.id, wk).first();
  const wpts = mine ? mine.points : 0;
  let weekRank = null;
  if (wpts > 0) {
    const w = await env.DB.prepare('SELECT COUNT(*) AS n FROM weekly w JOIN players p ON p.id = w.player_id WHERE w.week = ? AND p.on_board = 1 AND w.points > ?').bind(wk, wpts).first();
    weekRank = w.n + 1;
  }
  return { rank: p.points > 0 ? all.n + 1 : null, weekRank, week: wpts };
}

// POST /api/join  {gen | own, board, save}  ->  {code, ...}
async function join(req, env) {
  const body = await readBody(req);
  if (!body) return oops('That was too big or not readable');
  const n = pickName(body);
  if (n.error) return oops(n.error, 422);
  const code = newCode();
  const id = crypto.randomUUID();
  const now = Date.now();
  const save = body.save ? JSON.stringify(body.save) : null;
  if (save && save.length > MAX_BODY) return oops('That save is too big');
  const cleared = clearedIn(body.save);
  const points = Math.max(0, Math.min(+body.points || 0, cleared * MAX_PER_BOARD));
  await env.DB.prepare('INSERT INTO players (id, code_hash, name, gen, own, on_board, points, cleared, save, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, await codeHash(env, code), n.name, n.gen, n.own, body.board === false ? 0 : 1, points, cleared, save, now, now).run();
  // points earned before joining don't count towards this week
  const p = await env.DB.prepare('SELECT * FROM players WHERE id = ?').bind(id).first();
  return json({ code, ...view(p), ...(await rankOf(env, p)) });
}

// POST /api/sync  (x-nova-code)  {gen | own, board, save, points}
async function sync(req, env) {
  const body = await readBody(req);
  if (!body) return oops('That was too big or not readable');
  const p = await playerFrom(req, env, body);
  if (!p) return oops('That save code was not found', 404);
  const now = Date.now();
  let { name, gen, own } = p;
  let nameError = null;
  if (body.gen != null || body.own != null) {
    const n = pickName(body);
    if (n.error) nameError = n.error; else ({ name, gen, own } = n);
  }
  const onBoard = body.board == null ? p.on_board : body.board ? 1 : 0;
  let save = p.save, cleared = p.cleared, points = p.points;
  if (body.save) {
    const s = JSON.stringify(body.save);
    if (s.length > MAX_BODY) return oops('That save is too big');
    const c = clearedIn(body.save);
    // keep whichever copy has more boards done, so an old phone can't wipe out newer progress
    if (c >= p.cleared) { save = s; cleared = c; }
  }
  if (body.points != null) {
    const want = Math.max(0, Math.floor(+body.points || 0));
    const pace = Math.floor((now - p.updated) / 1000 / SECONDS_PER_BOARD) * MAX_PER_BOARD + SLACK;
    const capped = Math.min(want, cleared * MAX_PER_BOARD, p.points + pace);
    if (capped > p.points) {
      await env.DB.prepare('INSERT INTO weekly (player_id, week, points) VALUES (?, ?, ?) ON CONFLICT (player_id, week) DO UPDATE SET points = points + excluded.points')
        .bind(p.id, weekKey(now), capped - p.points).run();
      points = capped;
    }
  }
  await env.DB.prepare('UPDATE players SET name = ?, gen = ?, own = ?, on_board = ?, save = ?, cleared = ?, points = ?, updated = ? WHERE id = ?')
    .bind(name, gen, own, onBoard, save, cleared, points, now, p.id).run();
  const q = { ...p, name, gen, own, on_board: onBoard, points };
  return json({ ...view(q), ...(await rankOf(env, q)), ...(nameError ? { nameError } : {}) });
}

// POST /api/restore  {code}  ->  name and saved progress
async function restore(req, env) {
  const body = await readBody(req);
  if (!body) return oops('Not readable');
  if (await tooManyTries(req, env, false)) return oops('Too many tries. Wait 10 minutes and try again.', 429);
  const p = await playerFrom(req, env, body);
  if (!p) { await tooManyTries(req, env, true); return oops('That save code was not found. Check the spelling and try again.', 404); }
  return json({ code: normCode(body.code || req.headers.get('x-nova-code')), save: p.save ? JSON.parse(p.save) : null, ...view(p), ...(await rankOf(env, p)) });
}

// POST /api/leave  (x-nova-code)  ->  removes the player and everything stored about them
async function leave(req, env) {
  const body = await readBody(req);
  const p = await playerFrom(req, env, body || {});
  if (!p) return oops('That save code was not found', 404);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM weekly WHERE player_id = ?').bind(p.id),
    env.DB.prepare('DELETE FROM players WHERE id = ?').bind(p.id),
  ]);
  return json({ ok: true });
}

// GET /api/board?period=week|all  (x-nova-code optional, to mark "you")
async function board(req, env, url) {
  const week = url.searchParams.get('period') !== 'all';
  const me = await playerFrom(req, env, null);
  const wk = weekKey();
  const rows = week
    ? await env.DB.prepare('SELECT p.id, p.name, p.gen, w.points AS pts FROM weekly w JOIN players p ON p.id = w.player_id WHERE w.week = ? AND p.on_board = 1 AND w.points > 0 ORDER BY w.points DESC, p.updated ASC LIMIT ?').bind(wk, BOARD_SIZE).all()
    : await env.DB.prepare('SELECT id, name, gen, points AS pts FROM players WHERE on_board = 1 AND points > 0 ORDER BY points DESC, updated ASC LIMIT ?').bind(BOARD_SIZE).all();
  let rank = 0, last = null;
  const list = rows.results.map((r, i) => {
    if (r.pts !== last) { rank = i + 1; last = r.pts; }
    return { rank, name: r.name, gen: r.gen ? JSON.parse(r.gen) : null, points: r.pts, me: !!me && r.id === me.id };
  });
  const mine = me ? await rankOf(env, me) : null;
  return json({ period: week ? 'week' : 'all', week: wk, rows: list,
    me: me ? { name: me.name, gen: me.gen ? JSON.parse(me.gen) : null, board: !!me.on_board, points: week ? mine.week : me.points, rank: week ? mine.weekRank : mine.rank } : null });
}

// Mel's page for checking typed names. Needs the ADMIN_KEY secret.
async function admin(req, env, url) {
  if (!env.ADMIN_KEY || req.headers.get('x-admin-key') !== env.ADMIN_KEY) return oops('Wrong key', 403);
  if (req.method === 'GET') {
    const r = await env.DB.prepare('SELECT id, name, points, updated FROM players WHERE own = 1 ORDER BY updated DESC LIMIT 300').all();
    const t = await env.DB.prepare('SELECT COUNT(*) AS players, SUM(on_board) AS on_board FROM players').first();
    return json({ names: r.results, totals: t });
  }
  const body = await readBody(req);
  if (!body || !body.id) return oops('Which player?');
  // removing a name gives the player a new made-up one; they see it next time they play online
  const gen = randomGen();
  await env.DB.prepare('UPDATE players SET name = ?, gen = ?, own = 0 WHERE id = ?').bind(genName(gen), JSON.stringify(gen), body.id).run();
  return json({ ok: true, name: genName(gen) });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path === '/admin') return new Response(adminPage, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!env.DB) return oops('The leaderboard is not set up yet', 503);
    try {
      await ensureTables(env);
      const m = req.method;
      if (path === '/api/board' && m === 'GET') return await board(req, env, url);
      if (path === '/api/join' && m === 'POST') return await join(req, env);
      if (path === '/api/sync' && m === 'POST') return await sync(req, env);
      if (path === '/api/restore' && m === 'POST') return await restore(req, env);
      if (path === '/api/leave' && m === 'POST') return await leave(req, env);
      if (path === '/api/admin/names') return await admin(req, env, url);
      return oops('Not found', 404);
    } catch (e) {
      console.error(e);
      return oops('Something went wrong on our side', 500);
    }
  },
};
