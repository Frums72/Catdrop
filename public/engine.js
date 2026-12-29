// Spiel-Engine: alle Regeln, Zufall und Guthaben. Läuft auf dem Server (server.js)
// und in der Vorschau direkt im Browser. Beträge sind ganze Tausendstel (1000 = 1 GRAM).
import { GIFTS, PRICE_DATE } from './gifts.js';

/* ---------- Zufall: SHA-256 / HMAC, damit jede Runde nachprüfbar ist ---------- */
const KT = [], H0 = [];
{ const fr = x => (x - Math.floor(x)) * 4294967296 | 0; let n = 2; while (KT.length < 64) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) { if (H0.length < 8) H0.push(fr(Math.sqrt(n))); KT.push(fr(Math.cbrt(n))); } n++; } }
const enc = s => typeof s === 'string' ? new TextEncoder().encode(s) : s;
const shaB = m => {
  m = enc(m); const l = m.length, N = ((l + 8) >> 6) + 1, b = new Uint8Array(N * 64); b.set(m); b[l] = 128;
  const dv = new DataView(b.buffer); dv.setUint32(N * 64 - 8, Math.floor(l / 536870912)); dv.setUint32(N * 64 - 4, l << 3);
  const h = H0.slice(), w = new Int32Array(64), rr = (x, n) => x >>> n | x << 32 - n;
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4);
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ x >>> 3) + w[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ y >>> 10) | 0; }
    let [A, B, C, D, E, F, G, H] = h;
    for (let i = 0; i < 64; i++) { const t = H + (rr(E, 6) ^ rr(E, 11) ^ rr(E, 25)) + (E & F ^ ~E & G) + KT[i] + w[i] | 0, u = (rr(A, 2) ^ rr(A, 13) ^ rr(A, 22)) + (A & B ^ A & C ^ B & C) | 0; H = G; G = F; F = E; E = D + t | 0; D = C; C = B; B = A; A = t + u | 0; }
    [A, B, C, D, E, F, G, H].forEach((x, i) => h[i] = h[i] + x | 0);
  }
  const r = new Uint8Array(32), d = new DataView(r.buffer); h.forEach((x, i) => d.setInt32(i * 4, x)); return r;
};
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha256 = m => hex(shaB(m));
export const hmac = (k, m) => { k = enc(k); if (k.length > 64) k = shaB(k); const i = new Uint8Array(64).fill(54), o = new Uint8Array(64).fill(92); k.forEach((x, j) => { i[j] ^= x; o[j] ^= x; }); const c = (a, b) => { const r = new Uint8Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; }; return hex(shaB(c(o, shaB(c(i, enc(m)))))); };
export const toFloat = h => parseInt(h.slice(0, 13), 16) / 2 ** 52;
const seed = () => hex(crypto.getRandomValues(new Uint8Array(24)));

/* ---------- Einstellungen ---------- */
export const CFG = {
  start: 100000, daily: 25000, deals: 3, dealOff: .15, dealMax: 100000, freeNeed: 5000, minBet: 100, maxBet: 1000000,
  rocket: { edge: .96, k: .00013, wait: 8000, pause: 3500, max: 1000 },
  pvp: { count: 15000, spin: 7500, fee: .05 },
  mines: { edge: .96 }, race: { open: 15000, run: 14000, pause: 6000 }, upgrade: { edge: .95, max: .8, min: .001 },
  boxRtp: .72, boxRest: .2, refTk: 5, refDay: 50, winners: 250
};
export const PLINKO = {
  low: [10, 3, 1.6, 1.4, 1.1, 1, .5, 1, 1.1, 1.4, 1.6, 3, 10],
  mid: [33, 11, 4, 2, 1.1, .6, .3, .6, 1.1, 2, 4, 11, 33],
  high: [160, 24, 8, 2, .7, .2, .2, .2, .7, 2, 8, 24, 160]
};
// Boxen: Name, Preis in GRAM, Farbe, Gifts. Die ersten fünf Gifts sind auf dem Bild (das erste in der Mitte).
// Die Chancen berechnen sich automatisch aus den aktuellen Gift-Preisen.
export const BOOST = [1, 2, 3, 5, 10, 20, 50, 100];
export const BOXES = Object.fromEntries(`free24|Daily|0.1|#f5b524||nail-bracelet bonded-ring signet-ring diamond-ring snoop-dogg spring-basket pretty-posy mousse-cake fresh-socks money-pot mood-pack whip-cupcake ice-cream vice-cream instant-ramen chill-flame
free|Promo|0.1|#22a876||neko-helmet lol-pop spy-agaric tama-gadget desk-calendar durovs-glasses astral-shard perfume-bottle swiss-watch vintage-cigar snoop-dogg witch-hat swag-bag timeless-book stellar-rocket love-candle fine-pen jolly-chimp light-sword lush-bouquet input-key victory-medal happy-brownie mood-pack mirage-lamp
farm|Farm|0.1|#6d4bd8||plush-pepe ion-gem diamond-ring precious-peach heart-locket durovs-cap swiss-watch toy-bear eternal-rose flying-broom hanging-star winter-wreath candy-cane spy-agaric berry-box money-pot love-candle snoop-cigar creamy-bowl whip-cupcake lol-pop ice-cream
winter|Winter|3.5|#3a5bd8|LIMITED|resistance-dog ion-gem artisan-brick snow-mittens crystal-ball snow-globe santa-hat sleigh-bell jingle-bells winter-wreath ginger-cookie xmas-stocking candy-cane spiced-wine holiday-drink
hell|Hell|10|#d8431f|NEW|resistance-dog voodoo-doll precious-peach evil-eye tama-gadget hex-pot sharp-tongue mad-pumpkin love-potion electric-skull skull-flower flying-broom chill-flame
heaven|Heaven|10|#4a9fe0|NEW|resistance-dog precious-peach astral-shard diamond-ring faith-amulet eternal-rose sky-stilettos crystal-ball hanging-star moon-pendant lush-bouquet cookie-heart
movie|Movie|4|#d89a1f||mighty-arm durovs-glasses light-sword mini-oscar voodoo-doll heroic-helmet record-player genie-lamp myth-mask party-sparkler victory-medal instant-ramen star-notepad
telegram|Telegram|5|#c2404a||heart-locket bonded-ring party-sparkler big-year durovs-cap durovs-glasses input-key liberty-figure star-notepad mood-pack swag-bag
space|Space|6|#5a4be0||trapped-heart neko-helmet surge-board light-sword stellar-rocket astral-shard ion-gem heart-locket moon-pendant ionic-dryer crystal-ball hanging-star
adult|18+|7|#1f9a3f||stellar-rocket vintage-cigar love-potion sharp-tongue perfume-bottle snoop-cigar valentine-box sky-stilettos love-candle spiced-wine evil-eye fresh-socks
money|Money|8|#d83a8a||loot-bag money-pot swag-bag gem-signet swiss-watch low-rider diamond-ring signet-ring bow-tie top-hat clover-pin input-key
pepe|Pepe|15|#7a3fd8||kissed-frog money-pot genie-lamp plush-pepe evil-eye spy-agaric durovs-cap hypno-lollipop toy-bear ice-cream
black|Black|20|#8a8a92||durovs-cap neko-helmet heroic-helmet scared-cat astral-shard resistance-dog electric-skull top-hat snoop-cigar witch-hat bow-tie fresh-socks
onyx|Onyx Black|8|#6d7a80||plush-pepe loot-bag precious-peach heroic-helmet signet-ring scared-cat top-hat fine-pen record-player mood-pack fresh-socks
arm|Arm|2|#5a45e0||mighty-arm artisan-brick input-key jolly-chimp stellar-rocket toy-bear swiss-watch victory-medal fresh-socks instant-ramen
heart|Heart|2|#e0457a||heart-locket eternal-rose love-potion lush-bouquet nail-bracelet diamond-ring toy-bear cupid-charm trapped-heart valentine-box sakura-flower love-candle cookie-heart bunny-muffin homemade-cake
oscar|Oscar|4|#e0a81f||mini-oscar crystal-ball ginger-cookie victory-medal hex-pot light-sword record-player top-hat bow-tie party-sparkler
perfume|Perfume|4|#d8a040||perfume-bottle neko-helmet trapped-heart kissed-frog diamond-ring sakura-flower berry-box pretty-posy cookie-heart lush-bouquet
ring|Ring|8|#8a5ae0||bonded-ring diamond-ring signet-ring gem-signet nail-bracelet lucky-locket faith-amulet cookie-heart
gem|Gem|9|#3fb0e0||ion-gem astral-shard scared-cat gem-signet crystal-ball diamond-ring moon-pendant evil-eye
magic|Magic|10|#c04be0||astral-shard love-candle skull-flower genie-lamp love-potion magic-potion crystal-ball hex-pot witch-hat flying-broom
peach|Peach|15|#a08ab8||precious-peach ion-gem mini-oscar genie-lamp bonded-ring sakura-flower spring-basket mousse-cake
snoop|Snoop|15.15|#2fa84a||westside-sign vintage-cigar swag-bag low-rider snoop-dogg snoop-cigar
kitty|Kitty|20|#9ad82a||scared-cat mad-pumpkin swiss-watch sharp-tongue top-hat witch-hat neko-helmet jelly-bunny
cap|Cap|25|#c8ccd8||durovs-cap ion-gem precious-peach neko-helmet scared-cat bow-tie liberty-figure input-key
epic|Epic|50|#2fc04a||plush-pepe perfume-bottle ion-gem precious-peach durovs-cap swiss-watch toy-bear trapped-heart
vip|VIP|60|#f0b81f||algorithm-cup gem-signet swiss-watch mini-oscar loot-bag nail-bracelet diamond-ring toy-bear
release|Release|3|#f5b524||durovs-cap swiss-watch astral-shard genie-lamp crystal-ball ion-gem perfume-bottle diamond-ring toy-bear signet-ring magic-potion top-hat sharp-tongue party-sparkler lol-pop
elite|Elite|125|#8a3fe0||plush-pepe astral-shard heart-locket ion-gem precious-peach durovs-cap swiss-watch resistance-dog loot-bag mighty-arm`.split('\n').map(l => { const [id, n, p, c, tag, g] = l.split('|'); return [id, { n, p: Math.round(p * 1000), c, tag, g: g.split(' '), boost: id === 'farm' ? BOOST : [1], ...(id === 'free24' ? { free: 1 } : id === 'free' ? { code: 1 } : id === 'farm' ? { none: 1 } : id === 'release' ? { key: 1 } : {}) }]; }));
// sec: lim = jeden Tag neu, day = täglich, ext = einmalig
const TASKS = [
  { id: 'pvp', sec: 'lim', n: 25, t: 'Place 25 PvP bets', tk: 250, go: 'pvp', b: 'Go', i: 'sw' },
  { id: 'pvpw', sec: 'lim', n: 5, t: 'Win 5 PvP battles', tk: 500, go: 'pvp', b: 'Go', i: 'sw' },
  { id: 'rocket', sec: 'lim', n: 10, t: 'Play Rocket 10 times', tk: 50, go: 'rocket', b: 'Bet', i: 'rk' },
  { id: 'upgrade', sec: 'lim', n: 1, t: 'Try to Upgrade your gift 1 time', tk: 25, go: 'upgrade', b: 'Upgrade', i: 'up' },
  { id: 'box50', sec: 'lim', n: 3, t: 'Open 3 Farm Boxes with a x50 boost', tk: 400, go: 'home', b: 'Go', i: 'gift' },
  { id: 'box10', sec: 'lim', n: 5, t: 'Open 5 Farm Boxes with a x10 boost', tk: 150, go: 'home', b: 'Go', i: 'gift' },
  { id: 'box5', sec: 'lim', n: 10, t: 'Open 10 Farm Boxes with a x5 boost', tk: 150, go: 'home', b: 'Go', i: 'gift' },
  { id: 'race', sec: 'lim', n: 5, t: 'Bet in 5 races', tk: 50, go: 'race', b: 'Go', i: 'flag' },
  { id: 'inv', sec: 'day', n: 3, t: 'Send your referral link to 3 friends', tk: 5, go: 'inv2', b: 'Share', i: 'share' },
  { id: 'open', sec: 'day', n: 1, t: 'Open the app', tk: 1, go: 'home', b: 'Go', i: 'cal' },
  { id: 'story', sec: 'day', n: 1, t: 'Share Catdrop in your story', tk: 10, a: 'story', b: 'Share', i: 'share' },
  { id: 'tlim', sec: 'ext', n: 25, t: 'Complete 25 limited tasks', tk: 100, go: 'earn', b: 'Start', i: 'timer' },
  { id: 'tday', sec: 'ext', n: 100, t: 'Complete 100 daily tasks', tk: 250, go: 'earn', b: 'Start', i: 'cal' }
];
// VIP-Stufen: Gesamteinsatz, Tickets, Bonus in GRAM
/* Release-Event: 12 Tage. Jeden Tag ein Minispiel und vier wechselnde Aufgaben, drei davon öffnen das Tagesgeschenk.
   Jede Aufgabe bringt Pfoten. Pfoten sind die Lose für das Release Giveaway am Ende des Events. */
export const MINI = [['run', 'Rooftop Run'], ['catch', 'Gift Catch'], ['vault', 'Vault Crack'], ['memory', 'Memory Heist'], ['stack', 'Crate Tower'], ['sneak', 'Night Watch']];
const EVT = [
  [['evdi', 3, 'Play Dice 3 times', 'dice', 5], ['evpl', 5, 'Drop 5 balls in Plinko', 'plinko', 5], ['evsp', 5, 'Play Spins 5 times', 'spins', 5], ['evra', 2, 'Bet in Race 2 times', 'race', 5]],
  [['evarm', 2, 'Open the Arm box 2 times', 'box:arm', 10], ['evrk', 3, 'Cash out 3 times in Rocket at x1.5 or more', 'rocket', 10], ['evhe', 2, 'Open the Heart box 2 times', 'box:heart', 10], ['evmi', 2, 'Win 2 games of Mines', 'mines', 10]],
  [['evup', 1, 'Win an upgrade with a chance under 50%', 'upgrade', 25], ['evr5', 1, 'Cash out in Rocket at x5 or more', 'rocket', 25], ['evpvp', 1, 'Play a PvP battle', 'pvp', 25]],
  [['evmx', 1, 'Hit x10 in Mines', 'mines', 50], ['evcr', 1, 'Craft a gift', 'craft', 50], ['evbig', 1, 'Open a box worth 15 GRAM or more', 'home', 50]]
];
export const EV = {
  days: 12, need: 3, min: 1000, friend: 10, // Einsatz ab 1 GRAM
  tasks: d => [{ id: 'evgame', n: 1, t: MINI[d % 6][1], k: MINI[d % 6][0], paw: 8, min: 0 }, ...EVT.map((L, i) => { const [id, n, t, go, paw] = L[(d + (d / L.length | 0) * (i % 2)) % L.length]; return { id, n, t, go, paw, min: EV.min }; })],
  key: d => (d + 1) % 4 === 0 ? 1 : 0, // jeder vierte Tag hat einen Schlüssel
  gift: { p: .06, max: 12000, gram: [[200, 34], [300, 26], [500, 22], [1000, 12], [1500, 6]] }, // 6 % echtes Gift, sonst GRAM (Gewichte)
  streak: [{ n: 3, paw: 30, k: 0 }, { n: 7, paw: 100, k: 1 }, { n: 12, paw: 250, k: 2 }],
  turn: [{ n: 'Iron', v: 50000, paw: 15, k: 0, g: [100, 500] }, { n: 'Silver', v: 250000, paw: 50, k: 0, g: [500, 2000] }, { n: 'Gold', v: 1000000, paw: 150, k: 1, g: [2000, 8000] }, { n: 'Diamond', v: 5000000, paw: 500, k: 2, g: [10000, 40000] }],
  pool: ['durovs-cap', 'precious-peach', 'scared-cat', 'loot-bag', ...Array(6).fill('swiss-watch'), ...Array(10).fill('toy-bear'), ...Array(30).fill('')]
};
export const VIP = [['Iron', 1000, 1000, 0], ['Bronze', 5000, 2500, 10], ['Silver', 10000, 5000, 25], ['Gold', 25000, 10000, 50], ['Platinum', 50000, 25000, 100], ['Diamond', 250000, 100000, 500], ['Obsidian', 1000000, 500000, 2500]].map(([n, t, tk, g]) => ({ n, t: t * 1000, tk, g: g * 1000 }));
const vip = t => VIP.reduce((a, v, i) => t >= v.t ? i : a, -1);
const GIVES = [
  { k: 'w', every: 6048e5, n: 50, max: 250000, name: 'Weekly Giveaway', big: 1 },
  { k: 'h', every: 36e5, n: 12, max: 20000, name: 'Hourly Giveaway' },
  { k: 'd', every: 864e5, n: 50, only: 'swiss-watch', name: 'Daily Giveaway' },
  { k: 'v', every: 864e5, n: 15, only: 'durovs-cap', name: 'VIP Giveaway', vip: 1 }
];
// Preise der Wochen-Ranglisten
const LBP = ['plush-pepe', 'heart-locket', 'durovs-cap', 'precious-peach', 'precious-peach', 'nail-bracelet', 'nail-bracelet', 'loot-bag', 'swiss-watch', 'swiss-watch', 'diamond-ring', 'diamond-ring', 'signet-ring', 'signet-ring', 'toy-bear', 'toy-bear', 'toy-bear', 'trapped-heart', 'trapped-heart', 'trapped-heart'];
const PLB = ['heart-locket', 'resistance-dog', 'precious-peach', 'nail-bracelet', 'nail-bracelet', 'perfume-bottle', 'perfume-bottle', 'swiss-watch', 'swiss-watch', 'swiss-watch', ...Array(40).fill('trapped-heart')];
export const RACERS = [['plush-pepe', 50, 'Pepe'], ['resistance-dog', 20, 'Dog'], ['scared-cat', 12, 'Cat'], ['kissed-frog', 8, 'Frog'], ['jolly-chimp', 4, 'Chimp'], ['snoop-dogg', 2, 'Snoop']].map(([g, m, s]) => ({ g, m, s, p: .9724 / m }));
/* Spins: 25 Felder, 7 Symbole. Ab 7 gleichen gibt es einen Gewinn. Auszahlungen sind auf 95 % eingestellt. */
export const SYM = ['heart-locket', 'precious-peach', 'scared-cat', 'jolly-chimp', 'stellar-rocket', 'desk-calendar', 'artisan-brick'];
export const SPIN = { boost: .037, x: 10, dbl: 1.25, buy: 100, free: 13 };
export const PAY = (() => {
  const P = n => { let c = 1; for (let i = 0; i < n; i++) c = c * (25 - i) / (i + 1); return c * (1 / 7) ** n * (6 / 7) ** (25 - n); }, T = [[7, 8], [9, 10], [11, 25]].map(([a, b]) => { let x = 0; for (let n = a; n <= b; n++) x += P(n); return x; });
  const raw = [10, 6, 4, 2.5, 1.5, 1.2, 1].map(w => [w, w * 5, w * 40]), ev = raw.reduce((a, r) => a + r.reduce((b, v, i) => b + v * T[i], 0), 0), k = .95 / (1 + SPIN.boost * (SPIN.x - 1)) / ev;
  return raw.map(r => r.map(v => Math.floor(v * k * 100) / 100));
})();
/* Craft: Multiplikator zwischen lo und hi, im Schnitt 0,95 */
export const CRAFT = { safe: [.5, 2], normal: [.25, 8], risky: [.1, 100] };
const CA = Object.fromEntries(Object.entries(CRAFT).map(([k, [lo, hi]]) => { const E = a => { let s = 0; for (let i = 0; i < 4000; i++) s += lo * (hi / lo) ** (((i + .5) / 4000) ** a); return s / 4000; }; let a = .1, b = 200; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; E(m) > .95 ? a = m : b = m; } return [k, b]; }));
export const craftM = (k, u) => { const [lo, hi] = CRAFT[k]; return Math.floor(lo * (hi / lo) ** (u ** CA[k]) * 100) / 100; };

export class Oops extends Error {}
const no = m => { throw new Oops(m); };
const int = (x, a, b, m = 'Invalid amount') => Number.isSafeInteger(x) && x >= a && x <= b ? x : no(m);
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k) ? o[k] : null;
const f3 = x => (x / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 });
const mask = n => { const a = [...n]; return a.length < 4 ? a[0] + '**' : a.slice(0, 2).join('') + '***' + a.at(-1); };

export class Engine {
  constructor({ store, emit = () => {}, log = () => {}, now = Date.now, bots = false, admins = [] }) {
    Object.assign(this, { store, emit, log, now, bots, admins }); this.dirty = new Set();
    const all = store.load(); this.u = all.u || {};
    this.g = Object.assign({ prices: {}, gid: 1, serial: {}, give: {}, done: [], live: [], hist: [], round: 1, stat: { in: 0, out: 0 } }, all.g);
    this.g.week ??= this.week(); this.g.race ??= []; this.g.drops ??= {}; this.g.codes ??= {}; this.g.auto ??= {}; this.g.ch ??= null; this.g.odd ??= {}; this.g.wd ??= []; this.g.ev ??= null; this.g.set ??= { start: CFG.start, daily: CFG.daily }; this.g.gs ??= {}; this.g.days ??= []; this.g.fb ??= []; this.g.mode ??= 'games'; if (!this.g.m2) { this.g.m2 = 1; this.g.mode = 'games'; } this.g.real ??= []; this.g.sel ??= { n: '', a: '', c: '', l: '' };
    for (const w of this.g.wd) if (w.st === 'open' && this.u[w.uid]) { this.u[w.uid].inv.unshift({ i: w.i, g: w.g, n: w.n }); this.touch(this.u[w.uid]); } delete this.g.wd; delete this.g.stock; delete this.g.bp; this.touch(); // es gibt keine Auszahlungen
    if (!this.g.m1) { this.g.m1 = 1; delete this.g.codes.WELCOME; for (const G of Object.values(this.g.give)) if (G.name === 'New Year Giveaway') G.name = 'Weekly Giveaway'; } for (const G of Object.values(this.g.give)) if (!G.ev && G.big) G.name = 'Weekly Giveaway'; this.RQ = {};
    for (const u of Object.values(this.u)) { u.turn ??= 0; u.pp ??= 0; u.bonus ??= 0; u.tot ??= {}; u.vc ??= {}; u.dice ??= []; u.codes ??= []; u.ev ??= null; u.gs ??= {}; u.sb ??= 0; }
    for (const u of Object.values(this.u)) if (u.hold?.length) { // offene Einsätze nach Neustart zurück
      for (const h of u.hold) { u.bal += h.amt; u.inv.push(...h.gifts); this.note(u, 'Bet returned', h.amt); } u.hold = []; this.touch(u);
    }
    this.rocketNew(); this.raceNew(); this.room = { solo: this.roomNew('solo'), team: this.roomNew('team') }; this.gives(); this.flush();
  }
  touch(u) { this.dirty.add(u ? 'u:' + u.id : 'g'); }
  flush() { if (!this.dirty.size) return; this.store.save([...this.dirty].map(k => [k, k === 'g' ? this.g : this.u[k.slice(2)]])); this.dirty.clear(); }
  day() { return Math.floor(this.now() / 864e5); }
  week() { return Math.floor((this.now() / 864e5 + 3) / 7); }
  weekEnd() { return ((this.g.week + 1) * 7 - 3) * 864e5; }
  price(g) { return this.g.prices[g] ?? this.g.auto[g]?.p ?? GIFTS[g].p; } // von Hand gesetzt, sonst live, sonst Startwert
  // Neuer Marktpreis. Kleine Änderungen gelten sofort, große erst nach Bestätigung, extreme nur durch den Admin
  market(g, p) {
    if (!own(GIFTS, g) || !Number.isSafeInteger(p) || p < 100 || p > 1e11) return 'bad'; const o = this.g.auto[g]?.p ?? GIFTS[g].p, c = Math.max(p / o, o / p), w = this.g.odd[g], now = this.now();
    if (c > 1.25) { const same = w && Math.abs(w.p / p - 1) < .1, n = same ? w.n + 1 : 1, at = same ? w.at : now; if (c > 3 || n < 3 || now - at < 18e5) { this.g.odd[g] = { p, n, at, big: c > 3 }; this.touch(); return 'wait'; } }
    delete this.g.odd[g]; this.g.auto[g] = { p, at: now }; if (p !== o) this.pch = 1; this.touch(); return 'ok';
  }
  sendPrices() { this.pch = 0; this.emit(null, 'prices', { p: this.prices(), boxes: this.boxPub(), craftMin: this.craftMin(), at: this.priceAt() }); }
  priceAt() { return Math.max(0, ...Object.values(this.g.auto).map(x => x.at)); }
  prices() { return Object.fromEntries(Object.keys(GIFTS).map(g => [g, this.price(g)])); }
  mint(g) { const s = this.g.serial[g] = (this.g.serial[g] || 0) + 1, max = this.price(g) > 2e6 ? 30 : 2000; this.touch(); return { i: this.g.gid++, g, n: s * 617 % max + 1 }; } // Nummern, die es bei jeder Sammlung wirklich gibt
  note(u, t, d) { u.hist.unshift({ t, d, at: this.now(), b: u.bal }); u.hist.length = Math.min(u.hist.length, 100); this.log({ uid: u.id, t, d, bal: u.bal, at: this.now() }); this.touch(u); }
  add(u, d, t) { u.bal += d; this.note(u, t, d); }
  nm(u) { return u.anon ? 'Anonymous' : mask(u.name); }
  ph(u) { return u.anon ? '' : u.photo; }

  /* ---------- Nutzer ---------- */
  login({ id, name, photo = '', ref, un = '' }) {
    id = String(id); let u = this.u[id];
    if (!u) {
      u = this.u[id] = { id, name: name || 'Player', photo, bal: 0, sb: 0, gs: {}, tk: 0, ev: null, inv: [], hold: [], hist: [], pts: 0, free: 0, day: this.day(), dd: {}, cl: {}, spent: 0, limit: 0, pause: 0, ref: null, refs: 0, refTk: 0, refDay: 0, ss: seed(), cs: seed().slice(0, 12), nc: 0, turn: 0, pp: 0, bonus: 0, tot: {}, vc: {}, dice: [], codes: [], anon: false, age: false, at: this.now() };
      const r = ref != null && String(ref) !== id && this.u[String(ref)];
      if (r) { this.roll(r); u.ref = r.id; r.refs++; this.prog(r, 'inv'); const t = Math.min(CFG.refTk, CFG.refDay - r.refDay); if (t > 0) { r.tk += t; r.refTk += t; r.refDay += t; } this.touch(r); this.emit(r.id, 'me', this.me(r)); }
    } else { if (name) u.name = name; if (photo) u.photo = photo; }
    u.un = un; if (!u.sb) { u.sb = 1; this.dayRow().n++; if (this.g.set.start) this.add(u, this.g.set.start, 'Start balance'); } if (u.ld !== this.day()) { u.ld = this.day(); this.dayRow().u++; this.touch(); } u.sn = this.now(); this.roll(u); if (!u.dd.open) this.prog(u, 'open'); this.touch(u); this.flush(); return u;
  }
  roll(u) { const d = this.day(); if (u.day !== d) { Object.assign(u, { day: d, dd: {}, cl: {}, spent: 0, refDay: 0 }); if (u.nextLimit != null) { u.limit = u.nextLimit; delete u.nextLimit; } this.touch(u); } }
  evDay() { return this.g.ev ? this.day() - this.g.ev.d : -1; }
  // 'shop' = Gift-Shop, alle Spiele aus. 'games' = Spiele mit Spielguthaben, Shop aus. Beides zusammen gibt es nicht.
  shopOn() { return this.g.mode === 'shop'; }
  tasks() { return this.shopOn() ? TASKS.filter(t => SHOPT.has(t.id)) : TASKS; }
  evOn() { if (this.shopOn()) return false; const d = this.evDay(); return d >= 0 && d < EV.days; }
  evU(u) { const id = this.g.ev?.d ?? 0; if (u.ev?.id !== id) { u.ev = { id, days: {}, st: 0, last: -1, sc: {}, bd: -1, bx: {}, keys: u.ev?.keys || 0, paws: 0, got: {} }; this.touch(u); } const e = u.ev, d = this.evDay(); e.paws ??= 0; e.got ??= {}; if (e.bd !== d) { e.bd = d; e.bx = {}; } if (e.st && e.last < d - 1) e.st = 0; return e; }
  // Fortschritt einer Tagesaufgabe. Ist sie geschafft, gibt es sofort die Pfoten
  evProg(u, k, v) { if (!this.evOn()) return; const t = EV.tasks(this.evDay()).find(x => x.id === k); if (!t || v < t.min) return; this.roll(u); if ((u.dd[k] || 0) >= t.n) return; this.prog(u, k); if (u.dd[k] === t.n) { this.paw(u, t.paw); if (k !== 'evgame') this.emit(u.id, 'pawt', { n: t.paw, t: t.t }); } }
  paw(u, n) { this.evU(u).paws += n; const G = this.g.give['ev' + this.g.ev?.d]; if (G) { G.ent[u.id] = (G.ent[u.id] || 0) + n; this.touch(); } this.touch(u); }
  evPub() { return { d: this.evDay(), on: this.evOn(), end: this.g.ev ? (this.g.ev.d + EV.days) * 864e5 : 0, days: EV.days, need: EV.need, min: EV.min, tasks: EV.tasks(Math.max(0, Math.min(EV.days - 1, this.evDay()))), keysAt: [...Array(EV.days)].map((_, i) => EV.key(i)), friend: EV.friend, give: this.g.give['ev' + this.g.ev?.d] ? 'ev' + this.g.ev.d : '', gn: EV.pool.length, streak: EV.streak, turn: EV.turn }; }
  // Meldung für den Telegram-Kanal (verschickt der Server)
  chan(kind, x = {}) { const c = this.g.ch; if (c?.on && c[kind] !== false) this.emit(null, '#chan', { kind, ...x }); }
  // NFT-Lager (Testmodus): frei ist, was nicht schon für eine offene Anfrage reserviert ist
  dayRow() { const d = this.day(), L = this.g.days; if (L[0]?.d !== d) { L.unshift({ d, u: 0, n: 0, i: 0, o: 0 }); L.length = Math.min(L.length, 30); } return L[0]; }
  // Zählt Einsatz (i) und Gewinn (o) je Spiel, für den Spieler und für alle
  track(u, g, i, o) { for (const T of [u.gs, this.g.gs]) { const x = T[g] ??= { n: 0, i: 0, o: 0, b: 0 }; if (i) { x.n++; x.i += i; } x.o += o; x.b = Math.max(x.b, o); } const d = this.dayRow(); d.i += i; d.o += o; this.touch(u); this.touch(); }
  // Drei Angebote am Tag, für alle gleich
  deals() { const d = this.day(); if (this.dl?.d !== d) { const L = Object.keys(GIFTS).filter(g => this.price(g) <= CFG.dealMax && this.price(g) >= 1000), l = []; for (let k = 0; l.length < CFG.deals && k < 60; k++) { const g = L[Math.floor(toFloat(hmac('deal', d + ':' + k)) * L.length)]; if (g && !l.includes(g)) l.push(g); } this.dl = { d, l }; } return this.dl.l.map(g => ({ g, p: Math.floor(this.price(g) * (1 - CFG.dealOff)) })); }
  // Tester sehen die Demo der Einzahlung. Sie schreibt nur Spielguthaben gut, es gibt keine Zahlung
  tester(u) { return !!u.tst || this.admins.includes(u.id); }
  me(u) {
    this.roll(u);
    return { id: u.id, name: u.name, photo: u.photo, bal: u.bal, tk: u.tk, inv: u.inv, free: u.free, ev: this.evU(u), dd: u.dd, cl: u.cl, spent: u.spent, limit: u.limit, nextLimit: u.nextLimit, pause: u.pause, refs: u.refs, refTk: u.refTk, refDay: u.refDay, anon: u.anon, age: u.age, pts: u.pts, pp: u.pp, turn: u.turn, vip: vip(u.turn), rf: u.rf === this.day(), db: u.db?.d === this.day() ? u.db.l : [], vc: u.vc, bonus: Math.floor(u.bonus), tot: u.tot, dice: u.dice, seed: { hash: sha256(u.ss), cs: u.cs, nc: u.nc }, admin: this.admins.includes(u.id), tst: this.tester(u), mines: u.mines ? this.minesPub(u.mines) : null };
  }
  boot(u) { return { me: this.me(u), prices: this.prices(), priceDate: PRICE_DATE, priceAt: this.priceAt(), boxes: this.boxPub(), deals: this.deals(), set: this.g.set, mode: this.g.mode, real: this.realPub(), sel: this.g.sel, tasks: this.tasks(), vips: VIP, pay: PAY, race: this.racePub(), craftMin: this.craftMin(), ev: this.evPub(), freeNeed: CFG.freeNeed, dayEnd: (this.day() + 1) * 864e5, weekEnd: this.weekEnd(), rocket: this.rocketPub(), pvp: { solo: this.roomPub('solo'), team: this.roomPub('team') }, live: this.g.live, drops: this.g.drops, bigEnd: (Math.floor(this.now() / 6048e5) + 1) * 6048e5, plb: PLB, lbp: LBP, now: this.now() }; }
  rng(u) { const n = u.nc++; let i = 0; this.touch(u); return () => toFloat(hmac(u.ss, `${u.cs}:${n}:${i++}`)); }

  // Einsatz abbuchen: Guthaben und/oder Gifts aus dem Rucksack
  stake(u, amt = 0, gids = [], min = CFG.minBet) {
    int(amt, 0, CFG.maxBet); if (!Array.isArray(gids) || gids.length > 12) no('Too many gifts');
    if (u.pause > this.now()) no('Your break is still active');
    const gs = [...new Set(gids)].map(i => u.inv.find(x => x.i === i) || no('Gift not found')), v = amt + gs.reduce((a, x) => a + this.price(x.g), 0);
    if (v < min) no('Minimum bet is ' + f3(min)); if (amt > u.bal) no('Not enough balance');
    this.roll(u); if (u.limit && u.spent + v > u.limit) no('You reached your daily limit');
    u.bal -= amt; u.inv = u.inv.filter(x => !gs.includes(x)); this.touch(u); return { amt, gifts: gs, v };
  }
  played(u, v, k) { this.track(u, k, v, 0); if (this.evOn() && u.ref && !u.refEv && u.turn + v >= 5000 && this.u[u.ref]) { u.refEv = 1; const r = this.u[u.ref]; this.paw(r, EV.friend); this.emit(r.id, 'pawt', { n: EV.friend, t: 'Your friend started playing' }); } u.spent += v; u.pts += v; u.turn += v; u.bonus += v * .0025; this.g.stat.in += v; this.touch(u); this.touch(); }
  prog(u, k) { this.roll(u); u.dd[k] = (u.dd[k] || 0) + 1; this.touch(u); }
  win(u, g, t, k) { if (k) this.track(u, k, 0, this.price(g)); const x = this.mint(g); u.inv.unshift(x); this.g.stat.out += this.price(g); this.note(u, `${t}: ${GIFTS[g].n}`, 0); return x; }
  evPrize(u, gram, p, why) { const R = this.rng(u); let r = R(); if (r < p) { const L = Object.keys(GIFTS).filter(g => this.price(g) <= EV.gift.max), g = L[Math.floor(R() * L.length)]; if (g) return { gift: this.win(u, g, why), gram: 0 }; } r = R() * gram.reduce((a, x) => a + x[1], 0); const v = (gram.find(x => (r -= x[1]) < 0) || gram[0])[0]; this.out(u, v, why); return { gift: null, gram: v }; }
  showLive(u, g, n = 0) { this.g.live.unshift({ g, n, by: this.nm(u) }); this.g.live.length = Math.min(this.g.live.length, 16); this.touch(); this.emit(null, 'live', this.g.live[0]); }
  out(u, v, t, k) { if (k) this.track(u, k, 0, v); this.g.stat.out += v; this.touch(); this.add(u, v, t); }

  act(id, a, d = {}) {
    const u = this.u[id] || no('Please reopen the app'), fn = Object.hasOwn(A, a) ? A[a] : no('Unknown action');
    if (!d || typeof d !== 'object') d = {};
    if (u.ban) no('Your account is blocked'); if (!u.age && a !== 'age') no('Please confirm your age first');
    if (this.shopOn() && !SHOPA.has(a)) no('Games are switched off'); this.roll(u); const r = fn.call(this, u, d) || {}; this.flush(); return { ...r, me: this.me(u) };
  }

  /* ---------- Rocket ---------- */
  rocketNew() { const s = seed(); this.R = { id: this.g.round++, ph: 'wait', at: this.now(), seed: s, hash: sha256(s), bets: this.RQ }; this.RQ = {}; for (const b of Object.values(this.R.bets)) { const u = this.u[b.uid]; for (const h of u.hold) if (h.k === 'rq') h.k = 'rocket'; this.touch(u); } this.touch(); this.ch = 1; }
  rocketPub() { const R = this.R, e = R.ph === 'end'; return { id: R.id, ph: R.ph, at: R.at, hash: R.hash, seed: e ? R.seed : null, crash: e ? R.crash : null, hist: this.g.hist, now: this.now(), bets: [...Object.values(this.RQ).map(b => [b, 1]), ...Object.values(R.bets).map(b => [b, 0])].map(([{ uid, name, photo, v, out, gifts, auto }, q]) => ({ uid, name, photo, v, out, q, auto, g: gifts.map(x => ({ g: x.g, n: x.n })) })) }; }
  rocketM(t) { return Math.floor(Math.exp(CFG.rocket.k * t) * 100) / 100; }
  rocketOut(b, m) { const u = this.u[b.uid]; b.out = m; u.hold = u.hold.filter(h => h.k !== 'rocket'); const w = Math.floor(b.v * m); if (m >= 1.5) this.evProg(u, 'evrk', b.v); if (m >= 5) this.evProg(u, 'evr5', b.v); this.out(u, w, `Rocket x${m.toFixed(2)}`, 'rocket'); this.ch = 1; return w; }
  rocketTick() {
    const R = this.R, t = this.now() - R.at, c = CFG.rocket;
    if (R.ph === 'wait' && t >= c.wait) {
      R.crash = Math.max(1, Math.min(c.max, Math.floor(c.edge / (1 - toFloat(hmac(R.seed, 'rocket:' + R.id))) * 100) / 100)); R.ph = 'fly'; R.at = this.now(); this.ch = 1;
      for (const b of Object.values(R.bets)) { const u = this.u[b.uid]; this.played(u, b.v, 'rocket'); this.prog(u, 'rocket'); }
    } else if (R.ph === 'fly') {
      const m = this.rocketM(t), dead = m >= R.crash;
      for (const b of Object.values(R.bets)) if (!b.out && b.auto && b.auto <= Math.min(m, R.crash)) { const w = this.rocketOut(b, b.auto); this.emit(b.uid, 'me', this.me(this.u[b.uid])); this.emit(b.uid, 'toast', 'Escaped! +' + f3(w)); }
      if (dead) { R.ph = 'end'; R.at = this.now(); this.ch = 1; this.g.hist.unshift(R.crash); this.g.hist.length = Math.min(this.g.hist.length, 15); this.touch();
        for (const b of Object.values(R.bets)) if (!b.out) { const u = this.u[b.uid]; u.hold = u.hold.filter(h => h.k !== 'rocket'); this.note(u, 'Rocket lost', 0); this.emit(b.uid, 'me', this.me(u)); } }
    } else if (R.ph === 'end' && t >= c.pause) this.rocketNew();
  }

  /* ---------- PvP ---------- */
  roomNew(mode) { const s = seed(); this.touch(); return { id: this.g.round++, mode, ph: 'open', at: this.now(), seed: s, hash: sha256(s), ents: [], ch: 1 }; }
  roomPub(m) { const r = this.room[m], s = r.ph === 'spin'; return { id: r.id, mode: m, ph: r.ph, at: r.at, end: r.end, hash: r.hash, seed: s ? r.seed : null, r: s ? r.r : null, win: s ? r.win : null, now: this.now(), last: this.g['last_' + m] || null, top: this.g.topday?.day === this.day() ? this.g.topday : null, ents: r.ents.map(({ uid, name, photo, v, side, gifts, bot }) => ({ uid, name, photo, v, side, bot, gifts: gifts.map(x => ({ g: x.g, n: x.n, p: this.price(x.g) })) })) }; }
  roomTick(m) {
    const r = this.room[m], now = this.now(), t = now - r.at, sum = a => a.reduce((x, e) => x + e.v, 0);
    if (r.ph === 'open') {
      const ready = m === 'solo' ? r.ents.length > 1 : new Set(r.ents.map(e => e.side)).size > 1;
      if (ready) { r.ph = 'count'; r.at = now; r.end = now + CFG.pvp.count; r.ch = 1; }
      else if (this.bots && r.ents.length && t > 4000) { const h = r.ents[0]; r.ents.push({ uid: 'bot', bot: 1, name: 'Test bot', photo: '', v: Math.max(100, Math.round(h.v * (.5 + Math.random()) / 100) * 100), gifts: [], side: h.side === 0 ? 1 : 0 }); r.ch = 1; }
    } else if (r.ph === 'count' && now >= r.end) {
      r.ph = 'spin'; r.at = now; r.r = toFloat(hmac(r.seed, 'pvp:' + r.id)); let x = r.r * sum(r.ents); r.ch = 1;
      if (m === 'solo') { r.win = r.ents.at(-1).uid; for (const e of r.ents) if ((x -= e.v) < 0) { r.win = e.uid; break; } }
      else r.win = x < sum(r.ents.filter(e => !e.side)) ? 0 : 1;
      for (const e of r.ents) if (!e.bot) { this.played(this.u[e.uid], e.v, 'pvp'); this.prog(this.u[e.uid], 'pvp'); this.evProg(this.u[e.uid], 'evpvp', e.v); this.u[e.uid].pp += Math.round(e.v * .07); }
    } else if (r.ph === 'spin' && t >= CFG.pvp.spin) {
      const tot = sum(r.ents), W = r.ents.filter(e => m === 'solo' ? e.uid === r.win : e.side === r.win), ws = sum(W);
      for (const e of r.ents) if (!e.bot) { const u = this.u[e.uid]; u.hold = u.hold.filter(h => h.k !== m); }
      for (const e of W) if (!e.bot) {
        const u = this.u[e.uid], pay = m === 'solo' ? tot * (1 - CFG.pvp.fee) : e.v / ws * tot * (1 - CFG.pvp.fee); e.pay = Math.floor(pay); this.track(u, 'pvp', 0, e.pay); this.prog(u, 'pvpw'); if (pay >= e.v * 1.1) u.pp += Math.round((pay - e.v) * .03);
        if (m === 'solo') { const gs = r.ents.flatMap(x => x.gifts), gram = tot - sum(gs.map(x => ({ v: this.price(x.g) }))); u.inv.unshift(...gs); this.g.stat.out += sum(gs.map(x => ({ v: this.price(x.g) }))); this.out(u, Math.max(0, Math.floor(gram - tot * CFG.pvp.fee)), 'PvP Solo won'); }
        else this.out(u, Math.floor(e.v / ws * tot * (1 - CFG.pvp.fee)), 'PvP Team won');
      }
      for (const e of W) e.pay ??= Math.floor(e.v / ws * tot * (1 - CFG.pvp.fee));
      const L = this.g['last_' + m] = { id: r.id, name: m === 'solo' ? W[0].name : r.win ? 'Fire' : 'Ice', photo: W[0].photo, uid: W[0].uid, bot: W[0].bot, win: r.win, v: Math.floor(tot * (1 - CFG.pvp.fee)), pct: ws / tot, day: this.day(), sides: [0, 1].map(s => sum(r.ents.filter(e => e.side === s))), pays: r.ents.map(e => ({ uid: e.uid, name: e.name, photo: e.photo, bot: e.bot, side: e.side, v: e.v, pay: e.pay || 0 })).sort((a, b) => b.pay - a.pay).slice(0, 30) };
      if (m === 'solo' && !(this.g.topday?.day === L.day && this.g.topday.v >= L.v)) this.g.topday = { name: L.name, v: L.v, pct: L.pct, day: L.day }; this.emit(null, 'pvpend', { m, L });
      for (const e of r.ents) if (!e.bot) { const u = this.u[e.uid]; if (!W.includes(e)) this.note(u, 'PvP lost', 0); this.touch(u); this.emit(e.uid, 'me', this.me(u)); }
      this.room[m] = this.roomNew(m);
    }
    if (this.room[m].ch) { this.room[m].ch = 0; this.emit(null, 'pvp', this.roomPub(m)); }
  }

  /* ---------- Race ---------- */
  raceNew() { const s = seed(); this.C = { id: this.g.round++, ph: 'open', at: this.now(), seed: s, hash: sha256(s), bets: {} }; this.touch(); this.cc = 1; }
  racePub() { const C = this.C, o = C.ph === 'open'; return { id: C.id, ph: C.ph, at: C.at, hash: C.hash, seed: o ? null : C.seed, order: o ? null : C.order, now: this.now(), hist: this.g.race, bets: Object.values(C.bets).map(({ uid, name, photo, v, r, pay }) => ({ uid, name, photo, v, r, pay })) }; }
  raceTick() {
    const C = this.C, t = this.now() - C.at;
    if (C.ph === 'open' && t >= CFG.race.open) {
      const left = RACERS.map((r, i) => [i, r.p]); C.order = []; let k = 0;
      while (left.length) { let x = toFloat(hmac(C.seed, `race:${C.id}:${k++}`)) * left.reduce((a, b) => a + b[1], 0), j = left.findIndex(b => (x -= b[1]) < 0); if (j < 0) j = left.length - 1; C.order.push(left.splice(j, 1)[0][0]); }
      C.ph = 'run'; C.at = this.now(); this.cc = 1; for (const b of Object.values(C.bets)) { this.played(this.u[b.uid], b.v, 'race'); this.prog(this.u[b.uid], 'race'); this.evProg(this.u[b.uid], 'evra', b.v); }
    } else if (C.ph === 'run' && t >= CFG.race.run) {
      C.ph = 'end'; C.at = this.now(); this.cc = 1; const w = C.order[0]; this.g.race.unshift(w); this.g.race.length = Math.min(this.g.race.length, 12); this.touch();
      for (const b of Object.values(C.bets)) { const u = this.u[b.uid]; u.hold = u.hold.filter(h => h.k !== 'race'); b.pay = b.r === w ? b.v * RACERS[w].m : 0; if (b.pay) this.out(u, b.pay, `Race x${RACERS[w].m}`, 'race'); else this.note(u, 'Race lost', 0); this.emit(b.uid, 'me', this.me(u)); }
    } else if (C.ph === 'end' && t >= CFG.race.pause) this.raceNew();
    if (this.cc) { this.cc = 0; this.emit(null, 'race', this.racePub()); }
  }
  craftMin() { const c = Math.min(...Object.keys(GIFTS).map(g => this.price(g))); return Object.fromEntries(Object.entries(CRAFT).map(([k, [lo]]) => [k, Math.ceil(c / lo)])); }
  spin1(R) { const c = [...Array(25)].map(() => Math.floor(R() * 7)), n = SYM.map((_, i) => c.filter(x => x === i).length); return { c, m: n.reduce((a, x, i) => a + (x > 10 ? PAY[i][2] : x > 8 ? PAY[i][1] : x > 6 ? PAY[i][0] : 0), 0) }; }

  /* ---------- Mines ---------- */
  minesM(mn, n) { let x = CFG.mines.edge; for (let i = 0; i < n; i++) x *= (25 - i) / (25 - mn - i); return n ? Math.floor(x * 100) / 100 : 1; }
  minesPub(g) { const n = g.open.length; return { v: g.v, mn: g.mn, open: g.open, m: this.minesM(g.mn, n), next: n < 25 - g.mn ? this.minesM(g.mn, n + 1) : null, ms: g.over ? g.ms : null, over: g.over || 0 }; }
  minesEnd(u, w) { const g = u.mines; g.over = w ? 1 : 2; const r = this.minesPub(g); u.mines = null; if (w) { r.pay = Math.floor(g.v * r.m); this.out(u, r.pay, `Mines x${r.m.toFixed(2)}`, 'mines'); this.prog(u, 'mines'); this.evProg(u, 'evmi', g.v); if (r.m >= 10) this.evProg(u, 'evmx', g.v); } else this.note(u, 'Mines lost', 0); return { game: r }; }

  /* ---------- Boxen ---------- */
  table(id, b = 1) { const B = BOXES[id], s = (B.none ? .9 : CFG.boxRtp) / B.g.length, rows = B.g.map(g => ({ g, p: s * B.p * b / this.price(g) })), sum = rows.reduce((a, r) => a + r.p, 0); if (sum > 1) rows.forEach(r => r.p /= sum); return { rows, rest: Math.max(0, 1 - sum), gram: B.none ? 0 : Math.round(B.p * b * CFG.boxRest) }; }
  boxPub() { return Object.entries(BOXES).map(([id, b]) => ({ id, n: b.n, p: b.p, free: b.free || 0, code: b.code || 0, key: b.key || 0, none: b.none || 0, c: b.c, tag: b.tag, art: b.g.slice(0, 5), boost: b.boost, t: Object.fromEntries(b.boost.map(x => [x, this.table(id, x)])) })); }

  /* ---------- Giveaways und Rangliste ---------- */
  gives() {
    const now = this.now();
    for (const d of GIVES) {
      const x = Math.floor(now / d.every), id = d.k + x; if (this.g.give[id]) continue;
      const pool = d.only ? [d.only] : Object.keys(GIFTS).filter(g => this.price(g) <= d.max), pz = [...Array(d.n)].map(() => this.mint(pool[Math.floor(Math.random() * pool.length)])).sort((a, b) => this.price(b.g) - this.price(a.g)), s = seed();
      this.g.give[id] = { id, name: d.name, big: d.big || 0, vip: d.vip ?? -1, end: (x + 1) * d.every, pz, ent: {}, seed: s, hash: sha256(s) }; this.touch(); this.emit(null, 'gives', 1);
    }
    if (this.evOn() && !this.g.give['ev' + this.g.ev.d]) { // großes Gewinnspiel zum Event: Lose sind die gesammelten Pfoten
      const id = 'ev' + this.g.ev.d, s = seed(), small = Object.keys(GIFTS).filter(g => this.price(g) <= 12000), pz = EV.pool.map(g => this.mint(g || small[Math.floor(Math.random() * small.length)])).sort((a, b) => this.price(b.g) - this.price(a.g)), ent = {};
      for (const u of Object.values(this.u)) if (u.ev?.id === this.g.ev.d && u.ev.paws) ent[u.id] = u.ev.paws; this.g.give[id] = { id, name: 'Release Giveaway', ev: 1, big: 1, vip: -1, end: (this.g.ev.d + EV.days) * 864e5, pz, ent, seed: s, hash: sha256(s) }; this.touch(); this.emit(null, 'gives', 1); this.emit(null, 'event', this.evPub());
    }
    for (const G of Object.values(this.g.give)) if (G.end <= now) {
      const e = Object.entries(G.ent), wins = []; let i = 0;
      for (const p of G.pz) { if (!e.length) break; let x = toFloat(hmac(G.seed, 'give:' + i++)) * e.reduce((a, y) => a + y[1], 0), k = e.findIndex(y => (x -= y[1]) < 0); if (k < 0) k = e.length - 1; const u = this.u[e.splice(k, 1)[0][0]]; if (!u) continue; u.inv.unshift(p); this.note(u, `${G.name}: ${GIFTS[p.g].n}`, 0); wins.push({ name: this.nm(u), g: p.g, n: p.n }); this.emit(u.id, 'me', this.me(u)); this.emit(u.id, 'toast', `You won ${GIFTS[p.g].n}!`); }
      if (G.big && wins.length) this.chan('give', { name: G.name, wins: wins.slice(0, 5).map(w => ({ name: w.name, g: GIFTS[w.g].n })), n: wins.length }); this.g.dn = (this.g.dn || 0) + 1; this.g.done.unshift({ name: G.name, end: G.end, wins, hash: G.hash, seed: G.seed }); this.g.done.length = Math.min(this.g.done.length, 5); delete this.g.give[G.id]; this.touch(); this.emit(null, 'gives', 1);
    }
    if (this.week() !== this.g.week) {
      this.rank().slice(0, CFG.winners).forEach((u, i) => { if (LBP[i]) this.win(u, LBP[i], `Leaderboard place ${i + 1}`); else u.tk += 100; this.touch(u); });
      this.prank().slice(0, PLB.length).forEach((u, i) => this.win(u, PLB[i], `PvP leaderboard place ${i + 1}`));
      for (const u of Object.values(this.u)) if (u.pts || u.pp) { u.pts = u.pp = 0; this.touch(u); } this.g.week = this.week(); this.touch(); this.emit(null, 'week', this.weekEnd());
    }
  }
  rank() { return Object.values(this.u).filter(u => u.pts > 0 && !u.ban).sort((a, b) => b.pts - a.pts); }
  prank() { return Object.values(this.u).filter(u => u.pp > 0 && !u.ban).sort((a, b) => b.pp - a.pp); }
  /* ---------- Gift-Shop: zeigt die Gifts, die der Betreiber in Telegram verkauft. Bezahlt und geliefert wird direkt in Telegram, hier läuft kein Geld durch. ---------- */
  realPub() { return this.shopOn() && this.g.sel.n && this.g.sel.a && this.g.sel.c ? this.g.real.map(({ i, g, n, p }) => ({ i, g, n, p })) : []; }
  shopPush() { this.touch(); this.emit(null, 'real', { real: this.realPub(), sel: this.g.sel }); }
  // Neuer Besitzer auf der Gift-Seite heißt: verkauft oder verschickt. Dann verschwindet es aus dem Shop
  owner(i, name) { const x = this.g.real.find(y => y.i === i); if (!x || !name) return null; x.chk = this.now(); this.touch(); if (!x.own) { x.own = name; return null; } if (x.own === name) return null; this.g.real = this.g.real.filter(y => y !== x); this.shopPush(); this.flush(); return x; }
  idle() { return !Object.keys(this.R.bets).length && !Object.keys(this.RQ).length && !this.room.solo.ents.length && !this.room.team.ents.length && !Object.keys(this.C.bets).length; }
  tick() { if (this.shopOn() && this.idle()) { if (this.now() - (this.gt || 0) > 1000) { this.gt = this.now(); this.ed = undefined; if (this.pch && this.now() - (this.pt || 0) > 3e4) { this.pt = this.now(); this.sendPrices(); } } this.flush(); return; } this.rocketTick(); this.roomTick('solo'); this.roomTick('team'); this.raceTick(); if (this.ch) { this.ch = 0; this.emit(null, 'rocket', this.rocketPub()); } if (this.now() - (this.gt || 0) > 1000) { this.gt = this.now(); if (this.ed !== this.evDay()) { if (this.ed !== undefined) { this.emit(null, 'event', this.evPub()); if (this.evOn()) this.chan('ev', { d: this.ed < 0 ? 0 : this.evDay(), game: EV.tasks(this.evDay())[0].t }); } this.ed = this.evDay(); } this.gives(); if (this.pch && this.now() - (this.pt || 0) > 3e4) { this.pt = this.now(); this.sendPrices(); } } this.flush(); }
}

// Im Shop-Modus erlaubt: nichts mit Einsatz oder Zufall. rout, rback, pleave und mout beenden nur, was schon lief
const SHOPA = new Set(['age', 'task', 'story', 'hist', 'fb', 'fbl', 'anon', 'adm', 'rout', 'rback', 'pleave', 'mout']), SHOPT = new Set(['inv', 'open', 'story', 'tday']);
/* ---------- Alles, was ein Spieler tun kann ---------- */
const A = {
  age(u) { u.age = true; this.touch(u); },
  rbet(u, d) {
    const R = this.R, q = R.ph !== 'wait', to = q ? this.RQ : R.bets; if (to[u.id]) no('You are already in');
    const auto = d.auto ? +d.auto : 0; if (auto && !(auto >= 1.01 && auto <= CFG.rocket.max)) no('Auto cash out starts at x1.01');
    const s = this.stake(u, d.amt, d.gids); u.hold.push({ k: q ? 'rq' : 'rocket', amt: s.amt, gifts: s.gifts }); this.note(u, 'Rocket bet', -s.amt);
    to[u.id] = { uid: u.id, name: this.nm(u), photo: this.ph(u), v: s.v, gifts: s.gifts, auto: Math.floor(auto * 100) / 100, out: 0 }; this.ch = 1;
  },
  rback(u) { const q = this.RQ[u.id], S = q ? this.RQ : this.R.bets; if (!S[u.id] || !q && this.R.ph !== 'wait') no('Too late'); const h = u.hold.find(x => x.k === (q ? 'rq' : 'rocket')); u.hold = u.hold.filter(x => x !== h); u.inv.unshift(...h.gifts); this.add(u, h.amt, 'Rocket bet returned'); delete S[u.id]; this.ch = 1; },
  rout(u) { const R = this.R, b = R.bets[u.id]; if (R.ph !== 'fly' || !b || b.out) no('Too late'); const m = this.rocketM(this.now() - R.at); if (m >= R.crash) no('Too late, busted!'); return { win: this.rocketOut(b, m), m }; },
  pjoin(u, d) {
    const r = own(this.room, d.mode) || no('Unknown mode'); if (r.ph === 'spin' || r.ph === 'count' && r.end - this.now() < 1500) no('Wait for the next round');
    const e = r.ents.find(x => x.uid === u.id), side = d.mode === 'team' ? (e ? e.side : d.side === 1 ? 1 : 0) : null;
    if (r.ents.length > 49 && !e) no('The round is full'); const s = this.stake(u, d.amt, d.gids); u.hold.push({ k: d.mode, amt: s.amt, gifts: s.gifts }); this.note(u, 'PvP bet', -s.amt);
    if (e) { e.v += s.v; e.gifts.push(...s.gifts); } else { if (!r.ents.length) r.at = this.now(); r.ents.push({ uid: u.id, name: this.nm(u), photo: this.ph(u), v: s.v, gifts: s.gifts, side }); } r.ch = 1;
  },
  pleave(u, d) { const r = own(this.room, d.mode); if (!r || r.ph !== 'open' || !r.ents.some(e => e.uid === u.id)) no('The round has started'); for (const h of u.hold.filter(x => x.k === d.mode)) { u.inv.unshift(...h.gifts); this.add(u, h.amt, 'PvP bet returned'); } u.hold = u.hold.filter(x => x.k !== d.mode); r.ents = r.ents.filter(e => e.uid !== u.id); r.ch = 1; },
  cbet(u, d) { const C = this.C; if (C.ph !== 'open' || this.now() - C.at > CFG.race.open - 400) no('Wait for the next race'); if (C.bets[u.id]) no('You are already in'); const r = int(d.r, 0, 5, 'Select a racer'), s = this.stake(u, d.amt, d.gids); u.hold.push({ k: 'race', amt: s.amt, gifts: s.gifts }); this.note(u, 'Race bet', -s.amt); C.bets[u.id] = { uid: u.id, name: this.nm(u), photo: this.ph(u), v: s.v, r }; this.cc = 1; },
  dice(u, d) { const c = int(d.c, 100, 9500, 'Chance must be 1 to 95 %'), s = this.stake(u, d.amt, d.gids), r = Math.floor(this.rng(u)() * 10000), win = d.hi ? r >= 10000 - c : r < c, m = Math.floor(980000 / c) / 100; this.played(u, s.v, 'dice'); this.evProg(u, 'evdi', s.v); this.note(u, 'Dice bet', -s.amt); const w = win ? Math.floor(s.v * m) : 0; if (win) this.out(u, w, `Dice x${m.toFixed(2)}`, 'dice'); else this.note(u, 'Dice lost', 0); u.dice.unshift([r, win ? 1 : 0]); u.dice.length = Math.min(u.dice.length, 8); return { r, win, m, pay: w }; },
  spin(u, d) {
    const b = int(d.amt, CFG.minBet, 1e5), cost = Math.round(b * (d.buy ? SPIN.buy : d.dbl ? SPIN.dbl : 1)), s = this.stake(u, cost), R = this.rng(u); this.played(u, s.v, 'spins'); this.evProg(u, 'evsp', s.v); this.note(u, d.buy ? 'Spins feature' : 'Spins bet', -s.amt);
    const L = [...Array(d.buy ? SPIN.free : 1)].map(() => { const x = this.spin1(R), up = d.buy || R() < SPIN.boost * (d.dbl ? 2 : 1); return { c: x.c, m: x.m, x: up ? SPIN.x : 1, w: Math.floor(b * x.m * (up ? SPIN.x : 1) + 1e-6) }; }), w = L.reduce((a, x) => a + x.w, 0); if (w) this.out(u, w, 'Spins won', 'spins'); return { L, pay: w };
  },
  craft(u, d) {
    if (!own(CRAFT, d.k)) no('Choose a mode'); if (!Array.isArray(d.gids) || new Set(d.gids).size < 2 || d.gids.length > 10) no('Add 2 to 10 gifts'); const have = u.inv.filter(x => d.gids.includes(x.i)).reduce((a, x) => a + this.price(x.g), 0), min = this.craftMin()[d.k]; if (have < min) no('Minimum value is ' + f3(min));
    const s = this.stake(u, 0, d.gids), m = craftM(d.k, this.rng(u)()), t = Math.floor(s.v * m); this.played(u, s.v, 'craft'); this.evProg(u, 'evcr', s.v); const g = Object.keys(GIFTS).filter(x => this.price(x) <= t).sort((a, b) => this.price(b) - this.price(a))[0]; const gift = this.win(u, g, 'Craft', 'craft'), rest = t - this.price(g); if (rest) this.out(u, rest, 'Craft change', 'craft'); this.showLive(u, g, gift.n); return { m, gift, rest };
  },
  vipc(u, d) { const i = int(d.i, 0, 6), v = VIP[i]; if (vip(u.turn) < i) no('Level not reached yet'); if (u.vc[i]) no('Already claimed'); u.vc[i] = 1; u.tk += v.tk; if (v.g) this.add(u, v.g, `VIP ${v.n} bonus`); this.touch(u); return { tk: v.tk, g: v.g }; },
  bonus(u) { const b = Math.floor(u.bonus); if (vip(u.turn) < 2) no('Reach Silver to claim'); if (b < 100) no('Minimum is 0.1'); u.bonus -= b; this.add(u, b, 'PLAYBONUS'); return { b }; },
  pboard(u) { const r = this.prank(); return { top: r.slice(0, 50).map((x, k) => ({ name: this.nm(x), photo: this.ph(x), pts: x.pp, pz: PLB[k], me: x === u })), rank: r.indexOf(u) + 1, pts: u.pp }; },
  mstart(u, d) {
    if (u.mines) no('Finish your game first'); const mn = int(d.mn, 1, 24, 'Invalid number of mines'), s = this.stake(u, d.amt, d.gids), R = this.rng(u), a = [...Array(25).keys()];
    for (let i = 24; i; i--) { const j = Math.floor(R() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } u.mines = { v: s.v, mn, ms: a.slice(0, mn), open: [] }; this.played(u, s.v, 'mines'); this.note(u, 'Mines bet', -s.amt); return { game: this.minesPub(u.mines) };
  },
  mopen(u, d) { const g = u.mines || no('Start a game first'), i = int(d.i, 0, 24, 'Invalid field'); if (g.open.includes(i)) no('Already open'); g.open.push(i); this.touch(u); if (g.ms.includes(i)) return this.minesEnd(u, 0); if (g.open.length === 25 - g.mn) return this.minesEnd(u, 1); return { game: this.minesPub(g) }; },
  mout(u) { if (!u.mines?.open.length) no('Open a field first'); return this.minesEnd(u, 1); },
  plinko(u, d) { const T = own(PLINKO, d.risk) || no('Unknown risk'), s = this.stake(u, d.amt, d.gids), R = this.rng(u), path = [...Array(12)].map(() => R() < .5 ? 0 : 1), k = path.reduce((a, b) => a + b, 0), m = T[k], w = Math.floor(s.v * m); this.played(u, s.v, 'plinko'); this.prog(u, 'plinko'); this.evProg(u, 'evpl', s.v); this.note(u, 'Plinko bet', -s.amt); this.out(u, w, `Plinko x${m}`, 'plinko'); return { path, k, m, win: w }; },
  upgrade(u, d) {
    if (!own(GIFTS, d.t)) no('Choose a target'); const C = CFG.upgrade, p = this.price(d.t), v = (d.amt || 0) + u.inv.filter(x => (d.gids || []).includes(x.i)).reduce((a, x) => a + this.price(x.g), 0), ch = Math.min(C.max, C.edge * v / p);
    if (v >= p) no('The target must be worth more than your bet'); if (ch < C.min) no('The chance is too small, bet more'); const s = this.stake(u, d.amt, d.gids), r = this.rng(u)(), win = r < ch; this.played(u, s.v, 'upgrade'); this.prog(u, 'upgrade'); if (win && ch < .5) this.evProg(u, 'evup', s.v); this.note(u, 'Upgrade bet', -s.amt);
    let gift = null; if (win) { gift = this.win(u, d.t, 'Upgrade', 'upgrade'); this.showLive(u, d.t, gift.n); } else this.note(u, 'Upgrade lost', 0); return { r, ch, win, gift };
  },
  box(u, d) {
    const B = own(BOXES, d.id) || no('Box not found'), b = d.b || 1; if (!B.boost.includes(b)) no('This boost is not available');
    if (u.pause > this.now()) no('Your break is still active');
    if (B.free) { if (u.free + 864e5 > this.now()) no('The next box comes later'); if (u.spent < CFG.freeNeed) no(`Play ${f3(CFG.freeNeed)} GRAM today to unlock this box`); u.free = this.now(); }
    else if (B.key) { const e = this.evU(u); if (e.keys < 1) no('You need a key. Earn keys in the Release event'); e.keys--; this.touch(u); }
    else if (B.code) { const k = String(d.code || '').trim().toUpperCase().slice(0, 30), c = own(this.g.codes, k) || no(k ? 'This code is not valid' : 'Enter a promo code'); if (u.codes.includes(k)) no('You already used this code'); if (c.used >= c.max) no('This code is used up'); c.used++; u.codes.push(k); this.touch(); }
    else { const s = this.stake(u, B.p * b); this.played(u, s.v, 'box'); this.note(u, B.n + ' Box' + (b > 1 ? ` x${b}` : ''), -s.amt); if (d.id === 'farm') this.prog(u, 'box' + b); if (d.id === 'arm') this.evProg(u, 'evarm', s.v); if (d.id === 'heart') this.evProg(u, 'evhe', s.v); if (s.v >= 15000) this.evProg(u, 'evbig', s.v); }
    const T = this.table(d.id, b); let r = this.rng(u)(), gift = null; for (const x of T.rows) if ((r -= x.p) < 0) { gift = this.win(u, x.g, B.n + ' Box', 'box'); break; }
    if (gift) { this.showLive(u, gift.g, gift.n); const D = this.g.drops[d.id] ??= []; D.unshift({ g: gift.g, n: gift.n, at: this.now() }); D.length = Math.min(D.length, 3); }
    else if (T.gram) { this.out(u, T.gram, B.n + ' Box balance', 'box'); if (!B.free && !B.code && !B.key) this.showLive(u, 'gram'); } else this.note(u, B.n + ' Box: no luck', 0);
    return { gift, gram: gift ? 0 : T.gram, drops: this.g.drops };
  },
  sell(u, d) { const s = d.all ? u.inv.slice() : u.inv.filter(x => Array.isArray(d.gids) && d.gids.includes(x.i)); if (!s.length) no('No gift selected'); const v = s.reduce((a, x) => a + this.price(x.g), 0); u.inv = u.inv.filter(x => !s.includes(x)); this.add(u, v, s.length > 1 ? s.length + ' gifts sold' : GIFTS[s[0].g].n + ' sold'); return { got: v }; },
  buy(u, d) { // Shop: nur mit Spielguthaben
    if (!own(GIFTS, d.g)) no('Gift not found'); const D = d.deal ? this.deals().find(x => x.g === d.g) || no('This deal is over') : null, L = u.db?.d === this.day() ? u.db.l : []; if (D && L.includes(d.g)) no('You already used this deal today');
    const p = D ? D.p : this.price(d.g); if (u.inv.length >= 500) no('Your backpack is full'); if (p > u.bal) no('Not enough balance'); if (D) u.db = { d: this.day(), l: [...L, d.g] }; this.add(u, -p, GIFTS[d.g].n + ' bought'); const x = this.mint(d.g); u.inv.unshift(x); return { gift: x };
  },
  story(u) { if (!u.dd.story) this.prog(u, 'story'); return {}; }, // Telegram meldet nicht, ob die Story wirklich gepostet wurde
  shop() { return { deals: this.deals(), dayEnd: (this.day() + 1) * 864e5, prices: this.prices() }; },
  refill(u) { if (!this.g.set.daily) no('The daily refill is off'); if (u.rf === this.day()) no('Come back tomorrow'); u.rf = this.day(); this.add(u, this.g.set.daily, 'Daily refill'); return { b: this.g.set.daily }; },
  demo(u, d) { // Demo der Einzahlung: reines Spielguthaben, nur für Tester, höchstens 20 am Tag
    if (!this.tester(u)) no('Only for testers'); const a = [10000, 50000, 100000].includes(d.amt) ? d.amt : no('Invalid amount'), t = this.day(); if (u.dm?.d !== t) u.dm = { d: t, n: 0 }; if (u.dm.n >= 20) no('That is enough for today'); u.dm.n++; this.add(u, a, 'Demo deposit (play balance)'); return { b: a };
  },
  fb(u, d) { // Feedback
    const t = String(d.t || '').trim().slice(0, 1000); if (t.length < 5) no('Please write a few words'); const k = ['bug', 'idea', 'other'].includes(d.k) ? d.k : 'other', T = this.day();
    if (this.g.fb.filter(x => x.uid === u.id && Math.floor(x.at / 864e5) === T).length >= 10) no('Thanks, that is enough for today');
    const x = { i: this.g.gid++, uid: u.id, k, t, at: this.now(), st: 'new', re: '', inf: String(d.inf || '').slice(0, 120) }; this.g.fb.unshift(x); this.g.fb.length = Math.min(this.g.fb.length, 400); this.touch(); this.emit(null, '#fb', { k, t, name: u.name, un: u.un }); return A.fbl.call(this, u);
  },
  fbl(u) { return { fb: this.g.fb.filter(x => x.uid === u.id).slice(0, 20).map(({ i, k, t, at, st, re }) => ({ i, k, t, at, st, re })) }; },
  task(u, d) { const t = this.tasks().find(x => x.id === d.id) || no('Task not found'), ext = t.sec === 'ext', C = ext ? u.tot : u.cl, P = ext ? u.tot : u.dd, key = ext ? 'c_' + t.id : t.id; if (C[key]) no('Already claimed'); if ((P[t.id] || 0) < t.n) no('Not finished yet'); C[key] = 1; u.tk += t.tk; if (!ext) { const k = t.sec === 'lim' ? 'tlim' : 'tday'; u.tot[k] = (u.tot[k] || 0) + 1; } this.touch(u); return { tk: t.tk }; },
  gives(u) { return { list: Object.values(this.g.give).map(G => ({ id: G.id, name: G.name, big: G.big, ev: G.ev || 0, vip: G.vip ?? -1, people: Object.keys(G.ent).length, end: G.end, pz: G.pz, hash: G.hash, pool: Object.values(G.ent).reduce((a, b) => a + b, 0), mine: G.ent[u.id] || 0, val: G.pz.reduce((a, p) => a + this.price(p.g), 0) })), done: this.g.done, dn: this.g.dn || 0 }; },
  join(u, d) { const G = own(this.g.give, d.id) || no('This giveaway is over'); if (G.ev) no('Your paws count automatically'); const n = int(d.n, 1, 1e6, 'Invalid number of tickets'); if (vip(u.turn) < (G.vip ?? -1)) no(`Only for VIP ${VIP[G.vip].n}+`); if (u.tk < n) no('Not enough tickets'); u.tk -= n; G.ent[u.id] = (G.ent[u.id] || 0) + n; this.touch(u); this.touch(); return A.gives.call(this, u); },
  board(u) { const r = this.rank(), i = r.indexOf(u); return { top: r.slice(0, 50).map((x, k) => ({ name: this.nm(x), photo: this.ph(x), anon: x.anon, pts: x.pts, pz: LBP[k] || null, me: x === u })), rank: i + 1, pts: u.pts, end: this.weekEnd(), n: CFG.winners }; },
  evgift(u) { // Tagesgeschenk
    if (!this.evOn()) no('The event is not running'); const e = this.evU(u), d = this.evDay(); if (e.days[d]) no('Already opened today');
    if (EV.tasks(d).filter(t => (u.dd[t.id] || 0) >= t.n).length < EV.need) no(`Finish ${EV.need} tasks first`);
    const r = { ...this.evPrize(u, EV.gift.gram, EV.gift.p, `Release day ${d + 1}`), k: EV.key(d), paw: 0, d }; e.days[d] = 1; e.got[d] = { gram: r.gram, g: r.gift?.g, n: r.gift?.n, k: r.k }; e.st = e.last === d - 1 ? e.st + 1 : 1; e.last = d;
    const S = EV.streak.find(x => x.n === e.st && !e.sc[x.n]); if (S) { e.sc[S.n] = 1; r.s = S; r.k += S.k; this.paw(u, r.paw = S.paw); } e.keys += r.k; this.touch(u); return r;
  },
  evbox(u, d) { if (!this.evOn()) no('The event is not running'); const i = int(d.i, 0, EV.turn.length - 1), T = EV.turn[i], e = this.evU(u); if (u.spent < T.v) no('Not enough turnover today'); if (e.bx[i]) no('Already opened today'); e.bx[i] = 1; const [a, b] = T.g, r = this.evPrize(u, [[a, 40], [Math.round((a * 2 + b) / 3), 35], [Math.round((a + b * 2) / 3), 18], [b, 7]], 0, T.n + ' Box'); e.keys += T.k; this.paw(u, T.paw); return { ...r, paw: T.paw, k: T.k }; },
  mini0(u) { if (!this.evOn()) no('The event is not running'); this.evU(u).ms = this.now(); return {}; },
  mini(u) { if (!this.evOn()) no('The event is not running'); const e = this.evU(u), t = this.now() - (e.ms || 0); if (!e.ms || t < 6000 || t > 6e5) no('Please start the game again'); e.ms = 0; const old = u.dd.evgame || 0; this.evProg(u, 'evgame', 0); this.touch(u); return { paw: old ? 0 : EV.tasks(this.evDay())[0].paw }; },
  event() { return { ev: this.evPub() }; },
  hist(u) { return { hist: u.hist, gs: u.gs, since: u.at }; },
  anon(u, d) { u.anon = !!d.on; this.touch(u); },
  limit(u, d) { const n = int(d.n, 0, 1e9); if (n && (!u.limit || n < u.limit)) { u.limit = n; delete u.nextLimit; } else u.nextLimit = n; this.touch(u); },
  pause(u, d) { const h = [24, 168, 720].includes(d.h) ? d.h : no('Invalid duration'); u.pause = Math.max(u.pause, this.now() + h * 36e5); this.touch(u); },
  seed(u, d) { if (u.mines) no('Finish your Mines game first'); const old = { seed: u.ss, cs: u.cs, nc: u.nc }; u.ss = seed(); u.nc = 0; if (typeof d.cs === 'string' && d.cs.trim()) u.cs = d.cs.trim().slice(0, 40); this.touch(u); return { old }; },
  adm(u, d) {
    if (!this.admins.includes(u.id)) no('No access'); const t = d.id != null ? this.u[String(d.id)] || no('User not found') : null;
    if (d.do === 'price') { if (!own(GIFTS, d.g)) no('Gift not found'); if (d.auto) { delete this.g.prices[d.g]; if (d.take && this.g.odd[d.g]) { this.g.auto[d.g] = { p: this.g.odd[d.g].p, at: this.now() }; delete this.g.odd[d.g]; } } else this.g.prices[d.g] = int(d.p, 100, 1e11); this.touch(); this.sendPrices(); }
    else if (d.do === 'ban' && t) { if (t === u) no('You cannot ban yourself'); t.ban = !t.ban; this.touch(t); }
    else if (d.do === 'tst' && t) { t.tst = !t.tst; this.touch(t); this.emit(t.id, 'me', this.me(t)); }
    else if (d.do === 'code') { const k = String(d.code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{3,20}$/.test(k)) no('Use 3 to 20 letters or numbers'); if (own(this.g.codes, k)) no('This code already exists'); this.g.codes[k] = { max: int(d.max, 1, 1e6), used: 0 }; if (d.post) this.chan('code', { code: k, max: this.g.codes[k].max }); this.touch(); }
    else if (d.do === 'chan') { const n = String(d.name ?? this.g.ch?.name ?? '').trim().replace(/^(https?:\/\/)?t\.me\//, '').replace(/^@/, ''); if (!/^[A-Za-z]\w{3,31}$/.test(n)) no('Enter the name of your public channel'); const o = this.g.ch || {}; this.g.ch = { name: n, on: d.on ?? o.on ?? false, ev: d.ev ?? o.ev ?? true, give: d.give ?? o.give ?? true, code: true, err: '', at: o.at || 0 }; this.touch(); if (d.test) this.emit(null, '#chan', { kind: 'test' }); }
    else if (d.do === 'gift' && t) { t.tk += int(d.tk || 0, 0, 1e6); this.touch(t); this.emit(t.id, 'me', this.me(t)); }
    else if (d.do === 'bal' && t) { const a = int(d.amt, -1e8, 1e8, 'Enter up to 100,000 GRAM') || no('Enter an amount'); this.add(t, Math.max(-t.bal, a), a > 0 ? 'Added by the team' : 'Removed by the team'); this.emit(t.id, 'me', this.me(t)); }
    else if (d.do === 'item' && t) { if (!own(GIFTS, d.g)) no('Gift not found'); t.inv.unshift(this.mint(d.g)); this.note(t, GIFTS[d.g].n + ' from the team', 0); this.emit(t.id, 'me', this.me(t)); }
    else if (d.do === 'set') { this.g.set = { start: int(d.start, 0, 1e8, 'Enter 0 to 100,000 GRAM'), daily: int(d.daily, 0, 1e8, 'Enter 0 to 100,000 GRAM') }; this.touch(); }
    else if (d.do === 'mode') { const m = d.m === 'games' ? 'games' : 'shop'; if (m !== this.g.mode) { this.g.mode = m; this.touch(); this.emit(null, 'mode', { m }); } }
    else if (d.do === 'sel') { const c = (x, n) => String(x || '').trim().slice(0, n), l = c(d.l, 200); if (l && !/^https:\/\/[^\s"'<>]+$/.test(l)) no('The link must start with https://'); this.g.sel = { n: c(d.n, 100), a: c(d.a, 200), c: c(d.c, 100), l }; this.shopPush(); }
    else if (d.do === 'radd') { const m = /([A-Za-z]+)-(\d{1,7})\/?$/.exec(String(d.l || '').trim()) || no('Paste the gift link, for example t.me/nft/SwissWatch-1234'), g = Object.keys(GIFTS).find(k => GIFTS[k].n.toLowerCase().replace(/[^a-z0-9]/g, '') === m[1].toLowerCase()) || no('This collection is unknown'), n = +m[2], p = int(d.p, 10, 1e10, 'Enter the price in GRAM'); const x = this.g.real.find(y => y.g === g && y.n === n); if (x) x.p = p; else { if (this.g.real.length >= 300) no('The shop is full'); this.g.real.unshift({ i: this.g.gid++, g, n, p, at: this.now(), own: '', chk: 0 }); } this.shopPush(); }
    else if (d.do === 'rdel') { this.g.real = this.g.real.filter(y => y.i !== d.i); this.shopPush(); }
    else if (d.do === 'fb') { const x = this.g.fb.find(y => y.i === d.i) || no('Feedback not found'); if (d.del) this.g.fb = this.g.fb.filter(y => y !== x); else { if (d.st) x.st = d.st === 'done' ? 'done' : 'new'; const re = String(d.re || '').trim().slice(0, 600); if (re) { x.re = re; x.st = 'done'; this.emit(null, '#fb', { to: x.uid, t: re }); this.emit(x.uid, 'toast', 'The team answered your feedback'); } } this.touch(); }
    if (d.do === 'users') { const q = String(d.q || '').trim().toLowerCase().replace(/^@/, ''), S = { new: x => x.at, bal: x => x.bal, turn: x => x.turn, seen: x => x.sn || 0 }[d.sort] || (x => x.at), L = Object.values(this.u).filter(x => !q || x.name.toLowerCase().includes(q) || x.id === q || (x.un || '').toLowerCase().includes(q)).sort((a, b) => S(b) - S(a)); return { n: L.length, users: L.slice(0, 50).map(x => ({ id: x.id, name: x.name, un: x.un, photo: x.photo, bal: x.bal, turn: x.turn, sn: x.sn || 0, ban: !!x.ban })) }; }
    if (t && (d.do === 'user' || d.full)) return { user: { id: t.id, name: t.name, un: t.un, photo: t.photo, bal: t.bal, tk: t.tk, turn: t.turn, vip: vip(t.turn), at: t.at, sn: t.sn || 0, ban: !!t.ban, tst: !!t.tst, refs: t.refs, limit: t.limit, pause: t.pause, inv: t.inv.slice(0, 30), invn: t.inv.length, gs: t.gs, hist: t.hist.slice(0, 25), adm: this.admins.includes(t.id) } };
    else if (d.do === 'ev') { if (d.on && this.shopOn()) no('Open the games first'); if (this.g.ev) delete this.g.give['ev' + this.g.ev.d]; this.g.ev = d.on ? { d: this.day() } : null; this.touch(); this.emit(null, 'event', this.evPub()); }
    const us = Object.values(this.u); const au = Object.values(this.g.auto); return { mode: this.g.mode, sel: this.g.sel, real: this.g.real, ch: this.g.ch, px: { n: au.filter(x => this.now() - x.at < 108e5).length, all: Object.keys(GIFTS).length, old: au.length ? Math.min(...au.map(x => x.at)) : 0, at: this.priceAt(), man: Object.entries(this.g.prices).map(([g, p]) => ({ g, p, live: this.g.auto[g]?.p ?? GIFTS[g].p })), odd: Object.entries(this.g.odd).filter(([, w]) => w.big).map(([g, w]) => ({ g, p: w.p, now: this.price(g) })) }, ev: this.evPub(), users: us.length, today: us.filter(x => x.day === this.day() && x.spent).length, stat: this.g.stat, codes: this.g.codes, set: this.g.set, gs: this.g.gs, days: this.g.days, on7: us.filter(x => this.now() - (x.sn || 0) < 6048e5).length, sum: us.reduce((a, x) => a + x.bal, 0), fb: this.g.fb.slice(0, 80).map(x => ({ ...x, name: this.u[x.uid]?.name || '?', un: this.u[x.uid]?.un || '' })) };
  }
};
