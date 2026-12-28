// Webserver + Telegram-Bot. Braucht keine Zusatzpakete, nur Node.js ab Version 22.13.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { Engine, Oops } from './public/engine.js';
import { GIFTS } from './public/gifts.js';

const env = process.env, PORT = +env.PORT || 3000, TOKEN = env.BOT_TOKEN || '';
const PROD = !!env.RAILWAY_ENVIRONMENT || env.NODE_ENV === 'production';
const URL_ = env.APP_URL || (env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + env.RAILWAY_PUBLIC_DOMAIN : '');
const GUEST = env.GUEST ? env.GUEST === '1' : !TOKEN && !PROD; // Test ohne Telegram, nur auf dem eigenen Rechner
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const DIR = env.DATA_DIR || env.RAILWAY_VOLUME_MOUNT_PATH || './data';
fs.mkdirSync(DIR, { recursive: true });
if (PROD && !env.DATA_DIR && !env.RAILWAY_VOLUME_MOUNT_PATH) console.error('ACHTUNG: Kein Volume verbunden. Bei jedem Neustart gehen alle Spielstände verloren!');

/* ---------- Datenbank ---------- */
const db = new DatabaseSync(path.join(DIR, 'app.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
CREATE TABLE IF NOT EXISTS docs(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY, uid TEXT, t TEXT, d INTEGER, bal INTEGER, at INTEGER);
CREATE INDEX IF NOT EXISTS log_uid ON log(uid, id);`);
const put = db.prepare('INSERT INTO docs(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v'), ins = db.prepare('INSERT INTO log(uid,t,d,bal,at) VALUES(?,?,?,?,?)');
let logs = [];
const store = {
  load() { const r = { u: {} }; for (const { k, v } of db.prepare('SELECT k,v FROM docs').all()) { if (k === 'g') r.g = JSON.parse(v); else if (k.startsWith('u:')) r.u[k.slice(2)] = JSON.parse(v); } return r; },
  save(list) { db.exec('BEGIN'); try { for (const [k, v] of list) put.run(k, JSON.stringify(v)); for (const l of logs) ins.run(l.uid, l.t, l.d, l.bal, l.at); db.exec('COMMIT'); logs = []; } catch (e) { db.exec('ROLLBACK'); throw e; } }
};
let row = db.prepare("SELECT v FROM docs WHERE k='secret'").get();
if (!row) { put.run('secret', crypto.randomBytes(32).toString('hex')); row = db.prepare("SELECT v FROM docs WHERE k='secret'").get(); }
const SECRET = row.v;

/* ---------- Live-Verbindungen ---------- */
const streams = new Map();
const emit = (uid, ev, data) => { if (ev === '#chan') { setTimeout(() => chanPost(data), 0); return; } const s = JSON.stringify({ ev, data }) + '\n'; if (uid) streams.get(uid)?.forEach(r => r.write(s)); else for (const set of streams.values()) set.forEach(r => { if (r.writableLength < 1e6) r.write(s); else r.destroy(); }); };
const eng = new Engine({ store, emit, log: l => logs.push(l), bots: env.TEST_BOTS ? env.TEST_BOTS === '1' : GUEST, admins: (env.ADMIN_IDS || '').split(',').map(s => s.trim()).filter(Boolean) });
setInterval(() => { try { eng.tick(); } catch (e) { console.error('tick', e); } }, 100);
setInterval(() => { for (const s of streams.values()) s.forEach(r => r.write('\n')); }, 20000);

/* ---------- Anmeldung ---------- */
const mac = (k, m) => crypto.createHmac('sha256', k).update(m).digest();
const same = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const sign = id => { const p = Buffer.from(JSON.stringify([id, Date.now() + 864e5])).toString('base64url'); return p + '.' + mac(SECRET, p).toString('base64url'); };
const verify = t => { const [p, s] = String(t || '').split('.'); if (!p || !s || !same(s, mac(SECRET, p).toString('base64url'))) return null; const [id, exp] = JSON.parse(Buffer.from(p, 'base64url')); return exp > Date.now() ? id : null; };
export const checkInit = (init, token, maxAge = 86400) => {
  const q = new URLSearchParams(init), h = q.get('hash'); q.delete('hash'); if (!h) return null;
  const s = [...q].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  if (!same(h, mac(mac('WebAppData', token), s).toString('hex')) || Date.now() / 1000 - +q.get('auth_date') > maxAge) return null;
  const u = JSON.parse(q.get('user') || 'null'); return u?.id ? { ...u, start: q.get('start_param') || '' } : null;
};
const refs = new Map(); // wer über wessen Link kam, bis zum ersten Öffnen
const refOf = s => /^ref_(\d{1,20})$/.exec(s || '')?.[1];

/* ---------- Webserver ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// Verbindungsserver der TON-Wallets (offizielle Liste), nur dorthin darf die App Daten schicken
const BR = 'config.ton.org s.ton-connect.io raw.githubusercontent.com api-node.bybit.com api.defiway.com bridge.mirai.app bridge.stower.money bridge.tonapi.io bridge.uxuy.me bridge.wallet.coffee.agency bridge.dewallet.pro blitzwallet.cfd connect.token.im connect.ton.org connect.tonhubapi.com dapp.gateio.services go-bridge.tomo.inc sse-bridge.hot-labs.org tc.architecton.su tc.nicegram.app ton-bridge.safepal.com ton-connect-bridge.bgwapi.io ton-connect-bridge.echooo.link ton-connect.mytokenpocket.vip tonbridge.telegram.org tonconnectbridge.mytonwallet.org wallet.binance.com walletbot.me web3-bridge.kolo.in web3.okx.com www.okx.com'.split(' ').map(h => 'https://' + h).join(' ');
const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': `default-src 'self'; font-src 'self' data:; script-src 'self' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' ${BR}; base-uri 'none'; form-action 'none'; frame-ancestors https://web.telegram.org https://*.telegram.org` };
const imgs = d => { const o = {}; try { for (const f of fs.readdirSync(path.join(PUB, 'img', d))) { const m = /^([a-z0-9-]+)\.(webp|png|jpg)$/.exec(f); if (m) o[m[1]] = `img/${d}/${f}`; } } catch {} return o; };
const IMG = { gifts: imgs('gifts'), boxes: imgs('boxes') };
const send = (res, c, o) => { res.writeHead(c, { ...HEAD, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const body = req => new Promise((ok, bad) => { let s = ''; req.on('data', c => { s += c; if (s.length > 2e4) { bad(new Oops('Too large')); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { bad(new Oops('Invalid request')); } }); req.on('error', bad); });
const buckets = new Map(), allow = (k, rate, max) => { const n = Date.now(), b = buckets.get(k) || { v: max, t: n }; b.v = Math.min(max, b.v + (n - b.t) / 1000 * rate); b.t = n; buckets.set(k, b); if (b.v < 1) return false; b.v--; return true; };
setInterval(() => { const n = Date.now(); for (const [k, b] of buckets) if (n - b.t > 6e4) buckets.delete(k); }, 6e4);
let botName = '', mainApp = false; const comm = () => /^https:\/\/t\.me\//.test(env.COMMUNITY_URL || '') ? env.COMMUNITY_URL : eng.g.ch?.name ? 'https://t.me/' + eng.g.ch.name : '', refLink = id => botName ? `https://t.me/${botName}?${mainApp ? 'startapp' : 'start'}=${id ? 'ref_' + id : 'channel'}` : '', shares = new Map();

const srv = http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, 'http://x').pathname;
    if (p === '/health') return send(res, 200, { ok: 1 });
    if (p === '/tonconnect-manifest.json') { const u = URL_ || `http://localhost:${PORT}`; res.writeHead(200, { ...HEAD, 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); return res.end(JSON.stringify({ url: u, name: 'Catdrop', iconUrl: u + '/img/icon.png' })); }
    if (p.startsWith('/api/')) {
      if (req.method !== 'POST') return send(res, 405, { err: 'POST only' });
      const d = await body(req);
      if (p === '/api/login') {
        const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim(); if (!allow('ip' + ip, 1, 20)) return send(res, 429, { err: 'Please wait a moment' });
        let u; const t = TOKEN && d.init ? checkInit(d.init, TOKEN) : null;
        if (t) { const id = String(t.id); u = eng.login({ id, name: [t.first_name, t.last_name].filter(Boolean).join(' ').slice(0, 40), photo: /^https:\/\/([\w-]+\.)*(t\.me|telegram\.org)\//.test(t.photo_url || '') ? t.photo_url : '', ref: refOf(t.start) || refs.get(id), un: /^\w{3,32}$/.test(t.username || '') ? t.username : '' }); refs.delete(id); }
        else if (GUEST) { const id = verify(d.old); u = id && eng.u[id] ? eng.u[id] : eng.login({ id: 'gast' + crypto.randomInt(1e9), name: 'Guest ' + crypto.randomInt(1000), un: 'guest_test' }); if (!PROD && !eng.admins.includes(u.id)) eng.admins.push(u.id); }
        else return send(res, 401, { err: 'Please open the app through the Telegram bot.' });
        return send(res, 200, { token: sign(u.id), boot: eng.boot(u), img: IMG, community: comm(), link: refLink(u.id) });
      }
      const id = verify((req.headers.authorization || '').replace('Bearer ', '')); if (!id || !eng.u[id]) return send(res, 401, { err: 'Please reopen the app.' });
      if (p === '/api/stream') {
        const set = streams.get(id) || new Set(); if (set.size > 4) set.values().next().value.destroy();
        res.writeHead(200, { ...HEAD, 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.write(JSON.stringify({ ev: 'boot', data: eng.boot(eng.u[id]) }) + '\n');
        set.add(res); streams.set(id, set); res.on('close', () => { set.delete(res); if (!set.size && streams.get(id) === set) streams.delete(id); }); return;
      }
      if (p === '/api/share') { // Einladung mit Bild und Knopf vorbereiten, verschickt wird sie vom Spieler selbst
        if (!botName || !URL_ || !allow('sh' + id, .2, 4)) return send(res, 200, { id: '' }); const o = shares.get(id); if (o && o.t > Date.now()) return send(res, 200, { id: o.id });
        try { const r = await tg('savePreparedInlineMessage', { user_id: +id, allow_user_chats: true, allow_group_chats: true, allow_channel_chats: true, result: { type: 'photo', id: 'inv' + id, photo_url: URL_ + '/img/share.jpg?v=1', thumbnail_url: URL_ + '/img/share.jpg?v=1', photo_width: 1280, photo_height: 720, caption: SHARE, reply_markup: { inline_keyboard: [[{ text: 'Open Catdrop', url: refLink(id) }]] } } }); shares.set(id, { id: r.id, t: Math.min((r.expiration_date || 0) * 1000, Date.now() + 6e5) - 3e4 }); if (shares.size > 5000) shares.delete(shares.keys().next().value); return send(res, 200, { id: r.id }); }
        catch (e) { console.error('Einladung:', String(e.message).replaceAll(TOKEN, '***').slice(0, 140)); return send(res, 200, { id: '' }); }
      }
      if (p === '/api/act') { if (!allow(id, 12, 25)) return send(res, 429, { err: 'Not so fast' }); return send(res, 200, eng.act(id, d.a, d.d)); }
      return send(res, 404, { err: 'Not found' });
    }
    const f = path.join(PUB, path.normalize(decodeURIComponent(p === '/' ? '/index.html' : p)));
    if (!f.startsWith(PUB + path.sep) || !TYPES[path.extname(f)] || !fs.existsSync(f)) { res.writeHead(404, HEAD); return res.end('Nicht gefunden'); }
    res.writeHead(200, { ...HEAD, 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': p.startsWith('/img/') ? 'public, max-age=86400' : 'no-cache' }); fs.createReadStream(f).pipe(res);
  } catch (e) { if (res.headersSent) return res.destroy(); if (e instanceof Oops) return send(res, 400, { err: e.message }); if (e instanceof URIError) return send(res, 400, { err: 'Invalid request' }); console.error(e); send(res, 500, { err: 'Something went wrong' }); }
});
srv.listen(PORT, () => console.log(`App läuft auf Port ${PORT}${GUEST ? ' (Testmodus ohne Telegram)' : ''}, ${Object.keys(GIFTS).length} Gifts`));
for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => { try { eng.flush(); db.close(); } catch (e) { console.error(e); } process.exit(0); });
process.on('unhandledRejection', e => console.error('Unerwartet:', e));

/* ---------- Telegram-Bot ---------- */
const TG = env.TG_API || 'https://api.telegram.org', tg = async (m, b = {}) => { const r = await fetch(`${TG}/bot${TOKEN}/${m}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(40000) }), j = await r.json(); if (!j.ok) throw new Error(`${m}: ${j.description}`); return j.result; };
const wait = ms => new Promise(r => setTimeout(r, ms));
/* ---------- Live-Preise vom offiziellen Marktplatz Fragment ----------
   Eine Kollektion nach der anderen, jede etwa einmal pro Stunde. Es zählt das günstigste Festpreis-Angebot, Auktionen nicht. */
const readFloor = (h, s) => { const L = []; for (const x of h.split('class="tm-grid-item"').slice(1)) { const v = /tm-grid-item-value[^>]*icon-ton"?>\s*([\d,.]+)/.exec(x); if (v && /tm-grid-item-status[^>]*>\s*For sale\s*</.test(x) && x.includes(`/gift/${s}-`)) L.push(Math.round(+v[1].replaceAll(',', '') * 1000)); } L.sort((a, b) => a - b); return L.length > 2 && L[0] < L[1] * .6 ? L[1] : L[0] || 0; }; // einzelnes Lockangebot überspringen
let pi = 0, pe = 0; const tried = new Map(), PK = Object.keys(GIFTS), priceLoop = async () => {
  let ms = 28000; try {
    const last = k => tried.get(k) || eng.g.auto[k]?.at || 0, g = PK.reduce((a, b) => last(b) < last(a) ? b : a), s = GIFTS[g].n.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!last(g)) ms = 4000; tried.set(g, Date.now()); // beim ersten Start schneller füllen
    const r = await fetch(`${env.PRICE_URL || 'https://fragment.com'}/gifts/${s}?sort=price_asc&filter=sale`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Catdrop price reader)' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('Status ' + r.status);
    const p = readFloor(await r.text(), s); if (!p) throw new Error('kein Angebot gefunden: ' + s); if (eng.market(g, p) === 'wait') tried.set(g, Date.now() - 27e5); pe = 0; if (++pi % 126 === 0 || pi === 1) console.log(`Preise: ${pi} gelesen, zuletzt ${GIFTS[g].n} ${p / 1000}`);
  } catch (e) { if (++pe === 1 || pe % 50 === 0) console.error('Preise:', String(e.message).slice(0, 120)); ms = Math.min(6e5, 30000 * pe); }
  setTimeout(priceLoop, ms);
};
if (PROD || env.PRICE_URL) setTimeout(priceLoop, 3000);

// Backpack: nur dieses eine Konto darf sich als Lager verbinden (jeder könnte den Bot sonst mit seinem Konto verknüpfen)
const BP = (env.BACKPACK || 'catdropbackpack').replace('@', '').toLowerCase(); let bpBusy = 0;
const bpSync = async () => {
  const c = eng.g.bp; if (!c?.on || bpBusy) return; bpBusy = 1;
  try { const names = []; let offset = ''; for (let i = 0; i < 50; i++) { const r = c.uid ? await tg('getUserGifts', { user_id: +c.uid, exclude_from_blockchain: true, offset, limit: 100 }) : await tg('getBusinessAccountGifts', { business_connection_id: c.id, offset, limit: 100 }); for (const x of r.gifts || []) if (x.type === 'unique' && (c.uid || x.can_be_transferred) && !(x.next_transfer_date > Date.now() / 1000)) names.push(x.gift.base_name); if (!(offset = r.next_offset)) break; } if (eng.g.bp?.id === c.id && eng.g.bp.on) { if (!eng.g.bp.at) console.log(`Backpack gelesen: ${names.length} Gifts`); eng.setBp({ ...eng.g.bp, at: Date.now(), err: '' }, names); } }
  catch (e) { const m = String(e.message).replaceAll(TOKEN, '***').slice(0, 160); console.error('Backpack:', m); if (eng.g.bp?.id === c.id) eng.setBp({ ...eng.g.bp, err: m }); } finally { bpBusy = 0; }
};
// Ohne Telegram Premium: die sichtbaren Geschenke auf dem Profil lesen. Der Name muss zu BACKPACK passen, Telegram liefert ihn fälschungssicher mit.
const bpUser = (id, un) => { if (String(un || '').toLowerCase() !== BP) return false; eng.setBp({ id: 'u' + id, uid: String(id), un, on: true, at: 0, err: '' }); console.log('Backpack verbunden (Profil): @' + un); bpSync(); return true; };
const bpAuto = () => { if (eng.g.bp && eng.g.bp.un.toLowerCase() !== BP) eng.setBp(null); if (!eng.g.bp?.on) for (const id of eng.admins) if (eng.u[id] && bpUser(id, eng.u[id].un)) break; };
const bpLink = c => { if ((c.user?.username || '').toLowerCase() !== BP) return console.log('Fremdes Konto wollte sich als Backpack verbinden, abgelehnt'); if (!c.is_enabled) { if (eng.g.bp?.id === c.id) eng.setBp({ ...eng.g.bp, on: false }); return; } eng.setBp({ id: c.id, un: c.user.username, on: true, at: 0, err: '' }); console.log('Backpack verbunden: @' + c.user.username); bpSync(); };
/* ---------- Automatische Beiträge im Kanal ---------- */
const SHARE = '🎁 Join me on Catdrop!\n\nOpen boxes, play the daily mini game and collect Telegram gifts.\n\n18+', he = x => String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), NOTE = '\n\n<i>18+ · Test phase: prizes are play items without real value.</i>';
const mask = s => [...String(s)].slice(0, 2).join('') + '***';
const POSTS = {
  test: () => ['share', '👋 <b>Catdrop is connected.</b>\n\nNews, promo codes and giveaway results will appear here.'],
  ev: x => x.d ? ['release', `🌙 <b>Release road: day ${x.d + 1} of 12</b>\n\nMini game of the day: <b>${he(x.game)}</b>\nFinish 3 tasks and open your gift before midnight (UTC).`] : ['release', `🚀 <b>The Catdrop Release has started!</b>\n\n12 days, 12 gifts, one big vault. First mini game: <b>${he(x.game)}</b>\n\n🐾 Collect paws, they are your tickets for the Release Giveaway.`],
  give: x => ['give', `🏆 <b>${he(x.name)}: the winners are drawn!</b>\n\n${x.wins.map(w => `• ${he(mask(w.name))}: ${he(w.g)}`).join('\n')}${x.n > x.wins.length ? `\n… and ${x.n - x.wins.length} more` : ''}`],
  code: x => ['share', `🎟 <b>New promo code</b>\n\n<code>${he(x.code)}</code>\n\nWorks ${x.max} times. Enter it in the Promo box.`]
};
let chQ = Promise.resolve(); const chanPost = x => { chQ = chQ.then(async () => { const c = eng.g.ch, m = POSTS[x.kind]; if (!c?.name || !m || !botName) return; const [pic, t] = m(x); let err = ''; try { await tg('sendPhoto', { chat_id: '@' + c.name, photo: `${URL_}/img/${pic}.jpg?v=1`, caption: t + (x.kind === 'test' ? '' : NOTE), parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: 'Open Catdrop', url: refLink() }]] } }); } catch (e) { err = String(e.message).replaceAll(TOKEN, '***').slice(0, 160); console.error('Kanal:', err); } if (eng.g.ch) { eng.g.ch.err = err; if (!err) eng.g.ch.at = Date.now(); eng.touch(); } await wait(3000); }); };
async function bot() {
  while (!botName) try { const b = await tg('getMe'); botName = b.username; mainApp = !!b.has_main_web_app; } catch (e) { console.error('Bot startet nicht. Stimmt BOT_TOKEN?', e.message); await wait(15000); }
  console.log('Bot verbunden: @' + botName);
  if (URL_) await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Spielen', web_app: { url: URL_ } } }).catch(e => console.error(e.message)); else console.error('APP_URL fehlt: In Railway unter Networking eine Domain erzeugen.');
  await tg('deleteWebhook').catch(() => {});
  for (let off = 0; ;) try {
    for (const x of await tg('getUpdates', { offset: off, timeout: 25, allowed_updates: ['message', 'business_connection'] })) {
      off = x.update_id + 1; if (x.business_connection) { bpLink(x.business_connection); continue; } const m = x.message; if (m?.chat?.type !== 'private' || !m.text) continue;
      const id = String(m.from.id), r = refOf(m.text.split(' ')[1]); if (r && r !== id && !eng.u[id]) { refs.set(id, r); if (refs.size > 1e5) refs.delete(refs.keys().next().value); }
      const bk = m.text.startsWith('/backpack') && bpUser(id, m.from.username), text = bk ? 'Dieser Account ist jetzt der Backpack. Gelesen werden nur Geschenke, die auf dem Profil sichtbar sind.' : m.text.startsWith('/id') ? `Deine Telegram-ID: ${id}` : 'Willkommen bei Catdrop! Tippe auf den Knopf, um die App zu öffnen.\n\nAb 18 Jahren. Gespielt wird mit Spielguthaben ohne echten Wert.';
      await tg('sendMessage', { chat_id: m.chat.id, text, ...(URL_ ? { reply_markup: { inline_keyboard: [[{ text: 'App öffnen', web_app: { url: URL_ } }]] } } : {}) }).catch(e => console.error(e.message));
    }
  } catch (e) { console.error('Bot:', String(e.message).replaceAll(TOKEN, '***')); await wait(4000); }
}
if (TOKEN) { setInterval(bpSync, 60000); setTimeout(() => { bpAuto(); bpSync(); }, 5000); bot(); } else console.log('Kein BOT_TOKEN gesetzt, der Bot ist aus.');
